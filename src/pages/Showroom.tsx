import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import gsap from 'gsap';
import { vehicles } from '../data/vehicles';
import { Scene, themeStyle } from '../components/ui';
import { useGraphics } from '../components/three/graphics';
import { useReducedMotion } from '../hooks/useMedia';

export function Showroom() {
  const [index, setIndex] = useState(0);
  const selected = useRef(0);
  const pending = useRef(0);
  const transition = useRef<gsap.core.Timeline | null>(null);
  const sceneLayer = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const vehicle = vehicles[index];
  const reduced = useReducedMotion();
  const [quality] = useGraphics();
  useEffect(() => () => { transition.current?.kill(); }, []);

  function switchTo(next: number) {
    pending.current = (next + vehicles.length) % vehicles.length;
    if (transition.current || pending.current === selected.current) return;
    if (reduced) {
      selected.current = pending.current;
      setIndex(selected.current);
      return;
    }
    const parts = [words.current, sceneLayer.current];
    transition.current = gsap.timeline({
      onComplete: () => {
        transition.current = null;
        if (pending.current !== selected.current) switchTo(pending.current);
      },
    })
      .to(parts, { opacity: 0, duration: .22, ease: 'power2.in' })
      .call(() => { selected.current = pending.current; setIndex(selected.current); })
      .to(parts, { opacity: 1, duration: .43, ease: 'power2.out', clearProps: 'opacity' });
  }

  return <main className="showroom frame" style={themeStyle(vehicle)} id="main">
    <div className="showroom-intro" ref={words} aria-live="polite">
      <div className="showroom-title">
        <p className="showroom-brand">{vehicle.brand} <span>{vehicle.generation}</span></p>
        <h1 className={vehicle.model.length > 12 ? 'long-model' : undefined}>{vehicle.model}</h1>
      </div>
      <div className="showroom-summary">
        <p>{vehicle.summary}</p>
        <div className="showroom-actions">
          <Link className="button button--primary" to={`/vehicle/${vehicle.id}#inspection`}>Осмотреть в 3D <ArrowDownRight size={17} aria-hidden="true" /></Link>
          <Link className="text-link" to={`/vehicle/${vehicle.id}`}>Об автомобиле <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>
      </div>
    </div>
    <section className="hero" aria-label="Интерактивная экспозиция">
      <div className="hero-canvas" ref={sceneLayer}><Scene vehicle={vehicle} quality={quality} /></div>
      <div className="exhibition-caption"><span>{vehicle.room}</span><span>{vehicle.index} <span className="caption-slash">/</span> 03</span></div>
      <span className="exhibition-hint">Перетащите, чтобы повернуть</span>
      <div className="exhibition-pager">
        <button type="button" aria-label="Предыдущий автомобиль" onClick={() => switchTo(pending.current - 1)}><ArrowLeft size={17} /></button>
        <button type="button" aria-label="Следующий автомобиль" onClick={() => switchTo(pending.current + 1)}><ArrowRight size={17} /></button>
      </div>
    </section>
    <section className="collection-bar" aria-label="Коллекция автомобилей">
      <Link to="/catalogue" className="collection-label">Коллекция <ArrowUpRight size={14} aria-hidden="true" /></Link>
      <div className="collection-items">
        {vehicles.map((item, position) => <button key={item.id} type="button" className="collection-item"
          aria-pressed={position === index} style={themeStyle(item)} onClick={() => switchTo(position)}>
          <span className="rail-index">{item.index}</span>
          <span><span className="rail-brand">{item.brand}</span><strong>{item.model}</strong></span>
        </button>)}
      </div>
    </section>
  </main>;
}
