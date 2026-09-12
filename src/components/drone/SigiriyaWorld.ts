import * as THREE from 'three';
import {
  createSigiriyaRockTexture,
  createSigiriyaBumpTexture,
  createJungleTerrainTexture,
  createWaterTexture,
  createAncientBrickTexture,
} from '../../utils/textures';
import { TimeOfDay } from '../../types';

export class SigiriyaWorld {
  public scene: THREE.Scene;
  public rockMesh!: THREE.Mesh;
  public summitGroup: THREE.Group = new THREE.Group();
  public lionPawsGroup: THREE.Group = new THREE.Group();
  public treesInstance!: THREE.InstancedMesh;
  public waterGardensGroup: THREE.Group = new THREE.Group();

  // Lighting
  private dirLight!: THREE.DirectionalLight;
  private ambientLight!: THREE.AmbientLight;
  private hemiLight!: THREE.HemisphereLight;
  private fog!: THREE.FogExp2;
  private skyMesh!: THREE.Mesh;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.initLighting();
    this.initSky();
    this.initTerrain();
    this.initSigiriyaRock();
    this.initLionPaws();
    this.initSummitPalace();
    this.initWaterGardens();
    this.initTropicalForest();
  }

  private initLighting() {
    this.ambientLight = new THREE.AmbientLight(0xffecd2, 0.45);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xffe8c8, 0x1a4020, 0.65);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xffd49e, 2.0);
    this.dirLight.position.set(400, 280, 300);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 50;
    this.dirLight.shadow.camera.far = 1200;
    const d = 400;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.001;
    this.scene.add(this.dirLight);

    this.fog = new THREE.FogExp2(0xd6c2a5, 0.00095);
    this.scene.fog = this.fog;
  }

  private initSky() {
    // Atmospheric celestial skydome with dynamic time-of-day gradient
    const skyGeo = new THREE.SphereGeometry(1800, 32, 24);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        topColor: { value: new THREE.Color(0x3b75a6) },
        bottomColor: { value: new THREE.Color(0xf6cf9f) },
        sunPosition: { value: new THREE.Vector3(400, 280, 300).normalize() },
        offset: { value: 30 },
        exponent: { value: 0.6 },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform vec3 sunPosition;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;

        void main() {
          float h = normalize(vWorldPosition + offset).y;
          vec3 sky = mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0));
          
          // Sun disc & atmospheric flare
          vec3 dir = normalize(vWorldPosition);
          float sunDot = max(dot(dir, sunPosition), 0.0);
          float sunHalo = pow(sunDot, 64.0) * 1.5;
          float sunDisc = pow(sunDot, 1024.0) * 4.0;
          sky += vec3(1.0, 0.85, 0.6) * (sunHalo + sunDisc);

          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyMesh);
  }

  private initTerrain() {
    // 2500m x 2500m surrounding jungle landscape
    const terrainGeo = new THREE.PlaneGeometry(2600, 2600, 80, 80);
    terrainGeo.rotateX(-Math.PI / 2);

    const pos = terrainGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const distFromCenter = Math.sqrt(x * x + z * z);

      // Flatter around Sigiriya base (0-220m), gentle jungle knolls and distant hills further away
      if (distFromCenter > 220) {
        const factor = Math.min(1.0, (distFromCenter - 220) / 700);
        const hill = Math.sin(x * 0.005) * Math.cos(z * 0.005) * 45 * factor;
        const knoll = Math.sin(x * 0.015 + z * 0.01) * 15 * factor;
        pos.setY(i, Math.max(0, hill + knoll));
      } else {
        // Flat plateau around Sigiriya base with slight drainage slope
        pos.setY(i, Math.sin(x * 0.02) * 1.5);
      }
    }
    terrainGeo.computeVertexNormals();

    const terrainTex = createJungleTerrainTexture();
    const terrainMat = new THREE.MeshStandardMaterial({
      map: terrainTex,
      roughness: 0.85,
      metalness: 0.1,
    });

    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    this.scene.add(terrain);
  }

  /**
   * Sculpted 3D Sigiriya Rock (Lion Rock Monolith)
   * Authentic shape: ~180m high, dramatic overhangs on the west and north,
   * flat summit plateau with palace ruins.
   */
  private initSigiriyaRock() {
    const height = 180;
    const radialSegments = 72;
    const heightSegments = 48;
    const rockGeo = new THREE.CylinderGeometry(85, 95, height, radialSegments, heightSegments, false);

    const pos = rockGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      // Normalize height 0 (bottom) to 1 (top)
      const ny = (y + height / 2) / height;

      // Sigiriya is elliptical in plan view (longer North-South, narrower East-West)
      const angle = Math.atan2(z, x);
      const ellipseFactorX = 1.0 + Math.sin(angle) * 0.18;
      const ellipseFactorZ = 1.35 + Math.cos(angle * 2) * 0.12;
      x *= ellipseFactorX;
      z *= ellipseFactorZ;

      // Characteristic profile: Narrower base, dramatic overhang between 60m and 140m, flat top
      let profileBulge = 1.0;
      if (ny < 0.25) {
        // Sloped base scree
        profileBulge = 0.95 + (0.25 - ny) * 0.2;
      } else if (ny >= 0.25 && ny < 0.8) {
        // Famous Sigiriya western overhang and vertical granite monolith cliffs
        const t = (ny - 0.25) / 0.55;
        profileBulge = 1.0 + Math.sin(t * Math.PI) * 0.22;
        // Extra overhang on Western face (Mirror Wall side)
        if (x < 0) {
          profileBulge += Math.sin(t * Math.PI) * 0.12;
        }
      } else {
        // Flattening towards the royal palace summit
        profileBulge = 1.08 - (ny - 0.8) * 0.2;
      }

      x *= profileBulge;
      z *= profileBulge;

      // Natural jagged rock crevices, vertical fissures and granite weathering
      const angleFreq = angle * 8.0;
      const verticalFreq = ny * 32.0;
      const rockNoise =
        Math.sin(angleFreq) * Math.cos(verticalFreq) * 3.5 +
        Math.sin(angle * 19.0 + ny * 12.0) * 1.8 +
        Math.cos(angle * 3.0) * 6.0;

      x += Math.cos(angle) * rockNoise;
      z += Math.sin(angle) * rockNoise;

      pos.setXYZ(i, x, y + height / 2, z);
    }

    rockGeo.computeVertexNormals();

    const rockTex = createSigiriyaRockTexture(1024, 1024);
    const rockBump = createSigiriyaBumpTexture(512, 512);

    const rockMat = new THREE.MeshStandardMaterial({
      map: rockTex,
      bumpMap: rockBump,
      bumpScale: 3.5,
      roughness: 0.9,
      metalness: 0.05,
    });

    this.rockMesh = new THREE.Mesh(rockGeo, rockMat);
    this.rockMesh.castShadow = true;
    this.rockMesh.receiveShadow = true;
    this.scene.add(this.rockMesh);
  }

  /**
   * The Famous Ancient Lion Paws (Lion Gate Entrance) on the northern terrace at ~120m height
   */
  private initLionPaws() {
    this.lionPawsGroup = new THREE.Group();
    this.lionPawsGroup.position.set(0, 115, 108); // Northern terrace

    // Carved colossal granite lion paw material
    const pawMat = new THREE.MeshStandardMaterial({
      color: 0xc49b72,
      roughness: 0.88,
      metalness: 0.05,
    });

    const createSinglePaw = (xOffset: number) => {
      const paw = new THREE.Group();
      paw.position.set(xOffset, 0, 0);

      // Main paw mass
      const baseGeo = new THREE.BoxGeometry(16, 9, 22);
      const baseMesh = new THREE.Mesh(baseGeo, pawMat);
      baseMesh.position.set(0, 4.5, 0);
      paw.add(baseMesh);

      // 3 prominent curved lion claws
      for (let c = -1; c <= 1; c++) {
        const clawGeo = new THREE.ConeGeometry(2.4, 7, 8);
        clawGeo.rotateX(Math.PI / 3);
        const clawMesh = new THREE.Mesh(clawGeo, pawMat);
        clawMesh.position.set(c * 4.6, 2, 11);
        paw.add(clawMesh);
      }
      return paw;
    };

    const leftPaw = createSinglePaw(-18);
    const rightPaw = createSinglePaw(18);
    this.lionPawsGroup.add(leftPaw);
    this.lionPawsGroup.add(rightPaw);

    // Ancient stone staircase between the lion paws leading up into the rock
    const stairGeo = new THREE.BoxGeometry(14, 25, 30);
    stairGeo.rotateX(0.45);
    const stairMesh = new THREE.Mesh(
      stairGeo,
      new THREE.MeshStandardMaterial({ color: 0x8a7258, roughness: 0.95 })
    );
    stairMesh.position.set(0, 12, -4);
    this.lionPawsGroup.add(stairMesh);

    this.scene.add(this.lionPawsGroup);
  }

  /**
   * Summit Royal Palace Ruins (Kashyapa's Palace, terraced gardens, bathing pool)
   */
  private initSummitPalace() {
    this.summitGroup = new THREE.Group();
    const summitHeight = 180;
    this.summitGroup.position.set(0, summitHeight, 0);

    const brickTex = createAncientBrickTexture();
    const brickMat = new THREE.MeshStandardMaterial({
      map: brickTex,
      roughness: 0.85,
    });

    // Royal Bathing Pool (carved out of the solid summit rock)
    const poolBorderGeo = new THREE.BoxGeometry(38, 3, 26);
    const poolBorder = new THREE.Mesh(poolBorderGeo, brickMat);
    poolBorder.position.set(5, 1, 0);
    this.summitGroup.add(poolBorder);

    // Water inside the pool with sky reflection
    const poolWaterGeo = new THREE.PlaneGeometry(34, 22);
    poolWaterGeo.rotateX(-Math.PI / 2);
    const waterTex = createWaterTexture();
    const poolWaterMat = new THREE.MeshStandardMaterial({
      map: waterTex,
      roughness: 0.15,
      metalness: 0.8,
      color: 0x367e78,
    });
    const poolWater = new THREE.Mesh(poolWaterGeo, poolWaterMat);
    poolWater.position.set(5, 2.2, 0);
    this.summitGroup.add(poolWater);

    // Terraced foundations & ancient palace pavilion ruins
    const ruinsConfigs = [
      { x: -35, z: -20, w: 22, h: 2.5, d: 28 },
      { x: -28, z: 25, w: 30, h: 3.0, d: 18 },
      { x: 32, z: -15, w: 26, h: 2.0, d: 22 },
      { x: 28, z: 30, w: 24, h: 2.8, d: 20 },
      { x: 0, z: -45, w: 40, h: 3.5, d: 16 },
    ];

    ruinsConfigs.forEach((cfg) => {
      const geo = new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d);
      const mesh = new THREE.Mesh(geo, brickMat);
      mesh.position.set(cfg.x, cfg.h / 2 + 0.5, cfg.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.summitGroup.add(mesh);
    });

    this.scene.add(this.summitGroup);
  }

  /**
   * Ancient Landscaped Water Gardens at Sigiriya's Western Base
   */
  private initWaterGardens() {
    this.waterGardensGroup = new THREE.Group();
    this.waterGardensGroup.position.set(-180, 0.4, 0);

    const waterMat = new THREE.MeshStandardMaterial({
      map: createWaterTexture(),
      roughness: 0.2,
      metalness: 0.75,
      color: 0x225c52,
    });

    const walkwayMat = new THREE.MeshStandardMaterial({
      color: 0x96826c,
      roughness: 0.9,
    });

    // Symmetrical reflecting pools and moat
    const poolSizes = [
      { x: -60, z: -35, w: 50, d: 28 },
      { x: -60, z: 35, w: 50, d: 28 },
      { x: -130, z: 0, w: 40, d: 90 },
      { x: 20, z: -50, w: 35, d: 22 },
      { x: 20, z: 50, w: 35, d: 22 },
    ];

    poolSizes.forEach((p) => {
      const poolGeo = new THREE.PlaneGeometry(p.w, p.d);
      poolGeo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(poolGeo, waterMat);
      mesh.position.set(p.x, 0.2, p.z);
      this.waterGardensGroup.add(mesh);

      // Stone border around pool
      const borderGeo = new THREE.BoxGeometry(p.w + 4, 1.2, p.d + 4);
      const border = new THREE.Mesh(borderGeo, walkwayMat);
      border.position.set(p.x, 0.1, p.z);
      this.waterGardensGroup.add(border);
    });

    // Central ancient promenade leading straight towards the rock
    const promenadeGeo = new THREE.PlaneGeometry(240, 14);
    promenadeGeo.rotateX(-Math.PI / 2);
    const promenade = new THREE.Mesh(promenadeGeo, walkwayMat);
    promenade.position.set(-40, 0.3, 0);
    this.waterGardensGroup.add(promenade);

    this.scene.add(this.waterGardensGroup);
  }

  /**
   * Thousands of Instanced Lush Sri Lankan Rainforest Trees
   * Low canopy flight passes directly through and above these!
   */
  private initTropicalForest() {
    const treeCount = 1400;
    // Composite tree: Trunk + lush rounded leafy crown
    const crownGeo = new THREE.DodecahedronGeometry(7, 1);
    
    // Varying tropical emerald foliage hues
    const foliageMat = new THREE.MeshStandardMaterial({
      color: 0x2e6628,
      roughness: 0.8,
      metalness: 0.05,
      flatShading: true,
    });

    this.treesInstance = new THREE.InstancedMesh(crownGeo, foliageMat, treeCount);
    this.treesInstance.castShadow = true;
    this.treesInstance.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let idx = 0;

    for (let i = 0; i < treeCount; i++) {
      // Scatter trees in concentric rings around Sigiriya
      const angle = Math.random() * Math.PI * 2;
      // Keep clear of the immediate rock footprint (80m-110m) and central promenade
      const dist = 110 + Math.random() * 850;
      let x = Math.cos(angle) * dist;
      let z = Math.sin(angle) * dist;

      // Don't place inside the main water garden ponds
      if (x > -280 && x < -120 && Math.abs(z) < 55) {
        x -= 60;
      }

      // Height variation (palm trees, giant banyans, mahogany)
      const scale = 0.65 + Math.random() * 0.9;
      const treeHeight = 10 + scale * 14;
      dummy.position.set(x, treeHeight, z);
      dummy.scale.set(scale * (0.85 + Math.random() * 0.3), scale * (0.9 + Math.random() * 0.4), scale * (0.85 + Math.random() * 0.3));
      dummy.rotation.y = Math.random() * Math.PI;
      dummy.updateMatrix();

      this.treesInstance.setMatrixAt(idx, dummy.matrix);

      // Color variation: Emerald green, deep olive, lime canopy highlights
      const greenVariation = 0.25 + Math.random() * 0.22;
      color.setRGB(0.12 + Math.random() * 0.08, greenVariation, 0.08 + Math.random() * 0.06);
      this.treesInstance.setColorAt(idx, color);

      idx++;
    }

    this.treesInstance.instanceMatrix.needsUpdate = true;
    if (this.treesInstance.instanceColor) {
      this.treesInstance.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.treesInstance);
  }

  /**
   * Change Time of Day lighting presets
   */
  public setTimeOfDay(time: TimeOfDay) {
    const skyMat = this.skyMesh.material as THREE.ShaderMaterial;

    switch (time) {
      case 'golden_hour': // Iconic tropical sunrise/sunset over Sigiriya
        this.dirLight.color.setHex(0xffaa5e);
        this.dirLight.intensity = 2.4;
        this.dirLight.position.set(450, 160, 320);
        this.ambientLight.color.setHex(0xffcb97);
        this.ambientLight.intensity = 0.55;
        this.hemiLight.color.setHex(0xffc58a);
        this.hemiLight.groundColor.setHex(0x183015);
        this.fog.color.setHex(0xdcb88e);
        this.fog.density = 0.0009;

        skyMat.uniforms.topColor.value.setHex(0x356598);
        skyMat.uniforms.bottomColor.value.setHex(0xf39e55);
        skyMat.uniforms.sunPosition.value.set(450, 160, 320).normalize();
        break;

      case 'tropical_noon': // High sun, intense emerald jungle greens
        this.dirLight.color.setHex(0xfff8ee);
        this.dirLight.intensity = 2.6;
        this.dirLight.position.set(100, 500, 120);
        this.ambientLight.color.setHex(0xd7ebff);
        this.ambientLight.intensity = 0.7;
        this.hemiLight.color.setHex(0x9bd2ff);
        this.hemiLight.groundColor.setHex(0x284f22);
        this.fog.color.setHex(0xb2d6eb);
        this.fog.density = 0.00065;

        skyMat.uniforms.topColor.value.setHex(0x1f6db5);
        skyMat.uniforms.bottomColor.value.setHex(0x97d6f5);
        skyMat.uniforms.sunPosition.value.set(100, 500, 120).normalize();
        break;

      case 'misty_morning': // Ethereal mountain mist over Sri Lankan jungle
        this.dirLight.color.setHex(0xffddb8);
        this.dirLight.intensity = 1.4;
        this.dirLight.position.set(300, 90, 200);
        this.ambientLight.color.setHex(0xd0e0e8);
        this.ambientLight.intensity = 0.8;
        this.hemiLight.color.setHex(0xd8e8ef);
        this.hemiLight.groundColor.setHex(0x1c3320);
        this.fog.color.setHex(0xcfdbe3);
        this.fog.density = 0.0022; // Thicker low mist

        skyMat.uniforms.topColor.value.setHex(0x567b96);
        skyMat.uniforms.bottomColor.value.setHex(0xd7e0e5);
        skyMat.uniforms.sunPosition.value.set(300, 90, 200).normalize();
        break;

      case 'sunset_twilight': // Deep amber and violet twilight
        this.dirLight.color.setHex(0xff6e3d);
        this.dirLight.intensity = 1.8;
        this.dirLight.position.set(-450, 80, -250);
        this.ambientLight.color.setHex(0x8f5d75);
        this.ambientLight.intensity = 0.45;
        this.hemiLight.color.setHex(0xb5637e);
        this.hemiLight.groundColor.setHex(0x121e16);
        this.fog.color.setHex(0x6b4554);
        this.fog.density = 0.0011;

        skyMat.uniforms.topColor.value.setHex(0x1c2b4e);
        skyMat.uniforms.bottomColor.value.setHex(0xd35d51);
        skyMat.uniforms.sunPosition.value.set(-450, 80, -250).normalize();
        break;
    }
  }

  public dispose() {
    this.rockMesh?.geometry?.dispose();
    if (Array.isArray(this.rockMesh?.material)) {
      this.rockMesh.material.forEach((m) => m.dispose());
    } else {
      this.rockMesh?.material?.dispose();
    }
    this.treesInstance?.geometry?.dispose();
    this.skyMesh?.geometry?.dispose();
  }
}
