/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useState, useRef, useEffect, useCallback } from 'react';
import type { DroneCanvasHandle } from './components/drone/DroneCanvas';
import { FlightControls } from './components/drone/FlightControls';
import { FpvOSD } from './components/drone/FpvOSD';
import { LandingPage } from './components/landing/LandingPage';
import { DestinationPage } from './components/landing/DestinationPage';
import { FlightMode, DroneSettings, LocationId, TelemetryData } from './types';
import { ArrowLeft, Info, Volume2, Sparkles, MapPin, X, ChevronDown, Navigation } from 'lucide-react';
import { getLocation, SRI_LANKA_LOCATIONS } from './locations';

const DroneCanvas = lazy(async () => {
  const module = await import('./components/drone/DroneCanvas');
  return { default: module.DroneCanvas };
});

type AppScreen = 'landing' | 'destination' | 'flight';

function readRoute(): { screen: AppScreen; locationId: LocationId } {
  const [, route, id] = window.location.pathname.split('/');
  const destination = SRI_LANKA_LOCATIONS.find((location) => location.id === id);
  if (destination && route === 'locations') return { screen: 'destination', locationId: destination.id };
  if (destination && route === 'flight') return { screen: 'flight', locationId: destination.id };
  return { screen: 'landing', locationId: 'sigiriya' };
}

