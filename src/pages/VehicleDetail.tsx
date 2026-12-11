import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, ChevronDown, Minus, Pause, Play, Plus, RotateCcw, X } from 'lucide-react';
import { angles, formatPrice, paints, type Vehicle } from '../data/vehicles';
import { FavoriteButton, Scene, themeStyle, VehicleSpecifications } from '../components/ui';
import { FILM_DURATION, type FilmClock, type FilmStatus, type ViewSettings } from '../components/three/camera';
import { graphicsLabels, useGraphics, type Quality } from '../components/three/graphics';

export function VehicleDetail({ vehicle }: { vehicle: Vehicle }) {
  const [paint, setPaint] = useState<string>();
  const [hotspot, setHotspot] = useState<number | null>(null);
  const [status, setStatus] = useState<FilmStatus>('off');
  const [quality, setQuality] = useGraphics();
  const [view, setView] = useState<ViewSettings>({ angle: 'three-quarter', revision: 0, zoom: 0 });
  const progress = useRef<HTMLProgressElement>(null);
  const caption = useRef<HTMLSpanElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const clock = useRef<FilmClock>({ status: 'off', seconds: 0, progress, caption, time, finish: () => setStatus('ended') });
  const selected = hotspot === null ? null : vehicle.hotspots[hotspot];
  const [unavailable, setUnavailable] = useState(false);
  const onUnavailable = useCallback(() => setUnavailable(true), []);
  const interactive = vehicle.asset.enabled && !unavailable;
  const movie = interactive && status !== 'off';

  function setFilm(next: FilmStatus, rewind = false) {
    if (rewind) clock.current.seconds = 0;
    clock.current.status = next;
    setStatus(next);
    if (next !== 'off') setHotspot(null);
  }

  function focusHotspot(index: number) {
    setHotspot(index === hotspot ? null : index);
    setView(current => ({ ...current, angle: vehicle.hotspots[index].angle, revision: current.revision + 1 }));
  }

  return <main id="main" className="frame detail" style={themeStyle(vehicle)}>
    <div className="detail-eyebrow"><Link className="back-link" to="/catalogue"><ArrowLeft size={16} /> Каталог</Link><span>{vehicle.brand} / {vehicle.generation}</span></div>
    <div className="detail-header">
      <h1>{vehicle.model}</h1>
      <div className="detail-purchase">
        <span className="detail-price">{formatPrice(vehicle.price)}</span>
        <Link className="button button--primary" to={`/contact?vehicle=${vehicle.id}`}>Оставить заявку <ArrowUpRight size={16} aria-hidden="true" /></Link>
        <FavoriteButton vehicle={vehicle} />
      </div>
    </div>
    <section className="inspection-panel" id="inspection" aria-labelledby="inspection-title">
      <div className="inspection-header">
        <h2 id="inspection-title">Осмотр автомобиля</h2>
        {interactive && !movie && <button className="film-entry text-link" type="button" onClick={() => setFilm('playing', true)}>
          <Play size={15} /> Смотреть фильм <span>0:16</span>
        </button>}
      </div>
      <div className="inspection-stage">
        <Scene vehicle={vehicle} inspection view={view} paint={paint} hotspot={hotspot} status={status} film={clock}
          quality={quality} onUnavailable={onUnavailable} onCloseHotspot={() => setHotspot(null)} />
        {selected && !movie && <div className="hotspot-info" role="status"><strong>{selected.label}</strong><p>{selected.detail}</p></div>}
        {movie && <div className="film-player" aria-label="Управление фильмом">
          <div className="film-caption"><span ref={caption}>Оптика и решётка</span><span ref={time}>0:00 / 0:16</span></div>
          <progress ref={progress} max={FILM_DURATION} aria-label="Ход фильма" defaultValue={0} />
          <div className="film-actions">
            {status === 'playing' ?
              <button type="button" onClick={() => setFilm('paused')}><Pause size={15} /> Пауза</button> :
              <button type="button" onClick={() => setFilm('playing', status === 'ended')}><Play size={15} /> Воспроизвести</button>}
            <button type="button" onClick={() => setFilm('playing', true)}><RotateCcw size={15} /> Сначала</button>
            <button type="button" className="film-exit" onClick={() => setFilm('off')}><X size={16} /> Выйти</button>
          </div>
        </div>}
      </div>
      {interactive && !movie && <div className="inspection-controls">
        <div className="angle-controls" aria-label="Ракурс">
          {angles.map(angle => <button type="button" key={angle.id} aria-pressed={view.angle === angle.id}
            onClick={() => {
              setHotspot(null);
              setView(current => ({ ...current, angle: angle.id, revision: current.revision + 1 }));
            }}>{angle.label}</button>)}
        </div>
        <div className="view-options">
          <div className="zoom-controls">
            <button type="button" aria-label="Отдалить" onClick={() => setView(current => ({ ...current, zoom: Math.min(3.6, current.zoom + .65) }))}><Minus size={16} /></button>
            <button type="button" aria-label="Приблизить" onClick={() => setView(current => ({ ...current, zoom: Math.max(-2.2, current.zoom - .65) }))}><Plus size={16} /></button>
            <button type="button" aria-label="Сбросить ракурс" onClick={() => {
              setView(current => ({ angle: 'three-quarter', zoom: 0, revision: current.revision + 1 }));
              setHotspot(null);
            }}><RotateCcw size={15} /></button>
          </div>
          <label className="quality-field"><span className="sr-only">Качество графики</span>
            <select value={quality} onChange={event => setQuality(event.target.value as Quality)}>
              {Object.entries(graphicsLabels).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
            </select><ChevronDown size={13} />
          </label>
        </div>
      </div>}
      {interactive && !movie && <div className="inspection-options">
        {vehicle.asset.paintMaterials.length > 0 && <div className="vehicle-paint">
          <h3>Цвет кузова</h3>
          <div className="paint-colors">
            <button type="button" className="original-paint" aria-pressed={!paint} onClick={() => setPaint(undefined)}>Оригинал</button>
            {paints.map(item => <button type="button" key={item.name} title={item.name} aria-label={item.name} aria-pressed={paint === item.color}
              style={{ backgroundColor: item.color }} onClick={() => setPaint(item.color)} />)}
          </div>
        </div>}
        {vehicle.hotspots.length > 0 && <details className="hotspot-options">
          <summary>Детали автомобиля</summary>
          <div className="hotspot-list">
            {vehicle.hotspots.map((item, index) => <button type="button" key={item.label} aria-pressed={index === hotspot}
              onClick={() => focusHotspot(index)}>{item.label}</button>)}
          </div>
        </details>}
      </div>}
    </section>
    <section className="detail-specs">
      <div><h2>Характеристики</h2><p>{vehicle.description}</p></div>
      <div><VehicleSpecifications vehicle={vehicle} /><p className="demo-note">Демонстрационные характеристики и цены.</p></div>
    </section>
  </main>;
}
