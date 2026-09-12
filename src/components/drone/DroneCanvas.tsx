import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import * as THREE from 'three';
import { SigiriyaWorld } from './SigiriyaWorld';
import { FlightController } from './FlightController';
import { MotionBlurPass } from './MotionBlurPass';
import { DroneSettings, TelemetryData, FlightMode } from '../../types';
import { droneAudio } from '../../utils/audio';

export interface DroneCanvasHandle {
  takeSnapshot: () => string | null;
  getCanvasElement: () => HTMLCanvasElement | null;
}

interface DroneCanvasProps {
  settings: DroneSettings;
  currentMode: FlightMode;
  onTelemetryUpdate: (telemetry: TelemetryData) => void;
}

export const DroneCanvas = forwardRef<DroneCanvasHandle, DroneCanvasProps>(function DroneCanvas(
  { settings, currentMode, onTelemetryUpdate },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // References to engine instances
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const worldRef = useRef<SigiriyaWorld | null>(null);
  const flightRef = useRef<FlightController | null>(null);
  const blurPassRef = useRef<MotionBlurPass | null>(null);
  const animFrameId = useRef<number>(0);
  const clockRef = useRef<THREE.Clock>(new THREE.Clock());

  // Settings ref to access fresh values in render loop without re-triggering effect
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Expose snapshot capture to parent component
  useImperativeHandle(ref, () => ({
    takeSnapshot: () => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      return canvas.toDataURL('image/png', 1.0);
    },
    getCanvasElement: () => canvasRef.current,
  }));

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    // 1. Scene, Camera & Renderer
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(settings.cameraFov, width / height, 0.5, 4000);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true, // Needed for screenshots & video recording
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.0));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    rendererRef.current = renderer;

    // 2. Initialize 3D Sigiriya World
    const world = new SigiriyaWorld(scene);
    world.setTimeOfDay(settings.timeOfDay);
    worldRef.current = world;

    // 3. Initialize Flight Controller
    const flight = new FlightController(camera);
    flight.setMode('orbit');
    flightRef.current = flight;

    // 4. Initialize Motion Blur Pass
    const blurPass = new MotionBlurPass(renderer, width, height);
    blurPassRef.current = blurPass;

    // 5. Setup Keyboard Listeners for Manual Flight
    const onKeyDown = (e: KeyboardEvent) => {
      flight.handleKeyDown(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      flight.handleKeyUp(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // 6. Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: newW, height: newH } = entry.contentRect;
        if (newW > 0 && newH > 0) {
          camera.aspect = newW / newH;
          camera.updateProjectionMatrix();
          renderer.setSize(newW, newH);
          blurPass.setSize(newW, newH);
        }
      }
    });
    resizeObserver.observe(container);

    // 7. Render & Physics Loop
    const clock = clockRef.current;
    clock.start();

    const loop = () => {
      animFrameId.current = requestAnimationFrame(loop);
      const delta = clock.getDelta();
      const currentSet = settingsRef.current;

      // Update camera FOV if changed
      if (camera.fov !== currentSet.cameraFov) {
        camera.fov = currentSet.cameraFov;
        camera.updateProjectionMatrix();
      }

      // Update flight speed, tilt, stabilization
      flight.speedMultiplier = currentSet.flightSpeedMultiplier;
      flight.gimbalTiltDeg = currentSet.gimbalTiltDeg;
      flight.gyroStabilization = currentSet.gyroStabilization;

      // Step flight & get live telemetry
      const telemetry = flight.update(delta);
      onTelemetryUpdate(telemetry);

      // Procedural audio update
      if (currentSet.soundEnabled) {
        droneAudio.update(telemetry.throttlePct / 100, telemetry.speedKmh);
      }

      // Render with motion blur post-processing
      blurPass.render(
        scene,
        camera,
        flight.currentVelocity,
        flight.angularVelocity,
        currentSet.motionBlurIntensity,
        currentSet.colorGrade
      );
    };

    loop();

    return () => {
      cancelAnimationFrame(animFrameId.current);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      resizeObserver.disconnect();
      world.dispose();
      blurPass.dispose();
      renderer.dispose();
    };
  }, []);

  // Update Flight Mode when changed in props
  useEffect(() => {
    if (flightRef.current) {
      flightRef.current.setMode(currentMode);
    }
  }, [currentMode]);

  // Sync Time of Day
  useEffect(() => {
    if (worldRef.current) {
      worldRef.current.setTimeOfDay(settings.timeOfDay);
    }
  }, [settings.timeOfDay]);

  // Sync Audio enable/volume
  useEffect(() => {
    droneAudio.setEnabled(settings.soundEnabled, settings.soundVolume);
  }, [settings.soundEnabled, settings.soundVolume]);

  return (
    <div
      ref={containerRef}
      id="drone-viewport-container"
      className="relative w-full h-full overflow-hidden bg-stone-950 select-none"
    >
      <canvas ref={canvasRef} id="fpv-drone-canvas" className="w-full h-full block" />
    </div>
  );
});
