import { useEffect, type RefObject } from 'react';
import { addAfterEffect, addEffect, useThree } from '@react-three/fiber';

export const profiling = import.meta.env.DEV && new URLSearchParams(location.search).has('perf');

export function PerfProbe({ surface }: { surface: RefObject<HTMLDivElement | null> }) {
  const { gl, scene, frameloop } = useThree();
  useEffect(() => {
    const element = surface.current;
    if (!element) return;
    const context = gl.getContext();
    const debug = context.getExtension('WEBGL_debug_renderer_info');
    const renderer = context.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER);
    const marks: number[] = [];
    const submit: number[] = [];
    let snapshot = { calls: 0, triangles: 0 };
    let startFrame = 0;
    let startedAt = 0;
    let timer: ReturnType<typeof setTimeout>;
    let capturing = false;
    const clearBeforeFrame = addEffect(() => {
      if (!capturing) return;
      startFrame = performance.now();
      gl.info.reset();
    });
    const sampleFrame = addAfterEffect(() => {
      if (!capturing || gl.info.render.calls === 0) return;
      const now = performance.now();
      marks.push(now);
      submit.push(now - startFrame);
      snapshot = { calls: gl.info.render.calls, triangles: gl.info.render.triangles };
    });
    const summary = () => {
      capturing = false;
      const intervals = marks.slice(1).map((mark, index) => mark - marks[index]);
      const percentile = (values: number[], ratio: number) => {
        if (!values.length) return null;
        const sorted = [...values].sort((a, b) => a - b);
        return Number(sorted[Math.ceil(sorted.length * ratio) - 1].toFixed(2));
      };
      let meshes = 0;
      const materials = new Set<object>();
      scene.traverse(node => {
        if (!('isMesh' in node) || !('material' in node)) return;
        meshes++;
        (Array.isArray(node.material) ? node.material : [node.material]).forEach(material => {
          if (typeof material === 'object' && material) materials.add(material);
        });
      });
      const elapsed = (performance.now() - startedAt) / 1000;
      const stats = {
        renderer, frameloop, pixels: [gl.domElement.width, gl.domElement.height],
        contexts: [...document.querySelectorAll('canvas')].filter(canvas => canvas.isConnected && canvas.offsetWidth > 0).length,
        seconds: Number(elapsed.toFixed(2)), frames: marks.length,
        fps: Number((marks.length / elapsed).toFixed(1)), p50Ms: percentile(intervals, 0.5),
        p95Ms: percentile(intervals, 0.95), maxMs: percentile(intervals, 1),
        cpuSubmitP95Ms: percentile(submit, 0.95), meshes, materials: materials.size,
        ...snapshot, textures: gl.info.memory.textures,
      };
      element.dataset.perfResult = JSON.stringify(stats);
      element.dataset.perfState = 'done';
      gl.info.autoReset = true;
    };
    const start = () => {
      clearTimeout(timer);
      marks.length = 0;
      submit.length = 0;
      snapshot = { calls: 0, triangles: 0 };
      element.dataset.perfState = 'running';
      startedAt = performance.now();
      gl.info.autoReset = false;
      capturing = true;
      timer = setTimeout(summary, 4000);
    };
    element.addEventListener('mv-sample', start);
    element.dataset.perfState = 'ready';
    return () => {
      clearTimeout(timer);
      capturing = false;
      clearBeforeFrame();
      sampleFrame();
      element.removeEventListener('mv-sample', start);
      gl.info.autoReset = true;
    };
  }, [surface, gl, scene, frameloop]);
  return null;
}
