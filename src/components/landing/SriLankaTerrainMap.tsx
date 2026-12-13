import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import * as THREE from 'three';
import { MapPin } from 'lucide-react';
import { SriLankaLocation } from '../../locations';
import { LocationId } from '../../types';
import sriLankaBoundary from '../../data/sri-lanka-boundary.json';
import sriLankaElevation from '../../data/sri-lanka-elevation.json';

interface SriLankaTerrainMapProps {
  locations: SriLankaLocation[];
  selectedLocationId: SriLankaLocation['id'];
  onSelect: (locationId: SriLankaLocation['id']) => void;
}

const MAP_CENTER_LONGITUDE = 80.72;
const MAP_CENTER_LATITUDE = 7.85;
const MAP_SCALE_X = 3.5;
const MAP_SCALE_Y = 3.8;
const TERRAIN_VERTICAL_SCALE = 0.00055;
const elevationGrid = sriLankaElevation;
const MARKER_OFFSETS: Partial<Record<LocationId, [number, number]>> = {
  sigiriya: [-3, -8],
  ella: [15, -12],
  kandy: [-16, 0],
  colombo: [-18, -12],
  galle: [-18, 0],
  mirissa: [2, 17],
  yala: [14, 0],
  adams_peak: [-14, 10],
  dambulla: [-15, -10],
  anuradhapura: [-8, 2],
  polonnaruwa: [14, -2],
  nuwara_eliya: [8, 11],
  trincomalee: [16, -7],
  horton_plains: [12, 12],
  bentota: [-15, -9],
  unawatuna: [15, 12],
  hikkaduwa: [10, -12],
  arugam_bay: [14, 8],
};
const LABEL_OFFSETS: Partial<Record<LocationId, [number, number]>> = {
  sigiriya: [8, -24],
  ella: [14, -18],
  kandy: [-108, -12],
  colombo: [-112, -30],
  galle: [-94, -20],
  mirissa: [10, 16],
  yala: [12, 12],
  adams_peak: [-114, 18],
  dambulla: [-110, -18],
  anuradhapura: [-128, -12],
  polonnaruwa: [12, -24],
  nuwara_eliya: [-128, 16],
  trincomalee: [12, 2],
  horton_plains: [12, 12],
  bentota: [-104, -20],
  unawatuna: [12, 16],
  hikkaduwa: [-105, 13],
  arugam_bay: [14, 12],
};

function mapCoordinates(longitude: number, latitude: number, height = 0.5) {
  return new THREE.Vector3(
    (longitude - MAP_CENTER_LONGITUDE) * MAP_SCALE_X,
    (MAP_CENTER_LATITUDE - latitude) * MAP_SCALE_Y,
    height
  );
}

function mapPoint(position: readonly [number, number], height = 0.5) {
  return mapCoordinates(position[0], position[1], height);
}

function terrainElevationAt(x: number, y: number) {
  const column = THREE.MathUtils.clamp(
    ((x - elevationGrid.minX) / (elevationGrid.maxX - elevationGrid.minX)) * elevationGrid.segmentsX,
    0,
    elevationGrid.segmentsX
  );
  const row = THREE.MathUtils.clamp(
    ((y - elevationGrid.minY) / (elevationGrid.maxY - elevationGrid.minY)) * elevationGrid.segmentsY,
    0,
    elevationGrid.segmentsY
  );
  const left = Math.floor(column);
  const top = Math.floor(row);
  const right = Math.min(elevationGrid.segmentsX, left + 1);
  const bottom = Math.min(elevationGrid.segmentsY, top + 1);
  const xBlend = column - left;
  const yBlend = row - top;
  const sample = (sampleColumn: number, sampleRow: number) =>
    elevationGrid.heights[sampleRow * (elevationGrid.segmentsX + 1) + sampleColumn] ?? 0;
  const north = THREE.MathUtils.lerp(sample(left, top), sample(right, top), xBlend);
  const south = THREE.MathUtils.lerp(sample(left, bottom), sample(right, bottom), xBlend);
  return Math.max(0, THREE.MathUtils.lerp(north, south, yBlend)) * TERRAIN_VERTICAL_SCALE;
}

