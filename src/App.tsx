/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { DroneCanvas, DroneCanvasHandle } from './components/drone/DroneCanvas';
import { FlightControls } from './components/drone/FlightControls';
import { FpvOSD } from './components/drone/FpvOSD';
import { FlightMode, DroneSettings, TelemetryData } from './types';
import { Info, Volume2, Sparkles, MapPin, X } from 'lucide-react';

export default function App() {
  const canvasHandleRef = useRef<DroneCanvasHandle>(null);

  const [settings, setSettings] = useState<DroneSettings>({
    motionBlurIntensity: 1.0, // 180-degree shutter cinematic blur
    flightSpeedMultiplier: 1.0,
    cameraFov: 105,
    gimbalTiltDeg: 25,
    timeOfDay: 'golden_hour',
    colorGrade: 'vivid',
    showOsd: true,
    cinematicLetterbox: false,
    soundEnabled: false,
    soundVolume: 0.6,
    gyroStabilization: 0.85,
  });

  const [currentMode, setCurrentMode] = useState<FlightMode>('orbit');
  const [telemetry, setTelemetry] = useState<TelemetryData>({
    speedKmh: 98,
    altitudeM: 142,
    throttlePct: 62,
    batteryVolts: 24.9,
    pitchDeg: -4,
    rollDeg: -18,
    yawDeg: 120,
    distanceToRockM: 175,
    satellites: 21,
    flightTimeSec: 0,
    currentMode: 'orbit',
  });

  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showSoundPrompt, setShowSoundPrompt] = useState(true);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordIntervalRef = useRef<number | null>(null);

  const handleTelemetryUpdate = useCallback((newTelemetry: TelemetryData) => {
    setTelemetry(newTelemetry);
  }, []);

  const handleSelectMode = (mode: FlightMode) => {
    setCurrentMode(mode);
    setTelemetry((prev) => ({ ...prev, currentMode: mode }));
    // Canvas updates flight mode via internal flight ref
    // We can also notify the canvas ref
  };

  // Video recording logic using Canvas captureStream
  const handleToggleRecordVideo = () => {
    if (isRecordingVideo) {
      // Stop Recording
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecordingVideo(false);
      if (recordIntervalRef.current) clearInterval(recordIntervalRef.current);
    } else {
      // Start Recording
      const canvas = canvasHandleRef.current?.getCanvasElement();
      if (!canvas) return;

      try {
        const stream = canvas.captureStream(60);
        const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm';

        const recorder = new MediaRecorder(stream, {
          mimeType,
          videoBitsPerSecond: 16000000, // High bitrate for crisp 4K motion blur capture
        });

        recordedChunksRef.current = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            recordedChunksRef.current.push(e.data);
          }
        };

        recorder.onstop = () => {
          const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.style.display = 'none';
          a.href = url;
          a.download = `Sigiriya_FPV_Drone_${currentMode}_${Date.now()}.webm`;
          document.body.appendChild(a);
          a.click();
          setTimeout(() => {
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
          }, 100);
        };

        recorder.start(1000);
        mediaRecorderRef.current = recorder;
        setIsRecordingVideo(true);
        setRecordingDuration(0);

        recordIntervalRef.current = window.setInterval(() => {
          setRecordingDuration((prev) => prev + 1);
        }, 1000);
      } catch (err) {
        console.error('Failed to start video recording', err);
      }
    }
  };

  // 4K Snapshot download
  const handleTakeSnapshot = () => {
    const dataUrl = canvasHandleRef.current?.takeSnapshot();
    if (!dataUrl) return;

    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `Sigiriya_FPV_Snapshot_${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    return () => {
      if (recordIntervalRef.current) clearInterval(recordIntervalRef.current);
    };
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black select-none font-sans">
      {/* 3D WebGL FPV Drone Simulator Canvas */}
      <DroneCanvas
        ref={canvasHandleRef}
        settings={settings}
        currentMode={currentMode}
        onTelemetryUpdate={handleTelemetryUpdate}
      />

      {/* 2.39:1 Anamorphic Cinematic Letterbox Bars */}
      {settings.cinematicLetterbox && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between">
          <div className="w-full h-14 sm:h-20 bg-black transition-all" />
          <div className="w-full h-14 sm:h-20 bg-black transition-all" />
        </div>
      )}

      {/* FPV Betaflight / DJI Goggles OSD Overlay */}
      {settings.showOsd && (
        <FpvOSD
          telemetry={telemetry}
          isRecordingVideo={isRecordingVideo}
          recordingDuration={recordingDuration}
        />
      )}

      {/* Top Floating Cinematic Brand / Location Tag */}
      <div className="absolute top-4 left-4 z-25 flex items-center gap-3">
        <div className="bg-stone-900/80 backdrop-blur-md border border-stone-700/60 rounded-xl px-3.5 py-2 shadow-lg flex items-center gap-2.5">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
          <div>
            <div className="text-xs sm:text-sm font-bold tracking-wide text-white flex items-center gap-1.5">
              <span>SIGIRIYA LION ROCK</span>
              <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/30">
                SRI LANKA
              </span>
            </div>
            <div className="text-[10px] text-stone-400 flex items-center gap-1">
              <MapPin className="w-2.5 h-2.5 text-stone-400" />
              <span>UNESCO World Heritage Site • 180m Granite Monolith</span>
            </div>
          </div>
        </div>

        <button
          onClick={() => setShowInfoModal(true)}
          title="About Sigiriya and FPV Flight Tech"
          className="p-2 rounded-xl bg-stone-900/80 hover:bg-stone-800 text-stone-300 border border-stone-700/60 backdrop-blur-md cursor-pointer transition-all shadow-md"
        >
          <Info className="w-4 h-4" />
        </button>
      </div>

      {/* Prompt to unmute audio on first load */}
      {showSoundPrompt && !settings.soundEnabled && (
        <div className="absolute top-18 left-4 z-25 bg-amber-500/90 text-stone-950 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 shadow-xl animate-bounce backdrop-blur-sm">
          <Volume2 className="w-4 h-4" />
          <span>Click sound icon to enable quadcopter motor & prop wash audio</span>
          <button
            onClick={() => {
              setSettings((prev) => ({ ...prev, soundEnabled: true }));
              setShowSoundPrompt(false);
            }}
            className="ml-2 bg-stone-950 text-amber-400 px-2 py-0.5 rounded text-[11px] font-bold hover:bg-stone-800 cursor-pointer"
          >
            Unmute
          </button>
          <button
            onClick={() => setShowSoundPrompt(false)}
            className="ml-1 text-stone-800 hover:text-stone-950 font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Bottom Main Navigation Bar */}
      <FlightControls
        currentMode={currentMode}
        onSelectMode={handleSelectMode}
        settings={settings}
        onUpdateSettings={setSettings}
        onTakeSnapshot={handleTakeSnapshot}
        isRecordingVideo={isRecordingVideo}
        onToggleRecordVideo={handleToggleRecordVideo}
        onToggleFullscreen={handleToggleFullscreen}
      />

      {/* Historical & Tech Info Modal */}
      {showInfoModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-stone-900 border border-stone-700/90 rounded-2xl p-6 shadow-2xl text-stone-200 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <h2 className="text-base font-bold text-white">
                  Sigiriya FPV Drone Cinematic Flight
                </h2>
              </div>
              <button
                onClick={() => setShowInfoModal(false)}
                className="text-stone-400 hover:text-white p-1 rounded-lg hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs leading-relaxed text-stone-300">
              <p>
                <strong className="text-amber-400">Sigiriya (Lion Rock)</strong> is an ancient
                monolithic rock fortress located in the northern Matale District near Dambulla in
                Sri Lanka. Selected by King Kashyapa (477 – 495 AD) for his new capital, the 180-meter
                sheer granite plug features terraced summit palace foundations, the famed Mirror Wall,
                frescoes, and the massive carved Lion’s Paws gateway entrance.
              </p>

              <div className="bg-stone-800/80 rounded-xl p-3 border border-stone-700 space-y-2">
                <div className="font-semibold text-amber-300 text-xs">Cinematic FPV Features:</div>
                <ul className="list-disc list-inside space-y-1 text-[11px] text-stone-300">
                  <li>
                    <span className="text-white font-medium">180° Shutter Motion Blur:</span> Real-time
                    directional velocity shader simulating ND-filtered camera exposure during high-speed
                    dives and tree skimming.
                  </li>
                  <li>
                    <span className="text-white font-medium">360° Cinematic Orbit:</span> Smooth
                    spline-choreographed orbit hugging the sheer vertical granite cliff face.
                  </li>
                  <li>
                    <span className="text-white font-medium">Low Canopy Skim:</span> Tree-top skimming
                    over ancient water garden reflecting pools before pulling up vertically 180m.
                  </li>
                  <li>
                    <span className="text-white font-medium">Reelsteady / Gyroflow EIS:</span> Simulated
                    gyro optical smoothing for fluid cinematic transitions.
                  </li>
                  <li>
                    <span className="text-white font-medium">Web Audio Quad Synth:</span> Real-time
                    brushless motor RPM whine and prop-wash aerodynamic wind sound.
                  </li>
                  <li>
                    <span className="text-white font-medium">4K Video Export:</span> Built-in MediaRecorder
                    captures real high-res video clips directly from the canvas stream.
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowInfoModal(false)}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold rounded-xl text-xs cursor-pointer transition-all"
              >
                Return to Flight
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
