import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { ArrowUpRight, Heart, Menu, X } from 'lucide-react';
import { Showroom } from './pages/Showroom';
import { VehicleDetail } from './pages/VehicleDetail';
import { Collection } from './pages/Collection';
import { Contact } from './pages/Contact';
import { FavoritesContext, Wordmark } from './components/ui';
import { vehicles } from './data/vehicles';

const favoriteKey = 'motorvault.favorites';
function readFavorites(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(favoriteKey) ?? '[]');
    return Array.isArray(stored) ? vehicles.filter(vehicle => stored.includes(vehicle.id)).map(vehicle => vehicle.id) : [];
  } catch {
    return [];
  }
}

function Header({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();
  useEffect(() => setOpen(false), [pathname, hash]);

  return <header className="header"><div className="frame header-inner">
    <Wordmark />
    <nav id="primary-navigation" className={open ? 'nav is-open' : 'nav'} aria-label="Основное меню">
      <NavLink to="/" end>Главная</NavLink><NavLink to="/catalogue">Каталог</NavLink><NavLink to="/about">О проекте</NavLink>
      <NavLink className="mobile-only" to="/favorites">Избранное {count > 0 && `(${count})`}</NavLink>
      <NavLink className="mobile-only" to="/contact">Связаться</NavLink>
    </nav>
    <div className="header-right">
      <NavLink className="nav-favorites" to="/favorites" aria-label={count ? `Избранное (${count})` : 'Избранное'}><Heart size={18} /><span>Избранное</span>{count > 0 && <small>{count}</small>}</NavLink>
      <NavLink className="nav-contact" to="/contact">Связаться <ArrowUpRight size={15} aria-hidden="true" /></NavLink>
      <button className="menu-toggle" type="button" aria-expanded={open} aria-controls="primary-navigation" aria-label={open ? 'Закрыть меню' : 'Открыть меню'} onClick={() => setOpen(value => !value)}>{open ? <X size={21} /> : <Menu size={21} />}</button>
    </div>
  </div></header>;
}

function About() {
  return <main id="main" className="frame subpage about">
    <div className="page-intro"><span className="overline"><i /> DIGITAL AUTOMOTIVE GALLERY</span><h1>О проекте</h1>
      <p>MOTORVAULT — учебная автомобильная галерея, в которой каждый автомобиль можно рассмотреть в реальном времени.</p>
    </div>
    <div className="about-content"><img src={vehicles[0].asset.preview} alt="Mercedes-AMG E 63 S" />
      <div><h2>Шоурум и камера осмотра</h2><p>В шоуруме архитектура и свет меняются вместе с автомобилем. В камере осмотра можно вращать машину вручную или переходить к готовым ракурсам. Для Mercedes доступны выбор краски и точки осмотра.</p>
        <h2>Как работает каталог</h2><p>В каталоге три автомобиля. Избранное остаётся в этом браузере. Цены, характеристики и заявка предназначены для учебной демонстрации.</p>
        <Link className="button button--primary" to="/catalogue">Посмотреть коллекцию <ArrowUpRight size={17} /></Link><p><a href={import.meta.env.BASE_URL + "licenses/vehicles.txt"}>Авторы моделей и лицензии</a></p></div>
    </div>
  </main>;
}

function Missing() {
  return <main id="main" className="frame subpage"><div className="page-intro"><h1>Страница не найдена</h1><Link className="button button--primary" to="/">В шоурум</Link></div></main>;
}

function DetailRoute() {
  const { id } = useParams();
  const vehicle = vehicles.find(item => item.id === id);
  return vehicle ? <VehicleDetail key={vehicle.id} vehicle={vehicle} /> : <Missing />;
}

export function App() {
  const [ids, setIds] = useState(readFavorites);
  const { pathname, hash, search } = useLocation();
  useEffect(() => {
    try { localStorage.setItem(favoriteKey, JSON.stringify(ids)); } catch { /* Storage is optional. */ }
  }, [ids]);
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  function toggle(id: string) {
    setIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  }
  return <FavoritesContext.Provider value={{ ids, toggle }}>
    <a className="skip-link" href="#main" onClick={event => {
      const main = document.getElementById('main');
      if (!main) return;
      event.preventDefault();
      main.tabIndex = -1;
      main.focus();
      main.scrollIntoView();
    }}>К содержанию</a>
    <Header count={ids.length} />
    <Routes>
      <Route path="/" element={<Showroom />} />
      <Route path="/catalogue" element={<Collection key="catalogue" />} />
      <Route path="/vehicle/:id" element={<DetailRoute />} />
      <Route path="/favorites" element={<Collection key="favorites" favorites />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact key={search} />} />
      <Route path="*" element={<Missing />} />
    </Routes>
    {pathname !== '/' && <footer className="footer"><div className="frame"><Wordmark /><span>Учебная демонстрация</span><Link to="/contact">Связаться <ArrowUpRight size={15} /></Link></div></footer>}
  </FavoritesContext.Provider>;
}