function elevationForMapPosition(position: readonly [number, number]) {
  const [x, y] = mapPoint(position, 0);
  return terrainElevationAt(x, y);
}

function isPointInPolygon(x: number, y: number, polygon: readonly THREE.Vector2[]) {
  let inside = false;
  for (let current = 0, previous = polygon.length - 1; current < polygon.length; previous = current++) {
    const a = polygon[current];
    const b = polygon[previous];
    const crossesY = (a.y > y) !== (b.y > y);
    if (crossesY && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

export function SriLankaTerrainMap({
  locations,
  selectedLocationId,
  onSelect,
}: SriLankaTerrainMapProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markerRefs = useRef(new Map<SriLankaLocation['id'], HTMLDivElement>());
  const [hoveredId, setHoveredId] = useState<SriLankaLocation['id'] | null>(null);
  const [mapError, setMapError] = useState(false);
  const dragRef = useRef({ active: false, pointerId: -1, x: 0, y: 0, azimuth: 0, elevation: 0.95 });
  const selectedLocation = locations.find((location) => location.id === (hoveredId ?? selectedLocationId));

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
    } catch (error) {
      console.error('Unable to initialize the interactive 3D island map.', error);
      setMapError(true);
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0d1d25');
    const camera = new THREE.OrthographicCamera(-8, 8, 8, -8, 0.1, 100);
    const cameraViewHeight = 16;
    const resizeCamera = (width: number, height: number) => {
      const aspect = width / height;
      camera.left = (-cameraViewHeight * aspect) / 2;
      camera.right = (cameraViewHeight * aspect) / 2;
      camera.top = cameraViewHeight / 2;
      camera.bottom = -cameraViewHeight / 2;
      camera.updateProjectionMatrix();
    };
    resizeCamera(stage.clientWidth || 1, stage.clientHeight || 1);
    const radius = 21;
    const setCameraPosition = () => {
      const { azimuth, elevation } = dragRef.current;
      camera.position.set(
        radius * Math.sin(azimuth) * Math.cos(elevation),
        radius * Math.sin(elevation),
        -radius * Math.cos(azimuth) * Math.cos(elevation)
      );
      camera.lookAt(0, 0.35, 0);
    };
    setCameraPosition();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshBasicMaterial({ color: 0x0b303c })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.32;
    scene.add(ocean);

    scene.add(new THREE.HemisphereLight(0xbde9ef, 0x263e38, 2.2));
    const sun = new THREE.DirectionalLight(0xffe6bc, 3.2);
    sun.position.set(-5, 12, 8);
    scene.add(sun);
    const rimLight = new THREE.DirectionalLight(0x5de6c1, 1.6);
    rimLight.position.set(6, 8, -7);
    scene.add(rimLight);

    const turntable = new THREE.Group();
    scene.add(turntable);
    const island = new THREE.Group();
    island.rotation.x = -Math.PI / 2;
    // Mirror east-west; the projected HTML markers use this group's transform too.
    island.scale.x = -1;
    turntable.add(island);

    const polygons = sriLankaBoundary.features[0].geometry.coordinates;
    const shapes = polygons.map((polygon) => {
      const shape = new THREE.Shape();
      const outline = polygon[0];
      outline.forEach(([longitude, latitude], index) => {
        const point = mapCoordinates(longitude, latitude);
        if (index === 0) shape.moveTo(point.x, point.y);
        else shape.lineTo(point.x, point.y);
      });
      shape.closePath();
      for (const hole of polygon.slice(1)) {
        const path = new THREE.Path();
        hole.forEach(([longitude, latitude], index) => {
          const point = mapCoordinates(longitude, latitude);
          if (index === 0) path.moveTo(point.x, point.y);
          else path.lineTo(point.x, point.y);
        });
        path.closePath();
        shape.holes.push(path);
      }
      return shape;
    });

    const landGeometry = new THREE.ExtrudeGeometry(shapes, {
      depth: 0.42,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.055,
      bevelThickness: 0.055,
      curveSegments: 10,
    });
    const land = new THREE.Mesh(landGeometry, [
      new THREE.MeshStandardMaterial({ color: 0x354b35, roughness: 0.95 }),
      new THREE.MeshStandardMaterial({ color: 0x796548, roughness: 0.88 }),
    ]);
    land.position.z = 0.03;
    land.castShadow = true;
    land.receiveShadow = true;
    island.add(land);

    const outlineRings = shapes.map((shape) =>
      shape.getPoints(10).map(({ x, y }) => new THREE.Vector2(x, y))
    );
    const outline = outlineRings.flat();
    const minX = Math.min(...outline.map(({ x }) => x));
    const maxX = Math.max(...outline.map(({ x }) => x));
    const minY = Math.min(...outline.map(({ y }) => y));
    const maxY = Math.max(...outline.map(({ y }) => y));
    const segmentsX = elevationGrid.segmentsX;
    const segmentsY = elevationGrid.segmentsY;
    const terrainPositions: number[] = [];
    const terrainColors: number[] = [];
    const terrainIndices: number[] = [];
    const lowland = new THREE.Color(0x54824a);
    const upland = new THREE.Color(0x87965b);
    const summit = new THREE.Color(0xb4a773);
    const color = new THREE.Color();

    for (let row = 0; row <= segmentsY; row++) {
      const y = minY + ((maxY - minY) * row) / segmentsY;
      for (let column = 0; column <= segmentsX; column++) {
        const x = minX + ((maxX - minX) * column) / segmentsX;
        const elevation = terrainElevationAt(x, y);
        const normalizedElevation = THREE.MathUtils.clamp(elevation / 1.05, 0, 1);
        color.copy(lowland).lerp(upland, Math.min(1, normalizedElevation * 1.8));
        if (normalizedElevation > 0.55) {
          color.lerp(summit, (normalizedElevation - 0.55) * 1.25);
        }
        terrainPositions.push(x, y, 0.49 + elevation);
        terrainColors.push(color.r, color.g, color.b);

        if (column === segmentsX || row === segmentsY) continue;
        const nextX = minX + ((maxX - minX) * (column + 0.5)) / segmentsX;
        const nextY = minY + ((maxY - minY) * (row + 0.5)) / segmentsY;
        if (!outlineRings.some((ring) => isPointInPolygon(nextX, nextY, ring))) continue;
        const lowerLeft = row * (segmentsX + 1) + column;
        const lowerRight = lowerLeft + 1;
        const upperLeft = lowerLeft + segmentsX + 1;
        const upperRight = upperLeft + 1;
        terrainIndices.push(lowerLeft, lowerRight, upperRight, lowerLeft, upperRight, upperLeft);
      }
    }

    const terrainGeometry = new THREE.BufferGeometry();
    terrainGeometry.setAttribute('position', new THREE.Float32BufferAttribute(terrainPositions, 3));
    terrainGeometry.setAttribute('color', new THREE.Float32BufferAttribute(terrainColors, 3));
    terrainGeometry.setIndex(terrainIndices);
    terrainGeometry.computeVertexNormals();
    const terrain = new THREE.Mesh(
      terrainGeometry,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 })
    );
    terrain.castShadow = true;
    terrain.receiveShadow = true;
    island.add(terrain);

    const rivers = new THREE.Group();
    const riverMaterial = new THREE.MeshStandardMaterial({
      color: 0x55aebb,
      roughness: 0.32,
      metalness: 0.08,
      emissive: 0x0b3841,
      emissiveIntensity: 0.22,
    });
    for (const route of [
      [[80.64, 7.29], [80.76, 7.14], [80.85, 7.29], [80.98, 7.54], [81.1, 7.9], [81.22, 8.3]],
      [[80.82, 7.06], [80.65, 6.96], [80.47, 6.82], [80.28, 6.64], [80.12, 6.94]],
      [[80.78, 6.95], [80.73, 6.76], [80.57, 6.58], [80.42, 6.36], [80.3, 6.2]],
    ] as const) {
      const points = route.map((coordinates) => {
        const { x, y } = mapPoint(coordinates, 0);
        return new THREE.Vector3(x, y, 0.505 + elevationForMapPosition(coordinates));
      });
      const river = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 64, 0.025, 5, false),
        riverMaterial
      );
      river.receiveShadow = true;
      rivers.add(river);
    }
    island.add(rivers);

    const lakeMaterial = new THREE.MeshStandardMaterial({
      color: 0x398f9b,
      roughness: 0.28,
      metalness: 0.12,
    });
    for (const [coordinates, radiusX, radiusY] of [
      [[80.4, 8.35], 0.15, 0.22],
      [[81.0, 7.93], 0.12, 0.2],
      [[80.64, 7.29], 0.09, 0.14],
    ] as const) {
      const { x, y } = mapPoint(coordinates, 0);
      const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 28), lakeMaterial);
      lake.position.set(x, y, 0.515 + elevationForMapPosition(coordinates));
      lake.scale.set(radiusX, radiusY, 1);
      lake.receiveShadow = true;
      island.add(lake);
    }

    const forestGeometry = new THREE.ConeGeometry(0.085, 0.23, 5);
    forestGeometry.rotateX(Math.PI / 2);
    const forest = new THREE.InstancedMesh(
      forestGeometry,
      new THREE.MeshStandardMaterial({ color: 0x315c3f, roughness: 1 }),
      620
    );
    forest.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    const tree = new THREE.Object3D();
    const forestCenters = [
      [80.18, 8.05, 0.72, 1.05],
      [80.35, 7.35, 0.8, 1.1],
      [81.35, 7.75, 0.82, 1.15],
      [81.5, 6.62, 0.68, 0.95],
      [80.2, 6.55, 0.68, 0.95],
      [80.92, 6.92, 0.62, 0.9],
    ] as const;
    let seed = 98431;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    let treeCount = 0;
    for (let attempt = 0; attempt < 12000 && treeCount < 620; attempt++) {
      const x = minX + random() * (maxX - minX);
      const y = minY + random() * (maxY - minY);
      const elevation = terrainElevationAt(x, y);
      if (
        elevation > 0.38 ||
        !outlineRings.some((ring) => isPointInPolygon(x, y, ring)) ||
        random() > Math.min(
          0.88,
          forestCenters.reduce((density, [longitude, latitude, radiusX, radiusY]) => {
            const center = mapCoordinates(longitude, latitude, 0);
            return density + 0.67 * Math.exp(-(((x - center.x) / radiusX) ** 2 + ((y - center.y) / radiusY) ** 2));
          }, 0)
        )
      ) {
        continue;
      }
      tree.position.set(x, y, 0.51 + elevation);
      const scale = 0.65 + random() * 0.8;
      tree.scale.set(scale, scale, scale);
      tree.rotation.z = random() * Math.PI * 2;
      tree.updateMatrix();
      forest.setMatrixAt(treeCount++, tree.matrix);
    }
    forest.count = treeCount;
    forest.instanceMatrix.needsUpdate = true;
    forest.castShadow = true;
    island.add(forest);

    const landmarkGroup = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: 0xd8d0b6, roughness: 0.82 });
    const terracotta = new THREE.MeshStandardMaterial({ color: 0x9b5438, roughness: 0.86 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xc49b47, roughness: 0.7, metalness: 0.12 });
    const addMiniature = (position: readonly [number, number], group: THREE.Group) => {
      const point = mapPoint(position, 0.54 + elevationForMapPosition(position));
      group.position.set(point.x, point.y, point.z);
      landmarkGroup.add(group);
    };

    const sigiriya = new THREE.Group();
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), terracotta);
    rock.scale.set(0.9, 0.9, 1.8);
    rock.position.z = 0.15;
    sigiriya.add(rock);
    addMiniature([80.78, 7.96], sigiriya);

    const temple = new THREE.Group();
    const templeBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.13), stone);
    templeBase.position.z = 0.065;
    temple.add(templeBase);
    for (const [width, height, z] of [
      [0.3, 0.12, 0.17],
      [0.22, 0.1, 0.25],
    ] as const) {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(width, height, 4), terracotta);
      roof.rotation.x = Math.PI / 2;
      roof.rotation.z = Math.PI / 4;
      roof.position.z = z;
      temple.add(roof);
    }
    const templeFinial = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.13, 6), gold);
    templeFinial.rotation.x = Math.PI / 2;
    templeFinial.position.z = 0.36;
    temple.add(templeFinial);
    addMiniature([80.66, 7.29], temple);

    const stupa = new THREE.Group();
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.1, 16), stone);
    drum.rotation.x = Math.PI / 2;
    drum.position.z = 0.05;
    stupa.add(drum);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      stone
    );
    dome.rotation.x = Math.PI / 2;
    dome.position.z = 0.1;
    stupa.add(dome);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 8), gold);
    spire.rotation.x = Math.PI / 2;
    spire.position.z = 0.29;
    stupa.add(spire);
    addMiniature([80.42, 8.31], stupa);
    island.add(landmarkGroup);

    const frame = new THREE.Mesh(
      new THREE.TorusGeometry(4.6, 0.018, 5, 140),
      new THREE.MeshBasicMaterial({ color: 0x55cbb2, transparent: true, opacity: 0.3 })
    );
    frame.rotation.x = Math.PI / 2;
    frame.position.y = -0.29;
    scene.add(frame);

    const resizeObserver = new ResizeObserver(([entry]) => {
      if (!entry || entry.contentRect.width <= 0 || entry.contentRect.height <= 0) return;
      const { width, height } = entry.contentRect;
      resizeCamera(width, height);
      renderer.setSize(width, height, false);
    });
    resizeObserver.observe(stage);
    const handleWheel = (event: globalThis.WheelEvent) => {
      event.preventDefault();
      dragRef.current.elevation = THREE.MathUtils.clamp(
        dragRef.current.elevation + event.deltaY * 0.0007,
        0.28,
        1.1
      );
    };
    stage.addEventListener('wheel', handleWheel, { passive: false });
    const projectMarkers = () => {
      island.updateMatrixWorld(true);
      for (const location of locations) {
        const marker = markerRefs.current.get(location.id);
        if (!marker) continue;
        const markerPosition = mapPoint(location.mapPosition, 0.54 + elevationForMapPosition(location.mapPosition));
        island.localToWorld(markerPosition);
        markerPosition.project(camera);
        const visible = markerPosition.z > -1 && markerPosition.z < 1;
        const [offsetX, offsetY] = MARKER_OFFSETS[location.id] ?? [0, 0];
        marker.style.left = `calc(${((markerPosition.x + 1) / 2) * 100}% + ${-offsetX}px)`;
        marker.style.top = `calc(${((1 - markerPosition.y) / 2) * 100}% + ${offsetY}px)`;
        marker.style.visibility = visible ? 'visible' : 'hidden';
      }
    };

    let animationFrame = 0;
    const render = () => {
      animationFrame = window.requestAnimationFrame(render);
      setCameraPosition();
      renderer.render(scene, camera);
      projectMarkers();
    };
    render();

    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      stage.removeEventListener('wheel', handleWheel);
      landGeometry.dispose();
      (land.material as THREE.Material[]).forEach((material) => material.dispose());
      ocean.geometry.dispose();
      (ocean.material as THREE.Material).dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh && object !== land && object !== ocean) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
    };
  }, [locations]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || (event.target instanceof Element && event.target.closest('button'))) return;
    dragRef.current.active = true;
    dragRef.current.pointerId = event.pointerId;
    dragRef.current.x = event.clientX;
    dragRef.current.y = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== event.pointerId) return;
    const dx = event.clientX - dragRef.current.x;
    const dy = event.clientY - dragRef.current.y;
    dragRef.current.x = event.clientX;
    dragRef.current.y = event.clientY;
    dragRef.current.azimuth += dx * 0.008;
    dragRef.current.elevation = THREE.MathUtils.clamp(dragRef.current.elevation + dy * 0.004, 0.28, 1.1);
  };

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId !== event.pointerId) return;
    dragRef.current.active = false;
    dragRef.current.pointerId = -1;
  };

  return (
    <div
      ref={stageRef}
      className="relative min-h-[480px] touch-none overflow-hidden rounded-2xl bg-[#0d1d25] sm:min-h-[600px]"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onLostPointerCapture={finishDrag}
      aria-label="Interactive 3D terrain map of Sri Lanka"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {mapError && (
        <div className="absolute inset-0 grid place-items-center bg-[#0d1d25] p-8 text-center text-sm text-slate-300">
          This device could not start the 3D map. Choose a destination from the island list below.
        </div>
      )}
      {!mapError && locations.map((location) => {
        const isSelected = selectedLocationId === location.id;
        const isHovered = hoveredId === location.id;
        const [labelX, labelY] = LABEL_OFFSETS[location.id] ?? [8, 0];
        return (
          <div
            key={location.id}
            ref={(element) => {
              if (element) markerRefs.current.set(location.id, element);
              else markerRefs.current.delete(location.id);
            }}
            className="group pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
          >
            <button
              type="button"
              aria-label={`Preview ${location.name} on the 3D map`}
              aria-pressed={isSelected}
              title={location.name}
              onClick={() => onSelect(location.id)}
              onPointerEnter={() => setHoveredId(location.id)}
              onPointerLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(location.id)}
              onBlur={() => setHoveredId(null)}
              className={`pointer-events-auto relative z-10 grid h-5 w-5 place-items-center rounded-full border shadow-[0_0_16px_rgba(74,222,128,.8)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-200 ${
                isSelected || isHovered
                  ? 'border-amber-100 bg-amber-300'
                  : 'border-emerald-100 bg-emerald-300'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-slate-950" />
            </button>
            <span
              style={{ transform: `translate(${-labelX}px, calc(-50% + ${labelY}px))` }}
              className={`pointer-events-none absolute left-6 top-1/2 whitespace-nowrap rounded-md border border-white/10 bg-slate-950/75 px-1.5 py-0.5 text-[8px] font-semibold text-white shadow backdrop-blur transition sm:text-[9px] ${
                isSelected || isHovered ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
            >
              {location.name}
            </span>
          </div>
        );
      })}

      {selectedLocation && hoveredId && (
        <div data-testid="map-hover-card" className="pointer-events-none absolute right-3 top-3 z-20 flex w-[min(290px,80%)] items-center gap-3 rounded-xl border border-white/15 bg-slate-950/75 p-2.5 text-white shadow-2xl backdrop-blur-xl sm:right-5 sm:top-5">
          <img
            src={selectedLocation.image}
            alt=""
            className="h-14 w-20 shrink-0 rounded-lg object-cover sm:h-16 sm:w-24"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-emerald-200">
              <MapPin className="h-3 w-3" />
              {selectedLocation.region}
            </div>
            <div className="mt-1 line-clamp-2 text-xs font-bold leading-4 sm:text-sm">{selectedLocation.name}</div>
            <div className="mt-0.5 line-clamp-2 text-[9px] leading-4 text-slate-300">
              {selectedLocation.description}
            </div>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-white/10 bg-slate-950/65 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-wider text-emerald-100 backdrop-blur sm:bottom-5 sm:left-5">
        Drag to rotate · scroll to tilt
      </div>
    </div>
  );
}
