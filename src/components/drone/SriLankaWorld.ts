import * as THREE from 'three';
import {
  createSigiriyaRockTexture,
  createSigiriyaBumpTexture,
  createJungleTerrainTexture,
  createBeachSandTexture,
  createWaterTexture,
  createAncientBrickTexture,
} from '../../utils/textures';
import { LocationId, TimeOfDay } from '../../types';

export class SriLankaWorld {
  public scene: THREE.Scene;
  public rockMesh!: THREE.Mesh;
  public summitGroup: THREE.Group = new THREE.Group();
  public lionPawsGroup: THREE.Group = new THREE.Group();
  public treesInstance!: THREE.InstancedMesh;
  public waterGardensGroup: THREE.Group = new THREE.Group();
  private locationGroups = new Map<LocationId, THREE.Group>();
  private terrainMesh!: THREE.Mesh;
  private waterMaterial: THREE.MeshStandardMaterial | null = null;
  private waterTime = 0;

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
    this.initDestinationLandmarks();
    this.setLocation('sigiriya');
  }

  private initDestinationLandmarks() {
    const stone = new THREE.MeshStandardMaterial({ color: 0x9a8064, roughness: 0.9 });
    const paleStone = new THREE.MeshStandardMaterial({ color: 0xd5c4a4, roughness: 0.82 });
    const roof = new THREE.MeshStandardMaterial({ color: 0x8e3f2a, roughness: 0.75 });
    const water = new THREE.MeshStandardMaterial({
      color: 0x54aeb8,
      roughness: 0.2,
      metalness: 0.06,
      emissive: 0x14505a,
      emissiveIntensity: 0.55,
    });
    water.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: this.waterTime };
      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        '#include <common>\nuniform float uTime;'
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        float waveDx = cos(position.x * 0.018 + uTime * 0.72) * 0.047
          + cos(position.x * 0.011 + position.y * 0.02 - uTime * 0.48) * 0.026;
        float waveDy = cos(position.y * 0.02 - uTime * 0.48) * 0.032;
        objectNormal.x -= waveDx;
        objectNormal.y -= waveDy;`
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float swell = sin(position.x * 0.018 + uTime * 0.72) * 2.6
          + sin(position.y * 0.02 - uTime * 0.48 + position.x * 0.011) * 1.6;
        transformed.z += swell;`
      );
      water.userData.shader = shader;
    };
    this.waterMaterial = water;
    const sand = new THREE.MeshStandardMaterial({
      map: createBeachSandTexture(),
      color: 0xffffff,
      roughness: 0.95,
    });
    const hillside = new THREE.MeshStandardMaterial({ color: 0x315a39, roughness: 1 });
    const rock = new THREE.MeshStandardMaterial({ color: 0x746e61, roughness: 0.96 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xc99a32, roughness: 0.68, metalness: 0.18 });
    const whiteStone = new THREE.MeshStandardMaterial({ color: 0xe7dfc8, roughness: 0.82 });
    const caveShade = new THREE.MeshStandardMaterial({ color: 0x26221e, roughness: 1 });
    const addMesh = (
      group: THREE.Group,
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      position: THREE.Vector3
    ) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.copy(position);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    const addGroup = (id: LocationId) => {
      const group = new THREE.Group();
      this.locationGroups.set(id, group);
      this.scene.add(group);
      return group;
    };

    const ella = addGroup('ella');
    for (const x of [-230, -160, 180, 250]) {
      addMesh(
        ella,
        new THREE.ConeGeometry(115, 210 + Math.random() * 70, 7),
        hillside,
        new THREE.Vector3(x, 58, -150 + Math.random() * 300)
      );
    }
    const bridgeDeck = addMesh(
      ella,
      new THREE.BoxGeometry(190, 6, 18),
      stone,
      new THREE.Vector3(0, 49, 0)
    );
    bridgeDeck.rotation.z = -0.035;
    for (let i = -4; i <= 4; i++) {
      const x = i * 19;
      const height = 28 + (4 - Math.abs(i)) * 3;
      addMesh(
        ella,
        new THREE.BoxGeometry(5, height, 13),
        paleStone,
        new THREE.Vector3(x, 49 - height / 2, 0)
      );
      if (i < 4) {
        const arch = addMesh(
          ella,
          new THREE.TorusGeometry(9.5, 1.6, 8, 24, Math.PI),
          paleStone,
          new THREE.Vector3(x + 9.5, 31, 0)
        );
        arch.rotation.z = Math.PI;
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = -250 + i * 34;
      const tree = addMesh(
        ella,
        new THREE.ConeGeometry(12, 45, 7),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color().setHSL(0.28 + Math.random() * 0.08, 0.48, 0.28 + Math.random() * 0.12),
        }),
        new THREE.Vector3(x, 18, (i % 2 ? 1 : -1) * (80 + Math.random() * 90))
      );
      tree.rotation.z = Math.PI;
    }

    const kandy = addGroup('kandy');
    addMesh(
      kandy,
      new THREE.PlaneGeometry(900, 600),
      water,
      new THREE.Vector3(0, 0.5, 210)
    ).rotation.x = -Math.PI / 2;
    addMesh(kandy, new THREE.BoxGeometry(80, 2, 55), paleStone, new THREE.Vector3(0, 2, 0));
    addMesh(kandy, new THREE.BoxGeometry(56, 20, 38), paleStone, new THREE.Vector3(0, 13, 0));
    for (let i = 0; i < 3; i++) {
      const roofMesh = addMesh(
        kandy,
        new THREE.ConeGeometry(48 - i * 9, 13, 4),
        roof,
        new THREE.Vector3(0, 27 + i * 11, 0)
      );
      roofMesh.rotation.y = Math.PI / 4;
    }
    addMesh(kandy, new THREE.ConeGeometry(5, 22, 8), paleStone, new THREE.Vector3(0, 61, 0));
    for (const x of [-230, -120, 120, 230]) {
      addMesh(kandy, new THREE.ConeGeometry(105, 175, 7), hillside, new THREE.Vector3(x, 32, -130));
    }

    const galle = addGroup('galle');
    addMesh(
      galle,
      new THREE.PlaneGeometry(1500, 1200),
      water,
      new THREE.Vector3(0, -0.4, -690)
    ).rotation.x = -Math.PI / 2;
    const wallConfigs = [
      { x: 0, z: -130, w: 240, d: 12 },
      { x: -120, z: -20, w: 12, d: 220 },
      { x: 120, z: -20, w: 12, d: 220 },
      { x: 0, z: 90, w: 240, d: 12 },
    ];
    for (const wall of wallConfigs) {
      addMesh(galle, new THREE.BoxGeometry(wall.w, 18, wall.d), paleStone, new THREE.Vector3(wall.x, 9, wall.z));
    }
    const lighthouse = addMesh(
      galle,
      new THREE.CylinderGeometry(8, 13, 52, 16),
      paleStone,
      new THREE.Vector3(0, 28, -128)
    );
    lighthouse.castShadow = true;
    addMesh(galle, new THREE.ConeGeometry(12, 12, 8), roof, new THREE.Vector3(0, 60, -128));
    addMesh(galle, new THREE.BoxGeometry(140, 2, 95), sand, new THREE.Vector3(0, 0.2, -15));

    const mirissa = addGroup('mirissa');
    addMesh(
      mirissa,
      new THREE.PlaneGeometry(1800, 1000),
      water,
      new THREE.Vector3(0, -0.7, -560)
    ).rotation.x = -Math.PI / 2;
    addMesh(mirissa, new THREE.PlaneGeometry(700, 100), sand, new THREE.Vector3(0, 0.15, -20)).rotation.x =
      -Math.PI / 2;
    for (const x of [-190, -135, -70, 85, 145, 210]) {
      const palm = new THREE.Group();
      palm.position.set(x, 0, 45 + (Math.abs(x) % 40));
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(1.3, 2.2, 36, 7),
        new THREE.MeshStandardMaterial({ color: 0x806344, roughness: 1 })
      );
      trunk.position.y = 18;
      trunk.rotation.z = -0.12;
      palm.add(trunk);
      for (let i = 0; i < 7; i++) {
        const frond = new THREE.Mesh(
          new THREE.ConeGeometry(3, 24, 5),
          new THREE.MeshStandardMaterial({ color: 0x28633a, roughness: 0.9 })
        );
        frond.position.set(Math.cos((i / 7) * Math.PI * 2) * 9, 37, Math.sin((i / 7) * Math.PI * 2) * 9);
        frond.rotation.z = Math.PI / 2 + Math.cos((i / 7) * Math.PI * 2) * 0.55;
        frond.rotation.x = Math.sin((i / 7) * Math.PI * 2) * 0.45;
        palm.add(frond);
      }
      mirissa.add(palm);
    }
    addMesh(mirissa, new THREE.DodecahedronGeometry(28, 1), rock, new THREE.Vector3(-260, 12, -30));

    const yala = addGroup('yala');
    const savannah = new THREE.MeshStandardMaterial({ color: 0x8b8b45, roughness: 1 });
    addMesh(yala, new THREE.DodecahedronGeometry(64, 1), rock, new THREE.Vector3(0, 42, -20));
    addMesh(yala, new THREE.DodecahedronGeometry(31, 1), rock, new THREE.Vector3(42, 23, -8));
    const shrubs = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5), savannah, 100);
    const shrubTransform = new THREE.Object3D();
    for (let i = 0; i < shrubs.count; i++) {
      const x = (Math.random() - 0.5) * 900;
      const z = (Math.random() - 0.5) * 900;
      const shrubHeight = 6 + Math.random() * 9;
      shrubTransform.position.set(x, shrubHeight / 2, z);
      shrubTransform.scale.set(4 + Math.random() * 5, shrubHeight, 4 + Math.random() * 5);
      shrubTransform.rotation.y = Math.random() * Math.PI;
      shrubTransform.updateMatrix();
      shrubs.setMatrixAt(i, shrubTransform.matrix);
    }
    shrubs.instanceMatrix.needsUpdate = true;
    shrubs.castShadow = true;
    yala.add(shrubs);

    const adamsPeak = addGroup('adams_peak');
    const peakRidges = [
      { radius: 235, height: 340, x: 0, y: 120, z: -80 },
      { radius: 175, height: 270, x: 120, y: 102, z: -150 },
      { radius: 110, height: 190, x: -40, y: 84, z: -220 },
    ];
    for (const [i, ridge] of peakRidges.entries()) {
      const mountain = addMesh(
        adamsPeak,
        new THREE.ConeGeometry(ridge.radius, ridge.height, 8),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color().setHSL(0.3, 0.25, 0.24 + i * 0.06),
          roughness: 1,
        }),
        new THREE.Vector3(ridge.x, ridge.y, ridge.z)
      );
      mountain.rotation.y = i * 0.4;
    }
    addMesh(adamsPeak, new THREE.CylinderGeometry(1.6, 2.2, 22, 8), paleStone, new THREE.Vector3(0, 296, 0));
    addMesh(adamsPeak, new THREE.ConeGeometry(4, 9, 8), roof, new THREE.Vector3(0, 312, 0));

    const dambulla = addGroup('dambulla');
    addMesh(dambulla, new THREE.DodecahedronGeometry(155, 2), rock, new THREE.Vector3(0, 52, -30));
    for (const x of [-70, 0, 70]) {
      addMesh(dambulla, new THREE.SphereGeometry(28, 16, 12), caveShade, new THREE.Vector3(x, 32, 98));
    }
    addMesh(dambulla, new THREE.CylinderGeometry(19, 25, 16, 20), gold, new THREE.Vector3(0, 8, 150));
    addMesh(dambulla, new THREE.SphereGeometry(18, 24, 16), gold, new THREE.Vector3(0, 22, 150));
    addMesh(dambulla, new THREE.ConeGeometry(7, 22, 12), gold, new THREE.Vector3(0, 42, 150));

    const anuradhapura = addGroup('anuradhapura');
    addMesh(anuradhapura, new THREE.CylinderGeometry(73, 83, 13, 32), whiteStone, new THREE.Vector3(0, 6, 0));
    addMesh(
      anuradhapura,
      new THREE.SphereGeometry(65, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2),
      whiteStone,
      new THREE.Vector3(0, 12, 0)
    );
    addMesh(anuradhapura, new THREE.CylinderGeometry(10, 19, 30, 12), whiteStone, new THREE.Vector3(0, 88, 0));
    addMesh(anuradhapura, new THREE.ConeGeometry(7, 24, 10), gold, new THREE.Vector3(0, 115, 0));
    addMesh(anuradhapura, new THREE.CylinderGeometry(2, 2, 22, 8), gold, new THREE.Vector3(0, 138, 0));

    const polonnaruwa = addGroup('polonnaruwa');
    addMesh(polonnaruwa, new THREE.CylinderGeometry(58, 64, 5, 32), paleStone, new THREE.Vector3(0, 2.5, 0));
    addMesh(polonnaruwa, new THREE.CylinderGeometry(47, 47, 4, 32), stone, new THREE.Vector3(0, 15, 0));
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      addMesh(
        polonnaruwa,
        new THREE.CylinderGeometry(1.5, 2, 20, 8),
        paleStone,
        new THREE.Vector3(Math.cos(angle) * 40, 13, Math.sin(angle) * 40)
      );
    }
    addMesh(polonnaruwa, new THREE.ConeGeometry(43, 16, 32), roof, new THREE.Vector3(0, 27, 0));
    addMesh(polonnaruwa, new THREE.CapsuleGeometry(8, 21, 4, 8), paleStone, new THREE.Vector3(0, 21, -74));

    const nuwaraEliya = addGroup('nuwara_eliya');
    for (let i = 0; i < 5; i++) {
      addMesh(
        nuwaraEliya,
        new THREE.ConeGeometry(145 - i * 10, 220 - i * 12, 7),
        hillside,
        new THREE.Vector3(-260 + i * 130, 48, -170 - (i % 2) * 80)
      );
    }
    const teaBushes = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5), savannah, 360);
    const teaTransform = new THREE.Object3D();
    for (let i = 0; i < teaBushes.count; i++) {
      const row = Math.floor(i / 30);
      const column = i % 30;
      teaTransform.position.set(-220 + column * 15, 2, 110 + row * 16);
      teaTransform.scale.set(4, 5 + Math.sin(column * 0.4) * 0.8, 4);
      teaTransform.rotation.y = Math.PI / 4;
      teaTransform.updateMatrix();
      teaBushes.setMatrixAt(i, teaTransform.matrix);
    }
    teaBushes.instanceMatrix.needsUpdate = true;
    nuwaraEliya.add(teaBushes);
    addMesh(nuwaraEliya, new THREE.BoxGeometry(28, 18, 24), paleStone, new THREE.Vector3(0, 10, 15));
    addMesh(nuwaraEliya, new THREE.ConeGeometry(23, 12, 4), roof, new THREE.Vector3(0, 25, 15));

    const trincomalee = addGroup('trincomalee');
    addMesh(
      trincomalee,
      new THREE.PlaneGeometry(1500, 1200, 80, 64),
      water,
      new THREE.Vector3(0, -0.5, -660)
    ).rotation.x = -Math.PI / 2;
    addMesh(trincomalee, new THREE.DodecahedronGeometry(115, 1), rock, new THREE.Vector3(0, 48, -40));
    addMesh(trincomalee, new THREE.BoxGeometry(100, 8, 70), paleStone, new THREE.Vector3(0, 24, -18));
    for (let i = 0; i < 5; i++) {
      addMesh(
        trincomalee,
        new THREE.ConeGeometry(34 - i * 5, 20, 4),
        i === 4 ? gold : roof,
        new THREE.Vector3(0, 38 + i * 16, -18)
      ).rotation.y = Math.PI / 4;
    }

    const hortonPlains = addGroup('horton_plains');
    addMesh(hortonPlains, new THREE.BoxGeometry(330, 45, 230), hillside, new THREE.Vector3(-25, 18, 0));
    addMesh(hortonPlains, new THREE.BoxGeometry(28, 125, 210), rock, new THREE.Vector3(150, -32, 0));
    addMesh(hortonPlains, new THREE.PlaneGeometry(100, 100), water, new THREE.Vector3(165, 16, 0)).rotation.y =
      Math.PI / 2;
    for (const x of [-260, -210, 230, 280]) {
      addMesh(hortonPlains, new THREE.ConeGeometry(62, 175, 7), hillside, new THREE.Vector3(x, 55, -130));
    }

    const colombo = addGroup('colombo');
    const cityGround = new THREE.MeshStandardMaterial({ color: 0x4c554d, roughness: 1 });
    const cityRoad = new THREE.MeshStandardMaterial({ color: 0x303638, roughness: 0.96 });
    const cityPark = new THREE.MeshStandardMaterial({ color: 0x4c754b, roughness: 1 });
    const cityGlass = new THREE.MeshStandardMaterial({
      color: 0x526d7a,
      roughness: 0.35,
      metalness: 0.22,
    });
    const cityFacades = [
      new THREE.MeshStandardMaterial({ color: 0xa39b8b, roughness: 0.76 }),
      new THREE.MeshStandardMaterial({ color: 0x747f82, roughness: 0.68, metalness: 0.12 }),
      new THREE.MeshStandardMaterial({ color: 0xc0ad91, roughness: 0.82 }),
      new THREE.MeshStandardMaterial({ color: 0x53616a, roughness: 0.48, metalness: 0.2 }),
    ];
    const cityWindows = new THREE.MeshStandardMaterial({
      color: 0xc3dadd,
      emissive: 0x57777d,
      emissiveIntensity: 0.35,
      roughness: 0.4,
      metalness: 0.1,
    });
    addMesh(
      colombo,
      new THREE.BoxGeometry(1700, 4, 1500),
      cityGround,
      new THREE.Vector3(0, -2, 0)
    ).receiveShadow = true;
    addMesh(colombo, new THREE.PlaneGeometry(1800, 900, 64, 32), water, new THREE.Vector3(0, -1, -1040))
      .rotation.x = -Math.PI / 2;
    addMesh(colombo, new THREE.PlaneGeometry(1500, 90), sand, new THREE.Vector3(0, 0.04, -555)).rotation.x =
      -Math.PI / 2;
    addMesh(colombo, new THREE.BoxGeometry(1120, 0.8, 118), cityPark, new THREE.Vector3(0, 0.4, -426));

    for (const z of [-450, -270, -90, 90, 270, 450]) {
      addMesh(colombo, new THREE.BoxGeometry(1420, 0.3, 15), cityRoad, new THREE.Vector3(0, 0.17, z));
    }
    for (const x of [-540, -360, -180, 0, 180, 360, 540, 720]) {
      addMesh(colombo, new THREE.BoxGeometry(15, 0.3, 1000), cityRoad, new THREE.Vector3(x, 0.18, 0));
    }

    const beiraLake = addMesh(
      colombo,
      new THREE.PlaneGeometry(195, 330, 32, 48),
      water,
      new THREE.Vector3(-285, -0.5, -90)
    );
    beiraLake.rotation.x = -Math.PI / 2;

    const windowGeometry = new THREE.BoxGeometry(5.5, 2.5, 0.8);
    const windows = new THREE.InstancedMesh(windowGeometry, cityWindows, 5000);
    windows.castShadow = false;
    const windowTransform = new THREE.Object3D();
    let windowCount = 0;
    const addWindow = (x: number, y: number, z: number, angle: number) => {
      if (windowCount >= windows.instanceMatrix.count) return;
      windowTransform.position.set(x, y, z);
      windowTransform.rotation.set(0, angle, 0);
      windowTransform.updateMatrix();
      windows.setMatrixAt(windowCount++, windowTransform.matrix);
    };

    let buildingIndex = 0;
    for (let row = -2; row <= 2; row++) {
      for (let column = -3; column <= 3; column++) {
        const x = column * 180 + 90 + (row % 2) * 24;
        const z = row * 180 + 90;
        if (Math.hypot(x - 70, z - 60) < 105) continue;

        const centerFactor = Math.max(0, 1 - Math.hypot(x, z) / 650);
        const width = 42 + ((buildingIndex * 7) % 25);
        const depth = 38 + ((buildingIndex * 11) % 23);
        const height = 28 + ((buildingIndex * 19) % 43) + centerFactor * 55;
        const facade = cityFacades[buildingIndex % cityFacades.length];
        addMesh(
          colombo,
          new THREE.BoxGeometry(width, height, depth),
          facade,
          new THREE.Vector3(x, height / 2, z)
        );
        addMesh(
          colombo,
          new THREE.BoxGeometry(width + 2, 2, depth + 2),
          cityGlass,
          new THREE.Vector3(x, height + 1, z)
        );

        const floors = Math.floor(height / 12);
        const windowColumns = Math.max(2, Math.floor(width / 14));
        const windowRows = Math.max(1, Math.floor(depth / 14));
        for (let floor = 0; floor < floors; floor++) {
          const y = 8 + floor * 11;
          for (let window = 0; window < windowColumns; window++) {
            const windowX = x - (windowColumns - 1) * 7 + window * 14;
            addWindow(windowX, y, z + depth / 2 + 0.45, 0);
            addWindow(windowX, y, z - depth / 2 - 0.45, Math.PI);
          }
          for (let window = 0; window < windowRows; window++) {
            const windowZ = z - (windowRows - 1) * 7 + window * 14;
            addWindow(x + width / 2 + 0.45, y, windowZ, Math.PI / 2);
            addWindow(x - width / 2 - 0.45, y, windowZ, -Math.PI / 2);
          }
        }
        buildingIndex++;
      }
    }
    windows.count = windowCount;
    windows.instanceMatrix.needsUpdate = true;
    colombo.add(windows);

    const lotusTowerPosition = new THREE.Vector3(70, 0, 60);
    const lotusPink = new THREE.MeshStandardMaterial({
      color: 0xd54d82,
      roughness: 0.42,
      metalness: 0.12,
      emissive: 0x54172d,
      emissiveIntensity: 0.18,
    });
    addMesh(
      colombo,
      new THREE.CylinderGeometry(13, 28, 208, 24),
      paleStone,
      lotusTowerPosition.clone().add(new THREE.Vector3(0, 104, 0))
    );
    addMesh(
      colombo,
      new THREE.CylinderGeometry(38, 22, 18, 24),
      cityGlass,
      lotusTowerPosition.clone().add(new THREE.Vector3(0, 210, 0))
    );
    const lotusBloom = addMesh(
      colombo,
      new THREE.SphereGeometry(30, 24, 16),
      lotusPink,
      lotusTowerPosition.clone().add(new THREE.Vector3(0, 238, 0))
    );
    lotusBloom.scale.set(1.12, 0.82, 1.12);
    const lotusRing = addMesh(
      colombo,
      new THREE.TorusGeometry(38, 2.2, 8, 48),
      gold,
      lotusTowerPosition.clone().add(new THREE.Vector3(0, 210, 0))
    );
    lotusRing.rotation.x = Math.PI / 2;
    for (let petalIndex = 0; petalIndex < 8; petalIndex++) {
      const angle = (petalIndex / 8) * Math.PI * 2;
      const petal = addMesh(
        colombo,
        new THREE.ConeGeometry(10, 34, 8),
        lotusPink,
        lotusTowerPosition.clone().add(
          new THREE.Vector3(Math.cos(angle) * 22, 252, Math.sin(angle) * 22)
        )
      );
      petal.rotation.z = Math.cos(angle) * 0.48;
      petal.rotation.x = -Math.sin(angle) * 0.48;
    }
    addMesh(
      colombo,
      new THREE.CylinderGeometry(1.6, 2.2, 58, 12),
      paleStone,
      lotusTowerPosition.clone().add(new THREE.Vector3(0, 286, 0))
    );
    addMesh(
      colombo,
      new THREE.ConeGeometry(2.5, 12, 10),
      gold,
      lotusTowerPosition.clone().add(new THREE.Vector3(0, 321, 0))
    );

    const parkTreeMaterial = new THREE.MeshStandardMaterial({ color: 0x28633a, roughness: 0.95 });
    for (let treeIndex = 0; treeIndex < 16; treeIndex++) {
      const x = -490 + treeIndex * 65;
      const tree = addMesh(
        colombo,
        new THREE.ConeGeometry(9, 28, 7),
        parkTreeMaterial,
        new THREE.Vector3(x, 14, -414 + (treeIndex % 2) * 26)
      );
      tree.castShadow = true;
    }

    const palmTrunkMaterial = new THREE.MeshStandardMaterial({ color: 0x795b3b, roughness: 1 });
    const palmLeafMaterial = new THREE.MeshStandardMaterial({ color: 0x28633a, roughness: 0.9 });
    const palmTrunkGeometry = new THREE.CylinderGeometry(1.3, 2.2, 36, 7);
    const palmFrondGeometry = new THREE.ConeGeometry(3, 24, 5);
    const surfFoam = new THREE.MeshStandardMaterial({
      color: 0xfff8ec,
      emissive: 0xc7e9dd,
      emissiveIntensity: 0.24,
      roughness: 0.6,
      transparent: true,
      opacity: 0.72,
    });
    const addBeachCoast = (id: LocationId, variant: 'lagoon' | 'reef' | 'surf' | 'river') => {
      const coast = addGroup(id);
      addMesh(
        coast,
        new THREE.PlaneGeometry(1700, 1300, 96, 72),
        water,
        new THREE.Vector3(0, -0.65, -620)
      ).rotation.x = -Math.PI / 2;
      addMesh(coast, new THREE.PlaneGeometry(1000, 250), sand, new THREE.Vector3(0, 0.12, 118)).rotation.x =
        -Math.PI / 2;

      for (let i = 0; i < 5; i++) {
        const points = Array.from({ length: 33 }, (_, pointIndex) => {
          const x = -350 + pointIndex * 21.875;
          const z =
            -15 +
            i * 12 +
            Math.sin(x * 0.014 + i * 1.2) * 7 +
            Math.sin(x * 0.037 - i * 0.7) * 2.5;
          return new THREE.Vector3(x, 0.19 + i * 0.012, z);
        });
        const foam = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 96, 0.7 + (i % 2) * 0.25, 4, false),
          surfFoam
        );
        foam.receiveShadow = true;
        coast.add(foam);
      }

      const palms = variant === 'reef' ? 12 : 9;
      for (let i = 0; i < palms; i++) {
        const x = (i - (palms - 1) / 2) * (variant === 'reef' ? 52 : 68);
        const palm = new THREE.Group();
        palm.position.set(x, 0, 230 + (i % 2) * 48);
        const trunk = new THREE.Mesh(palmTrunkGeometry, palmTrunkMaterial);
        trunk.position.y = 18;
        trunk.rotation.z = Math.sin(i * 2.2) * 0.13;
        trunk.castShadow = true;
        palm.add(trunk);
        for (let frondIndex = 0; frondIndex < 7; frondIndex++) {
          const angle = (frondIndex / 7) * Math.PI * 2;
          const frond = new THREE.Mesh(palmFrondGeometry, palmLeafMaterial);
          frond.position.set(Math.cos(angle) * 9, 37, Math.sin(angle) * 9);
          frond.rotation.z = Math.PI / 2 + Math.cos(angle) * 0.55;
          frond.rotation.x = Math.sin(angle) * 0.45;
          frond.castShadow = true;
          palm.add(frond);
        }
        coast.add(palm);
      }

      const coastalHillside = new THREE.MeshStandardMaterial({ color: 0x527348, roughness: 1 });
      for (let i = 0; i < 5; i++) {
        const headland = addMesh(
          coast,
          new THREE.SphereGeometry(1, 24, 16),
          coastalHillside,
          new THREE.Vector3(-480 + i * 240, 32, 490 + (i % 2) * 65)
        );
        headland.scale.set(155 + (i % 2) * 25, 82 + (i % 3) * 12, 118);
      }

      const reefMaterial = new THREE.MeshStandardMaterial({
        color: variant === 'reef' ? 0x338c7d : 0x477f77,
        roughness: 0.75,
        transparent: true,
        opacity: 0.68,
      });
      for (let i = 0; i < 8; i++) {
        const reef = addMesh(
          coast,
          new THREE.DodecahedronGeometry(10 + (i % 3) * 4, 1),
          reefMaterial,
          new THREE.Vector3(-310 + i * 88, -0.1, -90 + (i % 2) * 44)
        );
        reef.scale.y = 0.25;
      }

      if (variant === 'lagoon' || variant === 'river') {
        const boat = addMesh(
          coast,
          new THREE.BoxGeometry(58, 4, 12),
          variant === 'river' ? paleStone : roof,
          new THREE.Vector3(95, 4, 38)
        );
        boat.rotation.y = -0.18;
        const sail = addMesh(
          coast,
          new THREE.ConeGeometry(14, 34, 3),
          whiteStone,
          new THREE.Vector3(95, 23, 38)
        );
        sail.rotation.y = Math.PI / 6;
      }

      if (variant === 'surf') {
        const hutMaterial = new THREE.MeshStandardMaterial({ color: 0xa5683b, roughness: 0.92 });
        for (let i = 0; i < 4; i++) {
          const hutX = -240 + i * 155;
          addMesh(coast, new THREE.BoxGeometry(42, 18, 34), paleStone, new THREE.Vector3(hutX, 9, 310));
          addMesh(coast, new THREE.ConeGeometry(32, 18, 4), hutMaterial, new THREE.Vector3(hutX, 25, 310))
            .rotation.y = Math.PI / 4;
        }
        for (const x of [-115, -45, 28, 102]) {
          const board = addMesh(
            coast,
            new THREE.BoxGeometry(4, 1.4, 28),
            gold,
            new THREE.Vector3(x, 1.1, 150 + (Math.abs(x) % 35))
          );
          board.rotation.y = -0.25;
        }
      }

      reefMaterial.needsUpdate = true;
      coastalHillside.needsUpdate = true;
    };

    addBeachCoast('bentota', 'river');
    addBeachCoast('unawatuna', 'lagoon');
    addBeachCoast('hikkaduwa', 'reef');
    addBeachCoast('arugam_bay', 'surf');

    for (const material of [
      stone,
      paleStone,
      roof,
      water,
      sand,
      hillside,
      rock,
      savannah,
      gold,
      whiteStone,
      caveShade,
      palmTrunkMaterial,
      palmLeafMaterial,
      surfFoam,
    ]) {
      material.needsUpdate = true;
    }
  }

  public setLocation(location: LocationId) {
    const isSigiriya = location === 'sigiriya';
    this.rockMesh.visible = isSigiriya;
    this.summitGroup.visible = isSigiriya;
    this.lionPawsGroup.visible = isSigiriya;
    this.waterGardensGroup.visible = isSigiriya;
    this.treesInstance.visible = [
      'sigiriya',
      'ella',
      'kandy',
      'dambulla',
      'anuradhapura',
      'polonnaruwa',
      'nuwara_eliya',
      'horton_plains',
    ].includes(location);

    for (const [id, group] of this.locationGroups) {
      group.visible = id === location;
    }
    this.terrainMesh.visible = !['bentota', 'unawatuna', 'hikkaduwa', 'arugam_bay', 'colombo'].includes(location);

    const skyMat = this.skyMesh.material as THREE.ShaderMaterial;
    const palettes: Partial<Record<LocationId, [number, number, number]>> = {
      ella: [0x426b91, 0xb9c9b0, 0xc7d6d3],
      kandy: [0x4b7f9e, 0xd6ac78, 0xd3c2a8],
      colombo: [0x536d86, 0xf1ad76, 0x9ab3b4],
      galle: [0x1479a0, 0xe9bd88, 0x8bb7bc],
      mirissa: [0x2184b7, 0xffc47a, 0x8ac9ce],
      yala: [0x687a67, 0xe2b66f, 0xc8b16e],
      adams_peak: [0x3e567d, 0x9aafbd, 0x9eabb8],
      dambulla: [0x607a9c, 0xe0b278, 0xc5b6a0],
      anuradhapura: [0x5987a8, 0xe8c08a, 0xd1c1a6],
      polonnaruwa: [0x527b9b, 0xdcb98a, 0xc8b7a0],
      nuwara_eliya: [0x526d83, 0xb9c9b0, 0xc3d1c9],
      trincomalee: [0x1d7fa6, 0xf0c080, 0x85bac4],
      horton_plains: [0x4b6984, 0xa6b8bf, 0xb5c4bd],
      bentota: [0x167da0, 0xf1c589, 0x82bdc0],
      unawatuna: [0x1688a6, 0xffc885, 0x91c6be],
      hikkaduwa: [0x1681a6, 0xf5c17e, 0x83c0c4],
      arugam_bay: [0x146f9a, 0xf2bd7a, 0x83b6ba],
    };
    const palette = palettes[location];
    if (palette) {
      skyMat.uniforms.topColor.value.setHex(palette[0]);
      skyMat.uniforms.bottomColor.value.setHex(palette[1]);
      this.fog.color.setHex(palette[2]);
    } else {
      this.setTimeOfDay('golden_hour');
    }
  }

  public update(deltaSeconds: number) {
    this.waterTime += Math.min(Math.max(deltaSeconds, 0), 0.05);
    const shader = this.waterMaterial?.userData.shader;
    if (shader?.uniforms?.uTime) {
      shader.uniforms.uTime.value = this.waterTime;
    }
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

    this.terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    this.terrainMesh.receiveShadow = true;
    this.scene.add(this.terrainMesh);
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
    const locationGeometries = new Set<THREE.BufferGeometry>();
    const locationMaterials = new Set<THREE.Material>();
    for (const group of this.locationGroups.values()) {
      group.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          locationGeometries.add(object.geometry);
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => locationMaterials.add(material));
        }
      });
      this.scene.remove(group);
    }
    locationGeometries.forEach((geometry) => geometry.dispose());
    locationMaterials.forEach((material) => {
      if (material instanceof THREE.MeshStandardMaterial) material.map?.dispose();
      material.dispose();
    });
    this.locationGroups.clear();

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