export default function App() {
  const canvasHandleRef = useRef<DroneCanvasHandle>(null);

  const [initialRoute] = useState(readRoute);
  const [screen, setScreen] = useState<AppScreen>(initialRoute.screen);
  const [locationId, setLocationId] = useState<LocationId>(initialRoute.locationId);
  const location = getLocation(locationId);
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
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [vrSupported, setVrSupported] = useState(false);
  const [vrStatus, setVrStatus] = useState('');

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

  const navigate = (nextScreen: AppScreen, nextLocation = locationId) => {
    const path = nextScreen === 'landing'
      ? '/'
      : `/${nextScreen === 'destination' ? 'locations' : 'flight'}/${nextLocation}`;
    window.history.pushState({ screen: nextScreen, locationId: nextLocation }, '', path);
    setLocationId(nextLocation);
    setScreen(nextScreen);
    if (nextScreen !== 'flight') window.scrollTo(0, 0);
  };

  const handleExploreLocation = (nextLocation: LocationId) => {
    navigate('destination', nextLocation);
  };

  const handleSelectLocation = (nextLocation: LocationId) => {
    setLocationId(nextLocation);
    setCurrentMode('orbit');
    setTelemetry((prev) => ({ ...prev, currentMode: 'orbit' }));
    setShowLocationPicker(false);
    navigate('flight', nextLocation);
  };

  const handleToggleVR = async () => {
    try {
      await canvasHandleRef.current?.enterVR();
      setVrStatus('');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to start immersive VR.';
      setVrStatus(message);
    }
  };

  const handleBackToDestination = () => {
    if (isRecordingVideo) handleToggleRecordVideo();
    navigate('destination', locationId);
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
          a.download = `${location.name.replaceAll(' ', '_')}_FPV_${currentMode}_${Date.now()}.webm`;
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
    a.download = `${location.name.replaceAll(' ', '_')}_FPV_Snapshot_${Date.now()}.png`;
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
    let active = true;
    const xr = navigator.xr;
    if (!xr) {
      setVrSupported(false);
      return () => {
        active = false;
        if (recordIntervalRef.current) clearInterval(recordIntervalRef.current);
      };
    }

    xr.isSessionSupported('immersive-vr').then((supported) => {
      if (active) setVrSupported(supported);
    }).catch(() => {
      if (active) setVrSupported(false);
    });
    return () => {
      active = false;
      if (recordIntervalRef.current) clearInterval(recordIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const route = readRoute();
      setScreen(route.screen);
      setLocationId(route.locationId);
      setShowLocationPicker(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return screen === 'landing' ? (
    <LandingPage
      locations={SRI_LANKA_LOCATIONS}
      selectedLocationId={locationId}
      vrSupported={vrSupported}
      onExplore={handleExploreLocation}
      onLaunch={handleSelectLocation}
    />
  ) : screen === 'destination' ? (
    <DestinationPage
      location={location}
      onBack={() => navigate('landing')}
      onLaunch={() => handleSelectLocation(locationId)}
    />
  ) : (
    <Suspense
      fallback={
        <div className="flex h-screen w-screen items-center justify-center bg-[#080e11] text-sm font-medium text-emerald-200">
          Preparing your flight scene…
        </div>
      }
    >
      <div className="relative w-screen h-screen overflow-hidden bg-black select-none font-sans">
      {/* 3D WebGL FPV Drone Simulator Canvas */}
      <DroneCanvas
        ref={canvasHandleRef}
        settings={settings}
        currentMode={currentMode}
        locationId={locationId}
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
          locationName={location.name}
        />
      )}

      {/* Top Floating Cinematic Brand / Location Tag */}
      <div className="absolute top-4 left-4 z-25 flex items-center gap-3">
        <div className="bg-stone-900/80 backdrop-blur-md border border-stone-700/60 rounded-xl px-3.5 py-2 shadow-lg flex items-center gap-2.5">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
          <div>
            <div className="mb-0.5 text-[8px] font-bold uppercase tracking-[0.2em] text-emerald-300">
              FLY VR · LIVE FLIGHT
            </div>
            <div className="text-xs sm:text-sm font-bold tracking-wide text-white flex items-center gap-1.5">
              <span>{location.name.toUpperCase()}</span>
              <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/30">
                SRI LANKA
              </span>
              <button
                onClick={() => setShowLocationPicker((open) => !open)}
                aria-label="Choose a Sri Lanka destination"
                aria-expanded={showLocationPicker}
                className="ml-1 rounded-md p-0.5 text-stone-300 hover:bg-stone-700/80 hover:text-white"
              >
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showLocationPicker ? 'rotate-180' : ''}`} />
              </button>
            </div>
            <div className="text-[10px] text-stone-400 flex items-center gap-1">
              <MapPin className="w-2.5 h-2.5 text-stone-400" />
              <span>{location.region} • {location.elevation}</span>
            </div>
          </div>
        </div>

        <button
          onClick={() => setShowInfoModal(true)}
          title={`About ${location.name} and FPV Flight Tech`}
          className="p-2 rounded-xl bg-stone-900/80 hover:bg-stone-800 text-stone-300 border border-stone-700/60 backdrop-blur-md cursor-pointer transition-all shadow-md"
        >
          <Info className="w-4 h-4" />
        </button>
        <button
          onClick={handleBackToDestination}
          title={`Back to ${location.name} overview`}
          className="flex items-center gap-2 rounded-xl border border-stone-700/60 bg-stone-900/80 px-3 py-2 text-xs font-semibold text-stone-200 shadow-md backdrop-blur-md transition hover:bg-stone-800 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Place overview</span>
        </button>
      </div>

      {showLocationPicker && (
        <div className="absolute left-4 top-[4.5rem] z-40 w-[min(92vw,40rem)] overflow-hidden rounded-2xl border border-white/10 bg-slate-950/95 p-3 text-white shadow-2xl backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between px-1">
            <div>
              <div className="text-sm font-bold tracking-wide">FLY VR DESTINATIONS</div>
              <div className="text-[11px] text-slate-400">Choose a destination to load its 3D flight scene</div>
            </div>
            <button
              onClick={() => setShowLocationPicker(false)}
              aria-label="Close destinations"
              className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid max-h-[60vh] grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
            {SRI_LANKA_LOCATIONS.map((destination) => {
              const isSelected = destination.id === locationId;
              return (
                <button
                  key={destination.id}
                  onClick={() => handleSelectLocation(destination.id)}
                  aria-pressed={isSelected}
                  className={`group relative overflow-hidden rounded-xl border p-3 text-left transition-all ${
                    isSelected
                      ? 'border-amber-400/80 bg-amber-400/10'
                      : 'border-white/10 bg-white/[0.04] hover:border-white/30 hover:bg-white/[0.08]'
                  }`}
                >
                  <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${destination.accent} to-transparent opacity-60`} />
                  <div className="relative flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-bold">
                        <Navigation className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                        <span className="truncate">{destination.name}</span>
                      </div>
                      <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {destination.region} · {destination.landmark}
                      </div>
                    </div>
                    {isSelected && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[9px] font-black text-slate-950">LIVE</span>}
                  </div>
                  <p className="relative mt-2 text-[11px] leading-relaxed text-slate-300">{destination.description}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {vrStatus && (
        <div role="status" className="absolute left-1/2 top-20 z-40 -translate-x-1/2 rounded-lg border border-rose-400/30 bg-slate-950/90 px-3 py-2 text-xs text-rose-200 shadow-xl">
          {vrStatus}
        </div>
      )}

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
        vrSupported={vrSupported}
        onToggleVR={handleToggleVR}
        onManualInput={(code, pressed) => {
          // Keyboard and touch use the same flight-controller bindings.
          window.dispatchEvent(new KeyboardEvent(pressed ? 'keydown' : 'keyup', { code }));
        }}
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
                  {location.name} FPV Drone Flight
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
                <strong className="text-amber-400">{location.name}</strong> — {location.description}{' '}
                Explore this destination in a procedurally generated real-time 3D flight scene.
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
                    spline-choreographed orbit adapted to the selected destination.
                  </li>
                  <li>
                    <span className="text-white font-medium">Low Canopy Skim:</span> Tree-top skimming
                    and dynamic pull-ups through destination-specific scenery.
                  </li>
                  <li>
                    <span className="text-white font-medium">Reelsteady / Gyroflow EIS:</span> Simulated
                    gyro optical smoothing for fluid cinematic transitions.
                  </li>
                  <li>
                    <span className="text-white font-medium">Immersive WebXR:</span> Native
                    stereoscopic headset rendering with head tracking on supported VR browsers.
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
    </Suspense>
  );
}
