export type FlightMode = 
  | 'orbit' 
  | 'canopy_skim' 
  | 'summit_dive' 
  | 'full_reel' 
  | 'manual';

export type LocationId =
  | 'sigiriya'
  | 'ella'
  | 'kandy'
  | 'colombo'
  | 'galle'
  | 'mirissa'
  | 'yala'
  | 'adams_peak'
  | 'dambulla'
  | 'anuradhapura'
  | 'polonnaruwa'
  | 'nuwara_eliya'
  | 'trincomalee'
  | 'horton_plains'
  | 'bentota'
  | 'unawatuna'
  | 'hikkaduwa'
  | 'arugam_bay';

export type TimeOfDay = 'golden_hour' | 'tropical_noon' | 'misty_morning' | 'sunset_twilight';

export type ColorGrade = 'vivid' | 'cinematic_teal' | 'golden_amber' | 'neutral_film';

export interface TelemetryData {
  speedKmh: number;
  altitudeM: number;
  throttlePct: number;
  batteryVolts: number;
  pitchDeg: number;
  rollDeg: number;
  yawDeg: number;
  distanceToRockM: number;
  satellites: number;
  flightTimeSec: number;
  currentMode: FlightMode;
}

export interface DroneSettings {
  motionBlurIntensity: number; // 0 (off) to 1.5 (heavy)
  flightSpeedMultiplier: number; // 0.5x to 2.5x
  cameraFov: number; // 90 to 130 degrees
  gimbalTiltDeg: number; // 15 to 45 degrees
  timeOfDay: TimeOfDay;
  colorGrade: ColorGrade;
  showOsd: boolean;
  cinematicLetterbox: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  gyroStabilization: number; // 0 to 1 (Reelsteady / Gyroflow)
}
