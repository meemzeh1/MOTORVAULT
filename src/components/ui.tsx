import { createContext, useContext, lazy, Suspense, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Heart } from 'lucide-react';
import { formatPrice, specifications, type Vehicle } from '../data/vehicles';

const CarScene = lazy(() => import('./three/CarScene'));
export function Scene(props: React.ComponentProps<typeof CarScene>) {
  return <Suspense fallback={<div className="scene-loading" role="status"><strong>MOTORVAULT</strong><span>Загрузка 3D-зала…</span></div>}><CarScene {...props} /></Suspense>;
}

export const FavoritesContext = createContext<{ ids: string[]; toggle: (id: string) => void }>({ ids: [], toggle: () => undefined });
export const useFavorites = () => useContext(FavoritesContext);
export const themeStyle = (vehicle: Vehicle) => ({
  '--accent': vehicle.theme.accent,
  '--plate': vehicle.theme.wall,
} as CSSProperties);

export function Wordmark() {
  return <Link className="wordmark" to="/" aria-label="MOTORVAULT — главная">
    <img alt="" src={import.meta.env.BASE_URL + "mark.svg"} width={34} height={34} />
    <span><strong>MOTORVAULT</strong><small>DIGITAL AUTOMOTIVE GALLERY</small></span>
  </Link>;
}

export function FavoriteButton({ vehicle, withLabel = false }: { vehicle: Vehicle; withLabel?: boolean }) {
  const { ids, toggle } = useFavorites();
  const saved = ids.includes(vehicle.id);
  return <button type="button" className={`favorite ${withLabel ? 'favorite--label' : ''}`}
    aria-pressed={saved} aria-label={`${saved ? 'Убрать из избранного' : 'В избранное'} · ${vehicle.brand} ${vehicle.model}`}
    onClick={() => toggle(vehicle.id)}><Heart size={18} fill={saved ? 'currentColor' : 'none'} />{withLabel && (saved ? 'В избранном' : 'В избранное')}</button>;
}

export function VehicleSpecifications({ vehicle }: { vehicle: Vehicle }) {
  return <dl className="specs">
    {specifications(vehicle).map(({ label, value, unit }) =>
      <div key={label}><dt>{label}</dt><dd>{value}{unit && <span>{unit}</span>}</dd></div>)}
  </dl>;
}

export function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  return <article className="vehicle-card" style={themeStyle(vehicle)}
    onPointerMove={event => {
      if (event.pointerType === 'touch') return;
      const rect = event.currentTarget.getBoundingClientRect();
      event.currentTarget.style.setProperty('--tilt-x', `${((event.clientX - rect.x) / rect.width - .5) * 7}deg`);
      event.currentTarget.style.setProperty('--tilt-y', `${((event.clientY - rect.y) / rect.height - .5) * -6}deg`);
    }}
    onPointerLeave={event => {
      event.currentTarget.style.removeProperty('--tilt-x');
      event.currentTarget.style.removeProperty('--tilt-y');
    }}>
    <Link to={`/vehicle/${vehicle.id}`} className="card-picture" aria-label={`Подробнее · ${vehicle.brand} ${vehicle.model}`}>
      <span className="card-backdrop" aria-hidden="true">{vehicle.backdrop}</span>
      <img src={vehicle.asset.preview} alt={`${vehicle.brand} ${vehicle.model}`} loading="lazy" width={1080} height={470} />
    </Link>
    <div className="card-content">
      <div className="card-meta"><span>{vehicle.brand} / {vehicle.generation}</span><FavoriteButton vehicle={vehicle} /></div>
      <h2><Link to={`/vehicle/${vehicle.id}`}>{vehicle.model}</Link></h2>
      <p>{vehicle.summary}</p>
      <VehicleSpecifications vehicle={vehicle} />
      <div className="card-foot"><strong>{formatPrice(vehicle.price)}</strong><Link to={`/vehicle/${vehicle.id}`}>Подробнее <ArrowUpRight size={16} aria-hidden="true" /></Link></div>
    </div>
  </article>;
}
