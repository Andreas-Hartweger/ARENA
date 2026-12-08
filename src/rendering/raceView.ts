import type { GhostSample } from '../racing/ghost';
import * as THREE from 'three';
import { circuitMesh, trackGuides } from './circuitMesh';
import { carMesh } from './carMesh';
import { follow, viewWidth, zoom, type CameraMode } from './camera';
import { getPublicTrack } from '../tracks/registry';
import type { WorldFrame } from '../game/world';
import type { RaceConfig } from '../racing/contracts';
import { GT_01 } from '../vehicles/vehicleDefinition';
import { interpolateAngle, interpolatePosition } from '../core/math';

export function raceView(
  canvas: HTMLCanvasElement,
  config: RaceConfig,
  reducedMotion = false,
) {
  const track = getPublicTrack(
      config.contracts.track,
      config.contracts.route,
    ).geometry,
    scene = new THREE.Scene(),
    gl = canvas.getContext('webgl2', { antialias: true });
  if (!gl) throw Error('Academy benötigt WebGL 2.');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: gl,
    antialias: true,
  });
  scene.background = new THREE.Color(track.def.colors.grass);
  scene.add(circuitMesh(track), trackGuides(track));
  const cars = new Map(
    config.roster.map((p) => {
      const mesh = carMesh(GT_01, { color: p.color, startNumber: p.number });
      scene.add(mesh.group);
      return [p.id, mesh];
    }),
  );
  const ghost = ['singleTrial', 'continuousTrial'].includes(config.mode)
    ? carMesh(GT_01, { color: '#6ce4e0', startNumber: 0 }).group
    : null;
  if (ghost) {
    ghost.traverse((obj) => {
      if (obj instanceof THREE.Mesh)
        for (const m of [obj.material].flat()) {
          m.transparent = true;
          m.opacity = 0.36;
          m.depthWrite = false;
        }
    });
    ghost.visible = false;
    scene.add(ghost);
  }
  const boundary = track.barriers.map((w) => w.outerA);
  const extent = {
    width:
      Math.max(...boundary.map((p) => p.x)) -
      Math.min(...boundary.map((p) => p.x)),
    height:
      Math.max(...boundary.map((p) => p.y)) -
      Math.min(...boundary.map((p) => p.y)),
  };
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
  camera.up.set(0, 0, -1);
  let mode: CameraMode = 'Übersicht',
    center = { x: 0, y: 0 },
    freeWidth = 45,
    drag = false,
    snap = true;
  function down(e: PointerEvent) {
    if (mode === 'Frei') {
      drag = true;
      canvas.setPointerCapture(e.pointerId);
    }
  }
  function up() {
    drag = false;
  }
  function move(e: PointerEvent) {
    if (drag) {
      const per = freeWidth / Math.max(1, canvas.clientWidth);
      center = {
        x: center.x - e.movementX * per,
        y: center.y + e.movementY * per,
      };
    }
  }
  function wheel(e: WheelEvent) {
    if (mode === 'Frei') {
      e.preventDefault();
      freeWidth = zoom(freeWidth, e.deltaY);
    }
  }
  const resize = () => {
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.setSize(
      Math.max(1, canvas.clientWidth),
      Math.max(1, canvas.clientHeight),
      false,
    );
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('wheel', wheel, { passive: false });
  return {
    setCamera(next: CameraMode) {
      if (mode !== next) {
        mode = next;
        snap = true;
      }
    },
    draw(
      previous: WorldFrame,
      now: WorldFrame,
      alpha: number,
      id: string,
      dt: number,
      reference?: GhostSample | null,
    ) {
      if (ghost) {
        ghost.visible = !!reference;
        if (reference) {
          ghost.position.set(reference.x, 0, -reference.y);
          ghost.rotation.y = reference.heading;
        }
      }
      for (const [id, mesh] of cars) {
        const current = now.cars.find((c) => c.id === id);
        mesh.group.visible = !!current;
        if (!current) continue;
        const state = current.state,
          prior = state.discontinuity
            ? state
            : (previous.cars.find((c) => c.id === id)?.state ?? state);
        const p = interpolatePosition(prior.positionM, state.positionM, alpha);
        mesh.group.position.set(p.x, 0, -p.y);
        mesh.group.rotation.y = interpolateAngle(
          prior.headingRad,
          state.headingRad,
          alpha,
        );
        mesh.update(state.steeringAngleRad, current.input.brake > 0);
      }
      const target = now.cars.find((c) => c.id === id) ?? now.cars[0];
      if (mode === 'Follow' && target && reducedMotion)
        center = target.state.positionM;
      else if (mode === 'Follow' && target)
        center = follow(
          center,
          target.state.positionM,
          target.state.velocityMps,
          dt,
          snap,
        );
      if (mode === 'Übersicht') center = { x: 0, y: 0 };
      snap = false;
      const aspect =
          Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight),
        width = viewWidth(mode, aspect, freeWidth, extent);
      camera.left = -width / 2;
      camera.right = width / 2;
      camera.top = width / (2 * aspect);
      camera.bottom = -camera.top;
      camera.position.set(center.x, 100, -center.y);
      camera.lookAt(center.x, 0, -center.y);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    },
    dispose() {
      observer.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('wheel', wheel);
      const materials = new Set<THREE.Material>(),
        geometries = new Set<THREE.BufferGeometry>();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          geometries.add(obj.geometry);
          for (const m of [obj.material].flat()) materials.add(m);
        }
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => {
        if (m instanceof THREE.MeshBasicMaterial) m.map?.dispose();
        m.dispose();
      });
      renderer.dispose();
    },
  };
}
