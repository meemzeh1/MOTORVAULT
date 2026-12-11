import { MathUtils, Vector3 } from 'three';
import type { RefObject } from 'react';
import { type CameraAngle, type Vec3 } from '../../data/vehicles';

export interface ViewSettings {
  angle: CameraAngle;
  revision: number;
  zoom: number;
}
export interface PointerInput {
  x: number;
  y: number;
  yaw: number;
  pitch: number;
  wheel: number;
  drag: { id: number; x: number; y: number } | null;
}

export type CameraState = 'IDLE' | 'CURSOR_PARALLAX' | 'MANUAL_ORBIT' | 'CAMERA_PRESET' | 'CINEMATIC' | 'TRANSITIONING';
export type FilmStatus = 'off' | 'playing' | 'paused' | 'ended';
export type FilmClock = {
  status: FilmStatus;
  seconds: number;
  progress: RefObject<HTMLProgressElement | null>;
  caption: RefObject<HTMLSpanElement | null>;
  time: RefObject<HTMLSpanElement | null>;
  finish: () => void;
};
export const FILM_DURATION = 16;
export const createPointer = (): PointerInput => ({ x: 0, y: 0, yaw: 0, pitch: 0, wheel: 0, drag: null });

type Shot = { at: number; yaw: number; radius: number; height: number; target: Vec3; fov: number; name: string };
export const filmShots: Shot[] = [
  { at: 0,   yaw: 0.18, radius: 5.3, height: 1.03, target: [0.18, .71, 2.03], fov: 29, name: 'Оптика и решётка' },
  { at: 3.2, yaw: 1.09, radius: 4.0, height: 0.79, target: [0.87, .46, 1.35], fov: 31, name: 'Колесо и тормоза' },
  { at: 6.4, yaw: 1.58, radius: 6.0, height: 1.46, target: [0.25, .71, 0.15], fov: 34, name: 'Профиль кузова' },
  { at: 10,  yaw: 2.42, radius: 5.8, height: 1.36, target: [0.10, .72, -0.78], fov: 29, name: 'Задний ракурс' },
  { at: 13,  yaw: 2.68, radius: 7.3, height: 2.11, target: [0, .74, -0.22], fov: 33, name: 'Общий план' },
  { at: 16,  yaw: 2.79, radius: 8.0, height: 2.42, target: [0, .75, 0], fov: 33, name: 'Общий план' },
];

export function filmPose(seconds: number, scale: number, compact: boolean, position: Vector3, target: Vector3) {
  const end = filmShots.findIndex((shot, index) => index > 0 && seconds <= shot.at);
  const next = end === -1 ? filmShots.length - 1 : end;
  const from = filmShots[next - 1];
  const to = filmShots[next];
  const amount = MathUtils.smootherstep(seconds, from.at, to.at);
  const yaw = MathUtils.lerp(from.yaw, to.yaw, amount);
  const radius = MathUtils.lerp(from.radius, to.radius, amount) * scale * (compact ? 1.16 : 1);
  position.set(Math.sin(yaw) * radius, MathUtils.lerp(from.height, to.height, amount) * scale, Math.cos(yaw) * radius);
  target.set(
    MathUtils.lerp(from.target[0], to.target[0], amount) * scale,
    MathUtils.lerp(from.target[1], to.target[1], amount) * scale,
    MathUtils.lerp(from.target[2], to.target[2], amount) * scale,
  );
  return { fov: MathUtils.lerp(from.fov, to.fov, amount) + (compact ? 8 : 0), name: seconds >= to.at ? to.name : from.name };
}
