import React from 'react';
import {
  RotateCw,
  Compass,
  ArrowDownToDot,
  Film,
  Gamepad2,
  Sun,
  Volume2,
  VolumeX,
  Eye,
  Sliders,
  Sparkles,
  Maximize,
  Camera,
  Video,
  Square,
  Headset,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  MoveUp,
  MoveDown,
} from 'lucide-react';
import { FlightMode, TimeOfDay, ColorGrade, DroneSettings } from '../../types';

interface FlightControlsProps {
  currentMode: FlightMode;
  onSelectMode: (mode: FlightMode) => void;
  settings: DroneSettings;
  onUpdateSettings: (updater: (prev: DroneSettings) => DroneSettings) => void;
  vrSupported: boolean;
  onToggleVR: () => void;
  onManualInput: (code: string, pressed: boolean) => void;
  onTakeSnapshot: () => void;
  isRecordingVideo: boolean;
  onToggleRecordVideo: () => void;
  onToggleFullscreen: () => void;
}

export const FlightControls: React.FC<FlightControlsProps> = ({
  currentMode,
  onSelectMode,
  settings,
  onUpdateSettings,
  vrSupported,
  onToggleVR,
  onManualInput,
  onTakeSnapshot,
  isRecordingVideo,
  onToggleRecordVideo,
  onToggleFullscreen,
}) => {
  const [showSettingsDrawer, setShowSettingsDrawer] = React.useState(false);

  const manualButton = (code: string, label: string, icon: React.ReactNode) => (
    <button
      key={code}
      type="button"
      aria-label={label}
      title={label}
      onPointerDown={(event) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        onManualInput(code, true);
      }}
      onPointerUp={() => onManualInput(code, false)}
      onPointerCancel={() => onManualInput(code, false)}
      onLostPointerCapture={() => onManualInput(code, false)}
      className="flex h-12 w-12 touch-none items-center justify-center rounded-xl border border-white/15 bg-slate-950/65 text-white shadow-lg backdrop-blur-md active:scale-95 active:border-amber-300 active:bg-amber-400/25 sm:h-10 sm:w-10"
    >
      {icon}
    </button>
  );

  const flightModes: { id: FlightMode; label: string; icon: React.ReactNode; desc: string }[] = [
    {
      id: 'orbit',
      label: '360° Orbit',
      icon: <RotateCw className="w-4 h-4" />,
      desc: 'Smooth cinematic orbit around the selected destination',
    },
    {
      id: 'canopy_skim',
      label: 'Low Canopy Skim',
      icon: <Compass className="w-4 h-4" />,
      desc: 'Fast low-level skim and vertical pull-up through the destination',
    },
    {
      id: 'summit_dive',
      label: 'Summit Dive',
      icon: <ArrowDownToDot className="w-4 h-4" />,
      desc: 'High-altitude approach and power dive near the destination landmark',
    },
    {
      id: 'full_reel',
      label: 'Cinematic Reel',
      icon: <Film className="w-4 h-4" />,
      desc: 'Complete choreographed sequence with smooth transitions',
    },
    {
      id: 'manual',
      label: 'Manual FPV',
      icon: <Gamepad2 className="w-4 h-4" />,
      desc: 'Pilot freely with WASD/Arrows, Space/C for altitude',
    },
  ];

  return (
    <>
      {/* Bottom Main Navigation Bar */}
      <div
        id="flight-control-bar"
        className="absolute bottom-[max(0.5rem,env(safe-area-inset-bottom))] left-1/2 z-30 w-[calc(100%-1rem)] max-w-4xl -translate-x-1/2 rounded-2xl border border-stone-700/60 bg-stone-900/90 p-2 text-stone-200 shadow-2xl backdrop-blur-md transition-all sm:bottom-4 sm:w-[95%] sm:p-2.5"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          {/* Flight Mode Tabs */}
          <div className="flex w-full max-w-full items-center gap-1 overflow-x-auto py-0.5 sm:w-auto">
            {flightModes.map((m) => {
              const isActive = currentMode === m.id;
              return (
                <button
                  key={m.id}
                  id={`mode-btn-${m.id}`}
                  onClick={() => onSelectMode(m.id)}
                  title={m.desc}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-amber-500 text-stone-950 font-semibold shadow-md shadow-amber-500/25 scale-[1.02]'
                      : 'hover:bg-stone-800 text-stone-300 hover:text-white'
                  }`}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Action Buttons (Right) */}
          <div className="ml-auto flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-end">
            {/* Record 4K Video */}
            <button
              id="vr-mode-btn"
              onClick={onToggleVR}
              disabled={!vrSupported}
              title={vrSupported ? 'Enter immersive VR (WebXR headset required)' : 'Immersive VR requires a supported WebXR headset and browser'}
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all ${
                vrSupported
                  ? 'border-violet-400/40 bg-violet-500/15 text-violet-200 hover:bg-violet-500/30'
                  : 'cursor-not-allowed border-stone-700 bg-stone-800/80 text-stone-500'
              }`}
            >
              <Headset className="h-4 w-4" />
              <span className="hidden sm:inline">VR</span>
            </button>

            <button
              id="record-video-btn"
              onClick={onToggleRecordVideo}
              title={isRecordingVideo ? 'Stop Video Recording' : 'Record Cinematic Clip (WebM)'}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                isRecordingVideo
                  ? 'bg-red-600 text-white animate-pulse shadow-lg shadow-red-600/40'
                  : 'bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700'
              }`}
            >
              {isRecordingVideo ? <Square className="w-3.5 h-3.5 fill-current" /> : <Video className="w-3.5 h-3.5 text-red-400" />}
              <span className="hidden sm:inline">{isRecordingVideo ? 'STOP REC' : 'REC 4K'}</span>
            </button>

            {/* Snapshot */}
            <button
              id="snapshot-btn"
              onClick={onTakeSnapshot}
              title="Capture 4K Snapshot"
              className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 cursor-pointer transition-all"
            >
              <Camera className="w-4 h-4 text-emerald-400" />
            </button>

            {/* Audio Toggle */}
            <button
              id="audio-toggle-btn"
              onClick={() =>
                onUpdateSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
              }
              title={settings.soundEnabled ? 'Mute Drone Engine' : 'Unmute Drone Engine'}
              className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 cursor-pointer transition-all"
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-amber-400" />
              ) : (
                <VolumeX className="w-4 h-4 text-stone-400" />
              )}
            </button>

            {/* OSD Toggle */}
            <button
              id="osd-toggle-btn"
              onClick={() => onUpdateSettings((prev) => ({ ...prev, showOsd: !prev.showOsd }))}
              title={settings.showOsd ? 'Hide FPV Goggles OSD' : 'Show FPV Goggles OSD'}
              className={`p-2 rounded-xl border cursor-pointer transition-all ${
                settings.showOsd
                  ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-400'
                  : 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-stone-400'
              }`}
            >
              <Eye className="w-4 h-4" />
            </button>

            {/* Settings Drawer Toggle */}
            <button
              id="settings-drawer-btn"
              onClick={() => setShowSettingsDrawer((prev) => !prev)}
              title="Camera, Motion Blur & Environment Settings"
              className={`p-2 rounded-xl border cursor-pointer transition-all ${
                showSettingsDrawer
                  ? 'bg-amber-500 text-stone-950 border-amber-400'
                  : 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-stone-200'
              }`}
            >
              <Sliders className="w-4 h-4" />
            </button>

            {/* Fullscreen */}
            <button
              id="fullscreen-btn"
              onClick={onToggleFullscreen}
              title="Toggle Fullscreen"
              className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 cursor-pointer transition-all hidden sm:block"
            >
              <Maximize className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Manual Flight Controls Key Helper */}
        {currentMode === 'manual' && (
          <>
            <div className="mt-2 hidden flex-wrap items-center justify-between gap-2 border-t border-stone-700/60 pt-2 text-[11px] text-amber-300/90 sm:flex">
              <div>
                <span className="font-semibold text-white">W/S</span>: Forward / Reverse |{' '}
                <span className="font-semibold text-white">A/D</span>: Strafe |{' '}
                <span className="font-semibold text-white">Space/C</span>: Climb & Dive |{' '}
                <span className="font-semibold text-white">Q/E</span>: Yaw | <span className="font-semibold text-white">Gamepad</span>: left stick to fly, right stick to yaw, triggers to climb/dive
              </div>
              <div className="text-stone-400">FPV Acro Mode Active</div>
            </div>
            <div className="border-t border-stone-700/60 pt-2 text-center text-[10px] leading-4 text-amber-200 sm:hidden">
              Touch controls active · WASD / gamepad supported
            </div>
          </>
        )}
      </div>

      {currentMode === 'manual' && (
        <div className="pointer-events-none absolute inset-x-0 top-[48%] z-30 flex -translate-y-1/2 justify-between px-3 sm:top-[62%] sm:px-7">
          <div className="pointer-events-auto grid grid-cols-3 gap-1.5">
            <span />
            {manualButton('KeyW', 'Fly forward', <ArrowUp className="h-5 w-5" />)}
            <span />
            {manualButton('KeyA', 'Strafe left', <ArrowLeft className="h-5 w-5" />)}
            {manualButton('KeyS', 'Fly backward', <ArrowDown className="h-5 w-5" />)}
            {manualButton('KeyD', 'Strafe right', <ArrowRight className="h-5 w-5" />)}
          </div>
          <div className="pointer-events-auto flex flex-col gap-1.5">
            {manualButton('Space', 'Climb', <MoveUp className="h-5 w-5" />)}
            <div className="flex gap-1.5">
              {manualButton('KeyQ', 'Yaw left', <RotateCw className="h-4 w-4 -scale-x-100" />)}
              {manualButton('KeyE', 'Yaw right', <RotateCw className="h-4 w-4" />)}
            </div>
            {manualButton('KeyC', 'Dive', <MoveDown className="h-5 w-5" />)}
          </div>
        </div>
      )}

      {/* Slide-Up Cinematic Settings Panel */}
      {showSettingsDrawer && (
        <div
          id="cinematic-settings-panel"
          className="absolute bottom-24 right-4 z-40 w-80 sm:w-96 bg-stone-900/95 backdrop-blur-lg border border-stone-700/80 rounded-2xl p-5 shadow-2xl text-stone-200 text-xs space-y-4 max-h-[70vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between border-b border-stone-700/70 pb-3">
            <div className="flex items-center gap-2 font-bold text-sm text-amber-400">
              <Sparkles className="w-4 h-4" />
              <span>Cinematic Camera & Physics</span>
            </div>
            <button
              onClick={() => setShowSettingsDrawer(false)}
              className="text-stone-400 hover:text-white text-sm font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Motion Blur Intensity (180 deg Shutter ND Filter) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-stone-300">
                Motion Blur (180° Shutter Angle)
              </span>
              <span className="text-amber-400 font-mono">
                {settings.motionBlurIntensity === 0
                  ? 'OFF'
                  : settings.motionBlurIntensity === 1.0
                  ? 'ND16 (180°)'
                  : `${(settings.motionBlurIntensity * 100).toFixed(0)}%`}
              </span>
            </div>
            <input
              type="range"
              min="0.0"
              max="1.6"
              step="0.1"
              value={settings.motionBlurIntensity}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  motionBlurIntensity: parseFloat(e.target.value),
                }))
              }
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-stone-500">
              <span>Sharp (0°)</span>
              <span>Cinematic ND (180°)</span>
              <span>Hyper Blur (360°)</span>
            </div>
          </div>

          {/* Flight Speed Multiplier */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-stone-300">Flight Airspeed</span>
              <span className="text-amber-400 font-mono">{settings.flightSpeedMultiplier.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.4"
              max="2.2"
              step="0.1"
              value={settings.flightSpeedMultiplier}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  flightSpeedMultiplier: parseFloat(e.target.value),
                }))
              }
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-stone-300">Wide-Angle Lens FOV</span>
              <span className="font-mono text-amber-400">{settings.cameraFov}°</span>
            </div>
            <input
              aria-label="Camera field of view"
              type="range"
              min="90"
              max="130"
              step="1"
              value={settings.cameraFov}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  cameraFov: Number(e.target.value),
                }))
              }
              className="w-full cursor-pointer accent-amber-500"
            />
            <div className="flex justify-between text-[10px] text-stone-500">
              <span>Natural 90°</span>
              <span>Ultra-wide 130°</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-stone-300">Camera Gimbal Tilt</span>
              <span className="font-mono text-amber-400">{settings.gimbalTiltDeg}°</span>
            </div>
            <input
              aria-label="Camera gimbal tilt"
              type="range"
              min="15"
              max="45"
              step="1"
              value={settings.gimbalTiltDeg}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  gimbalTiltDeg: Number(e.target.value),
                }))
              }
              className="w-full cursor-pointer accent-amber-500"
            />
            <div className="flex justify-between text-[10px] text-stone-500">
              <span>Steady cruise</span>
              <span>Fast FPV</span>
            </div>
          </div>

          {/* Gyro Stabilization (Reelsteady / Gyroflow) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-stone-300">
                EIS Gyroflow Stabilization
              </span>
              <span className="text-emerald-400 font-mono">
                {Math.round(settings.gyroStabilization * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.2"
              max="0.98"
              step="0.02"
              value={settings.gyroStabilization}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  gyroStabilization: parseFloat(e.target.value),
                }))
              }
              className="w-full accent-emerald-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-stone-500">
              <span>Dynamic Drone Bank</span>
              <span>Smooth Steadicam</span>
            </div>
          </div>

          {/* Time of Day Lighting */}
          <div className="space-y-2">
            <span className="font-semibold text-stone-300 flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span>Time of Day & Atmosphere</span>
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'golden_hour', label: 'Golden Hour' },
                  { id: 'tropical_noon', label: 'Tropical Noon' },
                  { id: 'misty_morning', label: 'Misty Dawn' },
                  { id: 'sunset_twilight', label: 'Twilight Sky' },
                ] as { id: TimeOfDay; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => onUpdateSettings((prev) => ({ ...prev, timeOfDay: t.id }))}
                  className={`px-2.5 py-1.5 rounded-lg border text-left cursor-pointer transition-all ${
                    settings.timeOfDay === t.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold'
                      : 'bg-stone-800 border-stone-700 text-stone-300 hover:bg-stone-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Color Grade LUT */}
          <div className="space-y-2">
            <span className="font-semibold text-stone-300">Cinematic Color Grade LUT</span>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'vivid', label: 'Vivid Nature' },
                  { id: 'cinematic_teal', label: 'Teal & Orange' },
                  { id: 'golden_amber', label: 'Warm Amber' },
                  { id: 'neutral_film', label: 'Kodak 2383' },
                ] as { id: ColorGrade; label: string }[]
              ).map((c) => (
                <button
                  key={c.id}
                  onClick={() => onUpdateSettings((prev) => ({ ...prev, colorGrade: c.id }))}
                  className={`px-2.5 py-1.5 rounded-lg border text-left cursor-pointer transition-all ${
                    settings.colorGrade === c.id
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-bold'
                      : 'bg-stone-800 border-stone-700 text-stone-300 hover:bg-stone-700'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Letterbox & Sound Volume */}
          <div className="pt-2 border-t border-stone-700/60 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-stone-300">2.39:1 Anamorphic Scope</span>
              <button
                onClick={() =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    cinematicLetterbox: !prev.cinematicLetterbox,
                  }))
                }
                className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                  settings.cinematicLetterbox ? 'bg-amber-500' : 'bg-stone-700'
                }`}
              >
                <div
                  className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-transform ${
                    settings.cinematicLetterbox ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-stone-300">FPV Motor Sound Volume</span>
                <span className="text-amber-400 font-mono">
                  {Math.round(settings.soundVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.0"
                max="1.0"
                step="0.05"
                value={settings.soundVolume}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    soundVolume: parseFloat(e.target.value),
                  }))
                }
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
