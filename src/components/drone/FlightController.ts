import * as THREE from 'three';
import { FlightMode, LocationId, TelemetryData } from '../../types';

export class FlightController {
  public camera: THREE.PerspectiveCamera;
  public mode: FlightMode = 'orbit';
  public location: LocationId = 'sigiriya';
  public speedMultiplier = 1.0;
  public gimbalTiltDeg = 25.0; // Standard FPV camera up-tilt
  public gyroStabilization = 0.85; // 0 (raw acro) to 1 (gyroflow locked)

  // Spline progress
  private splineT = 0;
  private orbitSpline!: THREE.CatmullRomCurve3;
  private canopySpline!: THREE.CatmullRomCurve3;
  private diveSpline!: THREE.CatmullRomCurve3;
  private fullReelSpline!: THREE.CatmullRomCurve3;

  // Manual Flight Physics
  public manualPos = new THREE.Vector3(-220, 45, 120);
  public manualVel = new THREE.Vector3(0, 0, 0);
  public manualRotation = new THREE.Euler(0, -Math.PI / 4, 0, 'YXZ');
  public inputs = {
    forward: 0,
    backward: 0,
    left: 0,
    right: 0,
    up: 0,
    down: 0,
    yawLeft: 0,
    yawRight: 0,
    rollLeft: 0,
    rollRight: 0,
  };

  // Smoothing & Camera dynamics
  private currentCamPos = new THREE.Vector3();
  private currentCamTarget = new THREE.Vector3();
  private currentRoll = 0;
  private lastCamPos = new THREE.Vector3();
  public currentVelocity = new THREE.Vector3();
  public angularVelocity = new THREE.Vector3();
  private lastRotation = new THREE.Euler();

