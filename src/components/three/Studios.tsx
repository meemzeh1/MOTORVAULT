import { useEffect, useMemo } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { CanvasTexture, DoubleSide, RepeatWrapping, Vector2 } from 'three';
import type { Vehicle } from '../../data/vehicles';

const floorTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d')!;
  const value = new Uint8ClampedArray(256 * 256 * 4);
  let seed = 391;
  for (let i = 0; i < value.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const height = 174 + (seed >>> 27);
    value.set([height, height, height, 255], i);
  }
  context.putImageData(new ImageData(value, 256, 256), 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(28, 28);
  return texture;
};

const contactTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 192;
  const context = canvas.getContext('2d')!;
  const spot = (x: number, y: number, width: number, height: number, strength: number) => {
    context.save();
    context.translate(x, y);
    context.scale(width, height);
    const ramp = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    ramp.addColorStop(0, `rgba(15,17,18,${strength})`);
    ramp.addColorStop(.46, `rgba(15,17,18,${strength * .72})`);
    ramp.addColorStop(1, 'rgba(15,17,18,0)');
    context.fillStyle = ramp;
    context.fillRect(-1, -1, 2, 2);
    context.restore();
  };
  spot(96, 95, 88, 85, .90);
  for (const x of [51, 141]) for (const y of [59, 130]) spot(x, y, 37, 27, .73);
  return new CanvasTexture(canvas);
};

const wallTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d')!;
  const light = context.createRadialGradient(188, 19, 10, 178, 38, 255);
  light.addColorStop(0, '#f8f8f8');
  light.addColorStop(0.55, '#dadada');
  light.addColorStop(1, '#989898');
  context.fillStyle = light;
  context.fillRect(0, 0, canvas.width, canvas.height);
  return new CanvasTexture(canvas);
};

export function Studio({ vehicle, inspection, lightResolution, contact, low }: {
  vehicle: Vehicle; inspection: boolean; lightResolution: number; contact: number; low: boolean;
}) {
  const floor = useMemo(floorTexture, []);
  const shadow = useMemo(contactTexture, []);
  const ambient = useMemo(wallTexture, []);
  const cove = useMemo(() => {
    const points = Array.from({ length: 10 }, (_, index) => {
      const angle = index * Math.PI / 18;
      return new Vector2(10.3 + Math.sin(angle) * 3.45, (1 - Math.cos(angle)) * 3.45 - .005);
    });
    points.push(new Vector2(13.75, 6.8));
    return points;
  }, []);
  useEffect(() => () => { floor.dispose(); shadow.dispose(); ambient.dispose(); }, [floor, shadow, ambient]);
  const walls = vehicle.theme.architecture;
  return <>
    <color attach="background" args={[inspection ? '#56595d' : '#c7c7c3']} />
    <fog attach="fog" args={[inspection ? '#56595d' : '#b1b2ae', 19, 39]} />
    <hemisphereLight args={['#f5f7fb', '#626366', inspection ? 1.05 : 1.22]} />
    <directionalLight position={[4.5, 6, 3.5]} intensity={inspection ? 1.35 : 1.7} color="#f5f4ee" />
    <directionalLight position={[-3, 5, -2]} intensity={inspection ? 1.65 : .7} color={vehicle.theme.light} />
    <Environment resolution={lightResolution} frames={1} environmentIntensity={inspection ? 1.1 : 1.0}>
      <Lightformer position={[0, 5, .15]} rotation={[Math.PI / 2, 0, 0]} scale={[9, 3.5, 1]} intensity={3.5} color="#f7f8fb" />
      <Lightformer position={[5, 2.15, 1]} rotation={[0, Math.PI / 2, 0]} scale={[7, 2.0, 1]} intensity={2.2} color="#eef4ff" />
      <Lightformer position={[-4, 2.2, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[8, 1.45, 1]} intensity={2.6} color="#f8f2eb" />
      <Lightformer position={[0, 1.45, 6]} rotation={[0, Math.PI, 0]} scale={[6, 1.9, 1]} intensity={1.4} color="#ffffff" />
    </Environment>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.006, 0]}>
      {inspection ? <circleGeometry args={[10.34, 96]} /> : <planeGeometry args={[80, 80]} />}
      <meshStandardMaterial color={inspection ? '#54595e' : vehicle.theme.floor} roughness={.83} metalness={.035}
        roughnessMap={low ? null : floor} bumpMap={low ? null : floor} bumpScale={.009} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.004, 0]}>
      <planeGeometry args={[3.65, vehicle.asset.length * 1.33]} />
      <meshBasicMaterial map={shadow} transparent opacity={contact} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
    </mesh>
    {inspection ? <mesh>
      <latheGeometry args={[cove, low ? 48 : 96]} />
      <meshStandardMaterial side={DoubleSide} color="#54595e" roughness={.83} metalness={.035} />
    </mesh> : <>
      <mesh position={[0, 3.4, -6.5]}>
        <boxGeometry args={[29, 6.85, .28]} />
        <meshStandardMaterial color={vehicle.theme.wall} map={ambient} roughness={.89} bumpMap={low ? null : floor} bumpScale={.009} />
      </mesh>
      <mesh position={[-8.0, 3.4, 0]}>
        <boxGeometry args={[.26, 6.85, 23]} />
        <meshStandardMaterial color="#8f9295" map={ambient} roughness={.94} />
      </mesh>
      <mesh position={[-2.8, 4.55, -4.4]}>
        <boxGeometry args={[10.8, .45, 5.1]} />
        <meshStandardMaterial color="#737679" roughness={.75} />
      </mesh>
      <mesh position={[2.3, 4.39, -2.05]}>
        <boxGeometry args={[8.5, .065, .06]} />
        <meshBasicMaterial color="#f8f8f1" />
      </mesh>
      {(walls === 'fins' ? [-6.4, -1.7, 3.2] : walls === 'strips' ? [-5.7, .8, 5.2] : [-4.1, 4.1]).map((x, i) =>
        <mesh key={x} position={[x, 1.95, -5.9 + (i % 2) * .32]}>
          <boxGeometry args={[walls === 'portal' ? 1.25 : .38, 4.0, .85]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#999c9b' : '#75797b'} roughness={.82} />
        </mesh>
      )}
      <mesh position={[-4.5, .75, -2.85]}>
        <boxGeometry args={[.48, 1.54, 2.05]} />
        <meshStandardMaterial color="#a3a6a7" roughness={.95} />
      </mesh>
    </>}
  </>;
}
