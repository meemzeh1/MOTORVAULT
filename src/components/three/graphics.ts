import { useState } from 'react';

export type Quality = 'auto' | 'low' | 'medium' | 'high';
export const graphicsLabels: Record<Quality, string> = { auto: 'Авто', low: 'Низкое', medium: 'Среднее', high: 'Высокое' };
export const graphics = {
  low: { dpr: .8, environment: 64, contact: .72 },
  medium: { dpr: 1, environment: 96, contact: .83 },
  high: { dpr: 1.5, environment: 160, contact: .87 },
};

export function useGraphics() {
  const [quality, setQuality] = useState<Quality>(() => {
    try {
      const stored = localStorage.getItem('motorvault.graphics');
      if (stored === 'low' || stored === 'medium' || stored === 'high') return stored;
    } catch { /* The preset still works for the open page. */ }
    return 'auto';
  });
  const choose = (next: Quality) => {
    setQuality(next);
    try { localStorage.setItem('motorvault.graphics', next); } catch { /* Optional storage. */ }
  };
  return [quality, choose] as const;
}