  // Telemetry state
  private batteryVoltage = 25.1;
  private flightTimer = 0;
  private focusHeight = 110;
  private flightRadius = 1;
  private flightHeightScale = 1;

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    this.initFlightSplines();
  }

  private initFlightSplines() {
    const adaptPath = (points: THREE.Vector3[]) =>
      points.map(
        (point) =>
          new THREE.Vector3(
            point.x * this.flightRadius,
            Math.max(5, this.focusHeight + (point.y - 110) * this.flightHeightScale),
            point.z * this.flightRadius
          )
      );

    // 1. The Classic Sigiriya 360 Orbit:
    // Smooth 360-degree sweep around the rock, showing off the vertical granite walls,
    // northern Lion Paws, western Mirror Wall, and panoramic tropical horizon.
    const orbitPoints = [
      new THREE.Vector3(-210, 140, 0),      // West (Mirror Wall side, over water gardens)
      new THREE.Vector3(-150, 155, 160),    // North-West
      new THREE.Vector3(0, 135, 185),       // North (Right facing the colossal Lion Paws)
      new THREE.Vector3(160, 150, 130),     // North-East
      new THREE.Vector3(190, 160, -20),     // East (Sheer sunrise face)
      new THREE.Vector3(130, 175, -170),    // South-East
      new THREE.Vector3(-30, 165, -190),    // South
      new THREE.Vector3(-180, 150, -110),   // South-West
    ];
    this.orbitSpline = new THREE.CatmullRomCurve3(adaptPath(orbitPoints), true, 'centripetal', 0.5);

    // 2. Low Jungle Canopy Skim & Vertical Cliff Pull-Up:
    // Flits 6-12m above tropical palms, skims reflecting water pools at 130 km/h,
    // then aggressively yaws and rockets straight up the 180m sheer cliff face!
    const canopyPoints = [
      new THREE.Vector3(-380, 8, 20),      // Low approach over outer jungle
      new THREE.Vector3(-310, 6, -15),     // Ultra-low tree crown brush
      new THREE.Vector3(-240, 5, 25),      // Skimming right over the water garden pond
      new THREE.Vector3(-170, 7, -5),      // Along the central ancient promenade
      new THREE.Vector3(-120, 14, 0),      // Rapid acceleration towards the western base
      new THREE.Vector3(-95, 45, 0),       // Banking up into vertical climb
      new THREE.Vector3(-85, 95, 10),      // Hugging the sheer overhang
      new THREE.Vector3(-80, 155, 20),     // Skimming past the mirror wall gallery
      new THREE.Vector3(-60, 195, 10),     // Punching over the summit rim
      new THREE.Vector3(-10, 192, -10),    // Leveling off over King Kashyapa's royal pool
      new THREE.Vector3(70, 170, -60),     // Rolling away into open sky
      new THREE.Vector3(180, 110, -120),   // Descending loop back to start
      new THREE.Vector3(60, 40, -200),
      new THREE.Vector3(-160, 20, -180),
      new THREE.Vector3(-320, 14, -80),
    ];
    this.canopySpline = new THREE.CatmullRomCurve3(adaptPath(canopyPoints), true, 'centripetal', 0.5);

    // 3. Summit Palace Dive:
    // Cruising above summit ruins, diving off the edge past the giant Lion's Paws!
    const divePoints = [
      new THREE.Vector3(0, 240, -80),     // High altitude dive entry above clouds
      new THREE.Vector3(0, 205, -30),     // Skimming summit palace terraces
      new THREE.Vector3(5, 195, 20),      // Passing royal bathing pool
      new THREE.Vector3(0, 185, 75),      // Approaching northern precipice
      new THREE.Vector3(0, 145, 115),     // High-speed power dive right past Lion's Paws!
      new THREE.Vector3(0, 75, 135),      // Pulling out of dive above tree line
      new THREE.Vector3(-60, 30, 170),    // Sharp left bank turn
      new THREE.Vector3(-180, 45, 120),   // Low level exit over forest
      new THREE.Vector3(-240, 95, 0),     // Climbing back up
      new THREE.Vector3(-160, 180, -110), // Ascending spiral back to high altitude
    ];
    this.diveSpline = new THREE.CatmullRomCurve3(adaptPath(divePoints), true, 'centripetal', 0.5);

    // 4. Full Master Reel (combines the cinematic highlights)
    const reelPoints = [
      ...canopyPoints.slice(0, 10),
      ...orbitPoints,
      ...divePoints.slice(3, 8),
    ];
    this.fullReelSpline = new THREE.CatmullRomCurve3(adaptPath(reelPoints), true, 'centripetal', 0.4);

    this.currentCamPos.copy(this.orbitSpline.points[0]);
    this.lastCamPos.copy(this.orbitSpline.points[0]);
  }

  public setLocation(location: LocationId) {
    const presets: Record<LocationId, { focus: number; heightScale: number; radius: number }> = {
      sigiriya: { focus: 110, heightScale: 1, radius: 1 },
      ella: { focus: 48, heightScale: 0.46, radius: 1.1 },
      kandy: { focus: 36, heightScale: 0.4, radius: 1 },
      colombo: { focus: 62, heightScale: 0.48, radius: 1.35 },
      galle: { focus: 28, heightScale: 0.34, radius: 1.15 },
      mirissa: { focus: 20, heightScale: 0.3, radius: 1.2 },
      yala: { focus: 55, heightScale: 0.5, radius: 1.2 },
      adams_peak: { focus: 170, heightScale: 1.1, radius: 1.15 },
      dambulla: { focus: 52, heightScale: 0.42, radius: 1.05 },
      anuradhapura: { focus: 45, heightScale: 0.45, radius: 1.25 },
      polonnaruwa: { focus: 36, heightScale: 0.38, radius: 1 },
      nuwara_eliya: { focus: 55, heightScale: 0.5, radius: 1.2 },
      trincomalee: { focus: 38, heightScale: 0.4, radius: 1.2 },
      horton_plains: { focus: 62, heightScale: 0.55, radius: 1.3 },
      bentota: { focus: 20, heightScale: 0.28, radius: 1.25 },
      unawatuna: { focus: 18, heightScale: 0.25, radius: 1.18 },
      hikkaduwa: { focus: 19, heightScale: 0.27, radius: 1.22 },
      arugam_bay: { focus: 21, heightScale: 0.3, radius: 1.25 },
    };
    const preset = presets[location];
    this.location = location;
    this.focusHeight = preset.focus;
    this.flightHeightScale = preset.heightScale;
    this.flightRadius = preset.radius;
    this.initFlightSplines();
    this.splineT = 0;
    this.currentCamTarget.set(0, this.focusHeight, 0);
    this.camera.position.copy(this.currentCamPos);
  }

  public setMode(mode: FlightMode) {
    this.mode = mode;
    this.splineT = 0;
    if (mode === 'manual') {
      this.manualPos.copy(this.camera.position);
      this.manualVel.set(0, 0, 0);
    }
  }

  public update(delta: number): TelemetryData {
    this.flightTimer += delta;
    const clampedDelta = Math.min(delta, 0.1);

    let targetPos = new THREE.Vector3();
    let lookTarget = new THREE.Vector3(0, this.focusHeight, 0);
    let calculatedRoll = 0;
    let throttle = 0.55;

    if (this.mode === 'manual') {
      this.updateManualFlight(clampedDelta);
      targetPos.copy(this.manualPos);
      throttle = Math.min(1.0, 0.4 + this.manualVel.length() / 40);
    } else {
      let activeSpline = this.orbitSpline;
      let baseSpeed = 0.022;

      if (this.mode === 'canopy_skim') {
        activeSpline = this.canopySpline;
        baseSpeed = 0.038; // Faster dynamic canopy rush
      } else if (this.mode === 'summit_dive') {
        activeSpline = this.diveSpline;
        baseSpeed = 0.042; // Fast power dive
      } else if (this.mode === 'full_reel') {
        activeSpline = this.fullReelSpline;
        baseSpeed = 0.016;
      }

      // Advance spline progress
      this.splineT = (this.splineT + clampedDelta * baseSpeed * this.speedMultiplier) % 1.0;
      targetPos = activeSpline.getPointAt(this.splineT);

      // Tangent vector for camera heading and bank roll calculation
      const forwardTangent = activeSpline.getTangentAt(this.splineT).normalize();
      const lookAheadT = (this.splineT + 0.02) % 1.0;
      const futurePos = activeSpline.getPointAt(lookAheadT);

      if (this.mode === 'orbit') {
        // In orbit mode: look slightly ahead along tangent, blended with focus on the rock center
        lookTarget.set(0, this.focusHeight + Math.sin(this.splineT * Math.PI * 2) * 12, 0);
        // Bank into the turn: FPV quadcopters bank heavily during curves
        calculatedRoll = -0.32 * this.speedMultiplier;
        throttle = 0.58;
      } else if (this.mode === 'canopy_skim') {
        // Look along flight velocity vector with dynamic upward tilt
        lookTarget.copy(targetPos).add(forwardTangent.clone().multiplyScalar(45));
        lookTarget.y += Math.tan((this.gimbalTiltDeg * Math.PI) / 180) * 30;

        // Dynamic banking based on horizontal curvature
        const curveDelta = futurePos.clone().sub(targetPos);
        const headingCross = forwardTangent.x * curveDelta.z - forwardTangent.z * curveDelta.x;
        calculatedRoll = THREE.MathUtils.clamp(-headingCross * 8.0, -0.65, 0.65);
        throttle = targetPos.y < 20 ? 0.75 : 0.92;
      } else if (this.mode === 'summit_dive') {
        lookTarget.copy(targetPos).add(forwardTangent.clone().multiplyScalar(50));
        calculatedRoll = Math.sin(this.splineT * Math.PI * 4) * 0.25;
        throttle = this.splineT > 0.3 && this.splineT < 0.6 ? 0.25 : 0.85; // Low throttle during dive, full punchout on pullout
      } else {
        lookTarget.copy(targetPos).add(forwardTangent.clone().multiplyScalar(40));
        calculatedRoll = -0.2;
        throttle = 0.65;
      }
    }

    // Apply Gyro-stabilization (Reelsteady / Gyroflow filter effect)
    // Blend between raw motion and smoothed camera transform
    const smoothFactor = 1.0 - Math.pow(1.0 - THREE.MathUtils.clamp(this.gyroStabilization, 0.1, 0.98), clampedDelta * 18);
    this.currentCamPos.lerp(targetPos, smoothFactor);
    this.currentCamTarget.lerp(lookTarget, smoothFactor);
    this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, calculatedRoll, smoothFactor);

    // Update Camera Transform
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentCamTarget);
    this.camera.rotateZ(this.currentRoll);

    // Compute velocity and angular velocity for the Motion Blur shader
    this.currentVelocity.copy(this.camera.position).sub(this.lastCamPos).divideScalar(clampedDelta);
    this.lastCamPos.copy(this.camera.position);

    const currentRot = this.camera.rotation;
    this.angularVelocity.set(
      currentRot.x - this.lastRotation.x,
      currentRot.y - this.lastRotation.y,
      currentRot.z - this.lastRotation.z
    ).divideScalar(clampedDelta);
    this.lastRotation.copy(currentRot);

    // Compute live telemetry for OSD
    const speedMs = this.currentVelocity.length();
    const speedKmh = Math.round(speedMs * 3.6);
    const altitudeM = Math.max(1, Math.round(this.camera.position.y));
    const distToRock = Math.round(
      new THREE.Vector2(this.camera.position.x, this.camera.position.z).length()
    );

    // Voltage simulation: drops slightly under high throttle
    const loadSag = (throttle - 0.5) * 0.4;
    const discharge = (this.flightTimer / 600) * 2.8;
    this.batteryVoltage = Math.max(21.6, 25.2 - discharge - loadSag);

    const pitchDeg = Math.round((this.camera.rotation.x * 180) / Math.PI);
    const rollDeg = Math.round((this.currentRoll * 180) / Math.PI);
    const yawDeg = Math.round(((this.camera.rotation.y * 180) / Math.PI + 360) % 360);

    return {
      speedKmh,
      altitudeM,
      throttlePct: Math.round(throttle * 100),
      batteryVolts: Number(this.batteryVoltage.toFixed(1)),
      pitchDeg,
      rollDeg,
      yawDeg,
      distanceToRockM: distToRock,
      satellites: 21,
      flightTimeSec: Math.floor(this.flightTimer),
      currentMode: this.mode,
    };
  }

  private updateManualFlight(delta: number) {
    const forward = new THREE.Vector3(0, 0, -1).applyEuler(this.manualRotation);
    const right = new THREE.Vector3(1, 0, 0).applyEuler(this.manualRotation);
    const up = new THREE.Vector3(0, 1, 0);

    const gamepad = navigator.getGamepads?.().find((pad) => pad?.connected) ?? null;
    const axis = (value: number | undefined) => {
      const current = value ?? 0;
      return Math.abs(current) < 0.14 ? 0 : current;
    };
    const leftX = axis(gamepad?.axes[0]);
    const leftY = axis(gamepad?.axes[1]);
    const rightX = axis(gamepad?.axes[2]);
    const leftTrigger = gamepad?.buttons[6]?.value ?? 0;
    const rightTrigger = gamepad?.buttons[7]?.value ?? 0;
    const forwardInput = Math.max(this.inputs.forward, Math.max(0, -leftY));
    const backwardInput = Math.max(this.inputs.backward, Math.max(0, leftY));
    const leftInput = Math.max(this.inputs.left, Math.max(0, -leftX));
    const rightInput = Math.max(this.inputs.right, Math.max(0, leftX));
    const yawLeftInput = Math.max(this.inputs.yawLeft, Math.max(0, -rightX));
    const yawRightInput = Math.max(this.inputs.yawRight, Math.max(0, rightX));
    const climbInput = Math.max(this.inputs.up, rightTrigger);
    const diveInput = Math.max(this.inputs.down, leftTrigger);

    const accel = new THREE.Vector3();
    const moveSpeed = 95.0 * this.speedMultiplier;

    if (forwardInput) accel.add(forward.clone().multiplyScalar(moveSpeed * forwardInput));
    if (backwardInput) accel.add(forward.clone().multiplyScalar(-moveSpeed * 0.6 * backwardInput));
    if (leftInput) accel.add(right.clone().multiplyScalar(-moveSpeed * 0.7 * leftInput));
    if (rightInput) accel.add(right.clone().multiplyScalar(moveSpeed * 0.7 * rightInput));
    if (climbInput) accel.add(up.clone().multiplyScalar(moveSpeed * 0.8 * climbInput));
    if (diveInput) accel.add(up.clone().multiplyScalar(-moveSpeed * 0.8 * diveInput));

    // Drag / air resistance
    this.manualVel.add(accel.multiplyScalar(delta));
    this.manualVel.multiplyScalar(Math.pow(0.92, delta * 60));
    this.manualPos.add(this.manualVel.clone().multiplyScalar(delta));

    // Prevent crashing below ground (min altitude 3m)
    if (this.manualPos.y < 4) {
      this.manualPos.y = 4;
      this.manualVel.y = Math.max(0, this.manualVel.y);
    }

    // Yaw / Roll rotation
    const rotSpeed = 1.4;
    if (yawLeftInput) this.manualRotation.y += rotSpeed * yawLeftInput * delta;
    if (yawRightInput) this.manualRotation.y -= rotSpeed * yawRightInput * delta;
    if (this.inputs.rollLeft) this.manualRotation.z += rotSpeed * delta;
    if (this.inputs.rollRight) this.manualRotation.z -= rotSpeed * delta;

    // Return roll towards upright gently if no input
    if (!this.inputs.rollLeft && !this.inputs.rollRight) {
      this.manualRotation.z *= 0.94;
    }
  }

  public handleKeyDown(code: string) {
    switch (code) {
      case 'KeyW':
      case 'ArrowUp':
        this.inputs.forward = 1;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.inputs.backward = 1;
        break;
      case 'KeyA':
        this.inputs.left = 1;
        break;
      case 'KeyD':
        this.inputs.right = 1;
        break;
      case 'Space':
      case 'KeyR':
        this.inputs.up = 1;
        break;
      case 'KeyC':
      case 'KeyF':
        this.inputs.down = 1;
        break;
      case 'KeyQ':
      case 'ArrowLeft':
        this.inputs.yawLeft = 1;
        break;
      case 'KeyE':
      case 'ArrowRight':
        this.inputs.yawRight = 1;
        break;
    }
  }

  public handleKeyUp(code: string) {
    switch (code) {
      case 'KeyW':
      case 'ArrowUp':
        this.inputs.forward = 0;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.inputs.backward = 0;
        break;
      case 'KeyA':
        this.inputs.left = 0;
        break;
      case 'KeyD':
        this.inputs.right = 0;
        break;
      case 'Space':
      case 'KeyR':
        this.inputs.up = 0;
        break;
      case 'KeyC':
      case 'KeyF':
        this.inputs.down = 0;
        break;
      case 'KeyQ':
      case 'ArrowLeft':
        this.inputs.yawLeft = 0;
        break;
      case 'KeyE':
      case 'ArrowRight':
        this.inputs.yawRight = 0;
        break;
    }
  }
}
