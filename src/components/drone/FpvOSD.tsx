import React from 'react';
import { TelemetryData } from '../../types';

interface FpvOSDProps {
  telemetry: TelemetryData;
  isRecordingVideo: boolean;
  recordingDuration: number;
  locationName: string;
}

export const FpvOSD: React.FC<FpvOSDProps> = ({
  telemetry,
  isRecordingVideo,
  recordingDuration,
  locationName,
}) => {
  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const modeLabels: Record<string, string> = {
    orbit: 'CINEMATIC 360° ORBIT',
    canopy_skim: 'LOW LEVEL CANOPY RUN',
    summit_dive: 'LANDMARK SUMMIT DIVE',
    full_reel: 'DESTINATION CINEMATIC REEL',
    manual: 'MANUAL ACRO FPV PILOT',
  };

  return (
    <div
      id="fpv-osd-overlay"
      className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-6 font-mono text-emerald-400 select-none text-xs sm:text-sm drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
    >
      {/* Top Header Bar */}
      <div className="flex items-center justify-between">
        {/* Left: Battery & Power */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-xs px-2.5 py-1 rounded border border-emerald-500/30">
            <span className="inline-block w-2.5 h-3.5 border border-emerald-400 rounded-xs relative">
              <span
                className="absolute bottom-0 left-0 right-0 bg-emerald-400"
                style={{ height: `${Math.min(100, Math.max(10, (telemetry.batteryVolts - 21) * 25))}%` }}
              />
            </span>
            <span className="font-bold tracking-wider">{telemetry.batteryVolts}V</span>
            <span className="text-[10px] text-emerald-400/80">6S</span>
          </div>

          <div className="hidden sm:flex items-center gap-1 bg-black/40 backdrop-blur-xs px-2 py-1 rounded border border-emerald-500/30">
            <span>SATS:</span>
            <span className="font-bold">{telemetry.satellites}</span>
          </div>
        </div>

        {/* Center: Flight Mode & Home Heading */}
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-2 bg-black/50 backdrop-blur-xs px-3 py-1 rounded-full border border-emerald-500/40">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-bold tracking-wider text-xs sm:text-sm text-emerald-300">
              {modeLabels[telemetry.currentMode] || telemetry.currentMode.toUpperCase()}
            </span>
          </div>
          <div className="text-[10px] tracking-widest text-emerald-400/80 mt-0.5">
            {locationName.toUpperCase()} • SRI LANKA
          </div>
        </div>

        {/* Right: REC Status & Resolution */}
        <div className="flex items-center gap-2.5">
          {isRecordingVideo ? (
            <div className="flex items-center gap-1.5 bg-red-950/70 border border-red-500/60 px-2.5 py-1 rounded text-red-400 animate-pulse font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
              <span>REC 4K {formatTime(recordingDuration)}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded border border-emerald-500/30 text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>4K 60FPS</span>
            </div>
          )}
          <div className="hidden sm:block bg-black/40 px-2 py-1 rounded border border-emerald-500/30 text-[11px]">
            ND16 • 1/120s
          </div>
        </div>
      </div>

      {/* Artificial Horizon & Pitch/Roll Crosshair (Center) */}
      <div className="relative flex-1 flex items-center justify-center">
        {/* Pitch Ladder */}
        <div
          className="relative w-48 h-48 flex items-center justify-center transition-transform duration-75"
          style={{
            transform: `rotate(${-telemetry.rollDeg}deg) translateY(${telemetry.pitchDeg * 1.8}px)`,
          }}
        >
          {/* Horizon Line */}
          <div className="absolute w-40 flex items-center justify-between">
            <div className="w-14 h-0.5 bg-emerald-400/70" />
            <div className="w-14 h-0.5 bg-emerald-400/70" />
          </div>

          {/* +10 Degree Pitch */}
          <div className="absolute top-10 w-24 flex items-center justify-between">
            <div className="w-7 h-0.5 bg-emerald-400/40" />
            <span className="text-[9px] text-emerald-400/60">+10</span>
            <div className="w-7 h-0.5 bg-emerald-400/40" />
          </div>

          {/* -10 Degree Pitch */}
          <div className="absolute bottom-10 w-24 flex items-center justify-between">
            <div className="w-7 h-0.5 bg-emerald-400/40" />
            <span className="text-[9px] text-emerald-400/60">-10</span>
            <div className="w-7 h-0.5 bg-emerald-400/40" />
          </div>
        </div>

        {/* Center Reticle (Stays fixed relative to drone body) */}
        <div className="absolute w-8 h-8 pointer-events-none flex items-center justify-center">
          <div className="w-2 h-2 border border-emerald-400 rounded-full" />
          <div className="absolute w-1 h-0.5 bg-emerald-400 -left-2" />
          <div className="absolute w-1 h-0.5 bg-emerald-400 -right-2" />
          <div className="absolute h-1 w-0.5 bg-emerald-400 -top-2" />
        </div>

        {/* Left Telemetry Column (Speed & Throttle) */}
        <div className="absolute left-4 sm:left-10 flex flex-col gap-3 bg-black/35 backdrop-blur-xs p-2.5 rounded border border-emerald-500/20">
          <div>
            <div className="text-[10px] text-emerald-400/70">SPEED</div>
            <div className="text-lg sm:text-xl font-bold tracking-tight text-white">
              {telemetry.speedKmh} <span className="text-xs text-emerald-400 font-normal">KM/H</span>
            </div>
          </div>
          <div>
            <div className="text-[10px] text-emerald-400/70">THROTTLE</div>
            <div className="flex items-center gap-1.5">
              <div className="w-14 h-2 bg-stone-900 border border-emerald-500/40 rounded-xs overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all duration-75"
                  style={{ width: `${telemetry.throttlePct}%` }}
                />
              </div>
              <span className="text-xs font-semibold">{telemetry.throttlePct}%</span>
            </div>
          </div>
        </div>

        {/* Right Telemetry Column (Altitude & Proximity) */}
        <div className="absolute right-4 sm:right-10 flex flex-col gap-3 bg-black/35 backdrop-blur-xs p-2.5 rounded border border-emerald-500/20 text-right">
          <div>
            <div className="text-[10px] text-emerald-400/70">ALTITUDE (AGL)</div>
            <div className="text-lg sm:text-xl font-bold tracking-tight text-white">
              {telemetry.altitudeM} <span className="text-xs text-emerald-400 font-normal">M</span>
            </div>
          </div>
          <div>
            <div className="text-[10px] text-emerald-400/70">LANDMARK DISTANCE</div>
            <div className="text-xs sm:text-sm font-semibold text-emerald-300">
              {telemetry.distanceToRockM} M
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Footer Bar */}
      <div className="flex items-center justify-between border-t border-emerald-500/20 pt-2">
        <div className="flex items-center gap-4 text-[11px] text-emerald-300/90">
          <span>YAW: {telemetry.yawDeg}°</span>
          <span className="hidden sm:inline">PITCH: {telemetry.pitchDeg}°</span>
          <span className="hidden sm:inline">ROLL: {telemetry.rollDeg}°</span>
        </div>

        <div className="flex items-center gap-3 text-[11px]">
          <span className="bg-black/40 px-2 py-0.5 rounded border border-emerald-500/20">
            FLIGHT TIME: {formatTime(telemetry.flightTimeSec)}
          </span>
          <span className="text-emerald-400/60 hidden md:inline">
            EIS: GYROFLOW STABILIZED
          </span>
        </div>
      </div>
    </div>
  );
};
