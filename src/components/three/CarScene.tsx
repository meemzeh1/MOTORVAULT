import { Component, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, useGLTF, useProgress } from '@react-three/drei';
import { ACESFilmicToneMapping, Box3, Color, Group, MathUtils, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { Plus } from 'lucide-react';
import type { Vehicle } from '../../data/vehicles';
import { useMedia, useReducedMotion } from '../../hooks/useMedia';
import { CameraController } from './CameraController';
import { createPointer, type FilmClock, type FilmStatus, type ViewSettings } from './camera';
import { graphics, type Quality } from './graphics';
import { Studio } from './Studios';
import { PerfProbe, profiling } from './PerfProbe';

export type { ViewSettings } from './camera';
const defaultView: ViewSettings = { angle: 'three-quarter', revision: 0, zoom: 0 };

interface Props {
  vehicle: Vehicle;
  inspection?: boolean;
  view?: ViewSettings;
  film?: RefObject<FilmClock>;
  status?: FilmStatus;
  quality?: Quality;
  paint?: string;
  hotspot?: number | null;
  onCloseHotspot?: () => void;
  onUnavailable?: () => void;
}

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode; assetId: string }, { failed: boolean; assetId: string }> {
  state = { failed: false, assetId: this.props.assetId };
  static getDerivedStateFromError() { return { failed: true }; }
  static getDerivedStateFromProps(props: { assetId: string }, state: { assetId: string }) {
    return props.assetId === state.assetId ? null : { failed: false, assetId: props.assetId };
  }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function Still({ vehicle, reason, onUnavailable }: { vehicle: Vehicle; reason: string; onUnavailable?: () => void }) {
  useEffect(() => { onUnavailable?.(); }, [onUnavailable]);
  return <div className="scene-static">
    <img src={vehicle.asset.preview} alt={`${vehicle.brand} ${vehicle.model}`} />
    <span role="status">{reason}</span>
  </div>;
}

function Loading({ vehicle }: { vehicle: Vehicle }) {
  const { active, loaded, total, progress } = useProgress();
  const measured = active && total > 1 && loaded < total;
  return <div className="scene-loading" role="status">
    <img src={vehicle.asset.preview} alt="" />
    <span>Загрузка 3D-модели{measured ? ` · ${Math.round(progress)}%` : '…'}</span>
    {measured && <progress max={100} value={progress} />}
  </div>;
}

function CarModel({ vehicle, paint }: { vehicle: Vehicle; paint?: string }) {
  const { scene } = useGLTF(vehicle.asset.path, false, true);
  const invalidate = useThree(state => state.invalidate);
  const { root, materials, original } = useMemo(() => {
    const model = scene.clone(true);
    for (const name of vehicle.asset.omitNodes ?? []) model.getObjectByName(name)?.removeFromParent();
    const rotated = new Group();
    rotated.rotation.y = vehicle.asset.yaw;
    rotated.add(model);
    rotated.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(rotated, true);
    const center = bounds.getCenter(new Vector3());
    const length = bounds.getSize(new Vector3()).z;
    if (length <= 0 || !Number.isFinite(length)) throw new Error('Empty model bounds');
    const scale = vehicle.asset.length / length;
    const root = new Group();
    root.add(rotated);
    root.scale.setScalar(scale);
    rotated.position.set(-center.x, -bounds.min.y + 0.003 / scale, -center.z);

    const copies = new Map<MeshStandardMaterial, MeshStandardMaterial>();
    model.traverse(object => {
      if (!(object instanceof Mesh)) return;
      const adapt = (material: MeshStandardMaterial) => {
        if (!vehicle.asset.paintMaterials.includes(material.name)) return material;
        if (!copies.has(material)) copies.set(material, material.clone());
        return copies.get(material)!;
      };
      object.material = Array.isArray(object.material) ? object.material.map(adapt) : adapt(object.material);
    });
    const materials = [...copies.values()];
    return { root, materials, original: materials.map(material => material.color.clone()) };
  }, [scene, vehicle.asset]);
  const target = useMemo(() => paint ? new Color(paint) : null, [paint]);
  const reduced = useReducedMotion();
  useEffect(() => { invalidate(); }, [invalidate, target]);
  useEffect(() => () => materials.forEach(material => material.dispose()), [materials]);
  useFrame((_, delta) => {
    const blend = reduced ? 1 : 1 - Math.exp(-9 * Math.min(delta, .05));
    for (const [index, material] of materials.entries()) {
      const goal = target ?? original[index];
      const { color } = material;
      if (Math.abs(goal.r - color.r) + Math.abs(goal.g - color.g) + Math.abs(goal.b - color.b) < .001) continue;
      color.lerp(goal, blend);
      invalidate();
    }
  });
  return <primitive object={root} dispose={null} />;
}

function AutoQuality({ decline }: { decline: () => void }) {
  const sample = useRef({ frames: 0, seconds: 0, queued: false });
  useFrame((_, delta) => {
    const window = sample.current;
    if (window.queued) return;
    if (delta > .1) {
      window.frames = 0;
      window.seconds = 0;
      return;
    }
    window.frames++;
    window.seconds += delta;
    if (window.seconds < 2) return;
    if (window.frames / window.seconds < 48) {
      window.queued = true;
      queueMicrotask(decline);
    }
    window.frames = 0;
    window.seconds = 0;
  });
  return null;
}

let webGLAvailable: boolean | undefined;
function hasWebGL() {
  if (webGLAvailable === undefined) {
    try {
      const context = document.createElement('canvas').getContext('webgl2');
      webGLAvailable = Boolean(context);
      context?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      webGLAvailable = false;
    }
  }
  return webGLAvailable;
}

export default function CarScene({
  vehicle, inspection = false, view = defaultView, film, status = 'off', quality = 'auto', paint, hotspot, onCloseHotspot, onUnavailable,
}: Props) {
  const surface = useRef<HTMLDivElement>(null);
  const input = useRef(createPointer());
  const wake = useRef<(() => void) | null>(null);
  const compact = useMedia('(max-width: 760px)');
  const reduced = useReducedMotion();
  const [dragging, setDragging] = useState(false);
  const [degraded, setDegraded] = useState(false);
  const [inView, setInView] = useState(true);
  const [graphicsLost, setGraphicsLost] = useState(() => !hasWebGL());
  const preset = quality === 'auto' ? degraded ? 'low' : 'medium' : quality;
  const settings = graphics[preset];
  const marker = inspection && !dragging && status === 'off' && hotspot != null ? vehicle.hotspots[hotspot] : undefined;
  const capture = import.meta.env.DEV ? new URLSearchParams(location.search).get('stage') : null;

  useEffect(() => {
    input.current.yaw = 0;
    input.current.pitch = 0;
    input.current.wheel = 0;
    wake.current?.();
  }, [vehicle.id, view.revision, view.angle]);

  useEffect(() => {
    if (status !== 'off' && input.current.drag) {
      input.current.drag = null;
      setDragging(false);
    }
    wake.current?.();
  }, [status]);

  useEffect(() => {
    const element = surface.current;
    if (!element) return;
    const lost = () => setGraphicsLost(true);
    element.addEventListener('webglcontextlost', lost, true);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(element);
    return () => {
      observer.disconnect();
      element.removeEventListener('webglcontextlost', lost, true);
    };
  }, []);

  useEffect(() => {
    const element = surface.current;
    if (!element || !inspection || status !== 'off') return;
    const zoom = (event: WheelEvent) => {
      if (event.ctrlKey || (event.target as HTMLElement).closest('button')) return;
      event.preventDefault();
      input.current.wheel = MathUtils.clamp(input.current.wheel + Math.sign(event.deltaY) * .32, -2.0, 3.8);
      wake.current?.();
    };
    element.addEventListener('wheel', zoom, { passive: false });
    return () => element.removeEventListener('wheel', zoom);
  }, [inspection, status]);

  function track(event: PointerEvent<HTMLDivElement>) {
    if (status !== 'off' || (event.target as HTMLElement).closest('button')) return;
    const state = input.current;
    const drag = state.drag;
    if (drag && drag.id === event.pointerId) {
      state.yaw -= (event.clientX - drag.x) * .009;
      state.pitch = MathUtils.clamp(state.pitch + (event.clientY - drag.y) * .0027, -.21, .46);
      drag.x = event.clientX;
      drag.y = event.clientY;
      wake.current?.();
      return;
    }
    if (inspection || compact || reduced || event.pointerType === 'touch') return;
    const rect = event.currentTarget.getBoundingClientRect();
    state.x = MathUtils.clamp(((event.clientX - rect.x) / rect.width) * 2 - 1, -1, 1);
    state.y = MathUtils.clamp(((event.clientY - rect.y) / rect.height) * 2 - 1, -1, 1);
    wake.current?.();
  }

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (!vehicle.asset.enabled || graphicsLost || status !== 'off' || event.button !== 0 ||
      (event.target as HTMLElement).closest('button')) return;
    input.current.drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    input.current.x = 0;
    input.current.y = 0;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    onCloseHotspot?.();
    wake.current?.();
  }

  function end() {
    input.current.drag = null;
    setDragging(false);
    wake.current?.();
  }

  return <div ref={surface}
    className={`car-scene ${inspection ? 'inspection' : 'showroom-scene'} ${dragging ? 'is-dragging' : ''} ${status !== 'off' ? 'is-playing' : ''}`}
    style={{ '--stage-fallback': inspection ? '#4e5153' : vehicle.theme.wall } as CSSProperties}
    onPointerDown={begin} onPointerMove={track} onLostPointerCapture={end} onPointerUp={end} onPointerCancel={end}
    onPointerLeave={() => {
      input.current.x = 0;
      input.current.y = 0;
      wake.current?.();
    }}>
    <div className="stage-scrim" aria-hidden="true" />
    {capture && /^[a-z0-9-]+$/.test(capture) ? <img className="stage-capture" alt="" src={`${import.meta.env.BASE_URL}capture/${capture}.webp`} /> :
      !vehicle.asset.enabled ? <Still vehicle={vehicle} onUnavailable={onUnavailable} reason="3D-модель готовится" /> : graphicsLost ?
      <Still vehicle={vehicle} onUnavailable={onUnavailable} reason="Графический контекст отключён" /> :
      <SceneBoundary assetId={vehicle.id} fallback={<Still vehicle={vehicle} onUnavailable={onUnavailable} reason="Доступно студийное фото" />}>
        <Suspense fallback={<Loading vehicle={vehicle} />}>
          <Canvas
            fallback={<Still vehicle={vehicle} reason="WebGL недоступен" />}
            camera={{ position: [6, 2.2, 4], fov: 29, near: .08, far: 53 }}
            dpr={preset === 'high' ? settings.dpr : Math.min(settings.dpr, window.devicePixelRatio || 1)}
            frameloop={inView ? 'demand' : 'never'}
            gl={{ alpha: false, antialias: preset !== 'low', powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping,
              toneMappingExposure: inspection ? .96 : .94 }}
          >
            {profiling && <PerfProbe surface={surface} />}
            {quality === 'auto' && !degraded && <AutoQuality decline={() => setDegraded(true)} />}
            <CameraController input={input} surface={surface} wake={wake} inspection={inspection} view={view} film={film}
              status={status} compact={compact} reduced={reduced} length={vehicle.asset.length} />
            <Studio key={vehicle.id} vehicle={vehicle} inspection={inspection} lightResolution={settings.environment}
              contact={settings.contact} low={preset === 'low'} />
            <CarModel vehicle={vehicle} paint={paint} />
            {marker && <Html position={marker.position} center zIndexRange={[8, 1]}>
              <button className="hotspot" type="button" aria-label={`Закрыть отметку: ${marker.label}`} onClick={onCloseHotspot}><Plus size={14} /></button>
            </Html>}
          </Canvas>
        </Suspense>
      </SceneBoundary>}
    {profiling && <button type="button" className="perf-trigger" onClick={() => surface.current?.dispatchEvent(new Event('mv-sample'))}>Sample 4 s</button>}
  </div>;
}
