import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { angles } from '../../data/vehicles';
import { filmPose, FILM_DURATION, type CameraState, type FilmClock, type FilmStatus, type PointerInput, type ViewSettings } from './camera';

type Props = {
  input: RefObject<PointerInput>;
  surface: RefObject<HTMLDivElement | null>;
  wake: RefObject<(() => void) | null>;
  view: ViewSettings;
  film?: RefObject<FilmClock>;
  status?: FilmStatus;
  compact: boolean;
  reduced: boolean;
  inspection: boolean;
  length: number;
};

export function CameraController({ input, surface, wake, view, film, status = 'off', compact, reduced, inspection, length }: Props) {
  const { camera, size, invalidate } = useThree();
  const lens = camera as PerspectiveCamera;
  const vectors = useMemo(() => ({
    target: new Vector3(0, .72, 0),
    goalPosition: new Vector3(),
    goalTarget: new Vector3(),
  }), []);
  const previous = useRef({ mode: 'IDLE' as CameraState, cameraRevision: 0, px: 0, py: 0, initialized: false });

  useEffect(() => {
    wake.current = invalidate;
    return () => { wake.current = null; };
  }, [invalidate, wake]);

  useEffect(() => { invalidate(); }, [invalidate, size, compact, reduced, inspection, status, view, length]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 28);
    const pointer = input.current;
    const clock = film?.current;
    const movie = !!clock && status !== 'off';
    const state = previous.current;
    const { target, goalPosition, goalTarget } = vectors;
    const scale = length / 4.99;
    let goalFov: number;
    let mode: CameraState;

    if (movie) {
      mode = 'CINEMATIC';
      if (clock.status === 'playing') {
        clock.seconds = Math.min(FILM_DURATION, clock.seconds + Math.min(rawDelta, .07));
        if (clock.seconds === FILM_DURATION) {
          clock.status = 'ended';
          queueMicrotask(clock.finish);
        }
      }
      const shot = filmPose(clock.seconds, scale, compact, goalPosition, goalTarget);
      goalFov = shot.fov;
      if (clock.progress.current) clock.progress.current.value = clock.seconds;
      if (clock.caption.current && clock.caption.current.textContent !== shot.name) clock.caption.current.textContent = shot.name;
      if (clock.time.current) {
        const time = `0:${String(Math.floor(clock.seconds)).padStart(2, '0')} / 0:16`;
        if (clock.time.current.textContent !== time) clock.time.current.textContent = time;
      }
    } else {
      const cursor = !reduced && !compact && !pointer.drag && !inspection;
      const toX = cursor ? pointer.x : 0;
      const toY = cursor ? pointer.y : 0;
      state.px = MathUtils.damp(state.px, toX, 5, delta);
      state.py = MathUtils.damp(state.py, toY, 5, delta);
      const preset = angles.find(item => item.id === view.angle)?.yaw ?? 0.97;
      const yaw = preset + pointer.yaw + state.px * .10;
      const pitch = MathUtils.clamp((inspection ? .19 : .16) + pointer.pitch - state.py * .027, .08, .68);
      const radius = MathUtils.clamp((compact ? 7.5 : inspection ? 6.95 : 7.2) + view.zoom + pointer.wheel, compact ? 6.2 : 5.15, 13) * scale;
      goalFov = compact ? 40 : inspection ? 29 : 28;
      goalPosition.set(Math.sin(yaw) * radius * Math.cos(pitch), Math.sin(pitch) * radius + .67, Math.cos(yaw) * radius * Math.cos(pitch));
      goalTarget.set(-state.px * .13, .72 + state.py * .055, 0);
      if (pointer.drag) mode = 'MANUAL_ORBIT';
      else if (state.cameraRevision !== view.revision || state.mode === 'CAMERA_PRESET') mode = 'CAMERA_PRESET';
      else if (cursor && Math.abs(state.px) + Math.abs(state.py) > .005) mode = 'CURSOR_PARALLAX';
      else mode = 'IDLE';
      if (surface.current) {
        surface.current.style.setProperty('--shift-x', `${state.px * 16}px`);
        surface.current.style.setProperty('--shift-y', `${state.py * 9}px`);
      }
    }
    const eased = reduced && !movie ? 1 : 1 - Math.exp(-(movie ? 6.2 : 9) * delta);
    const rate = state.initialized ? eased : 1;
    camera.position.lerp(goalPosition, rate);
    target.lerp(goalTarget, rate);
    const nextFov = MathUtils.lerp(lens.fov, goalFov, rate);
    if (Math.abs(lens.fov - nextFov) > .001) {
      lens.fov = nextFov;
      lens.updateProjectionMatrix();
    }
    camera.lookAt(target);
    state.initialized = true;
    const moving = camera.position.distanceToSquared(goalPosition) > .000014 ||
      target.distanceToSquared(goalTarget) > .000007 || Math.abs(lens.fov - goalFov) > .05;
    if (!movie && moving && (state.mode === 'CINEMATIC' || state.mode === 'TRANSITIONING')) mode = 'TRANSITIONING';
    state.cameraRevision = view.revision;
    state.mode = moving ? mode : movie ? 'CINEMATIC' : pointer.drag ? 'MANUAL_ORBIT' : 'IDLE';
    if (surface.current?.dataset.cameraState !== state.mode && surface.current) surface.current.dataset.cameraState = state.mode;
    if (moving || (movie && clock.status === 'playing')) invalidate();
  });

  return null;
}
