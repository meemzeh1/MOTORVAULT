import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Heart, Search } from 'lucide-react';
import { vehicles } from '../data/vehicles';
import { useFavorites, VehicleCard } from '../components/ui';

export function Collection({ favorites = false }: { favorites?: boolean }) {
  const { ids } = useFavorites();
  const [query, setQuery] = useState('');
  const [make, setMake] = useState('');
  const [sort, setSort] = useState('collection');
  const [budget, setBudget] = useState('');
  const items = useMemo(() => {
    const words = query.trim().toLocaleLowerCase('ru').split(/\s+/);
    const filtered = vehicles.filter(item => {
      if (favorites) return ids.includes(item.id);
      const terms = `${item.brand} ${item.model} ${item.generation}`.toLowerCase().replace(/[- ]/g, '');
      const withinBudget = !budget || (budget === 'request' ? item.price === null : item.price !== null && item.price <= Number(budget));
      return (!make || make === item.make) && withinBudget && words.every(word => terms.includes(word.replace(/-/g, '')));
    });
    const priceSort = sort === 'price-asc' || sort === 'price-desc';
    if (priceSort) {
      const multiplier = sort === 'price-asc' ? 1 : -1;
      filtered.sort((a, b) => a.price === null ? Number(b.price !== null) : b.price === null ? -1 : (a.price - b.price) * multiplier);
    }
    if (sort === 'power') filtered.sort((a, b) => b.spec.power - a.spec.power);
    return filtered;
  }, [query, make, sort, budget, ids, favorites]);

  return <main className="frame subpage" id="main">
    <div className="page-intro"><span className="overline"><i /> MOTORVAULT</span>
      <h1>{favorites ? 'Избранное' : 'Каталог'}</h1>
      <p>{favorites ? 'Автомобили, которые вы сохранили в этом браузере.' : 'Три автомобиля, три отдельных зала. Характеристики и цены в каталоге демонстрационные.'}</p>
    </div>
    {!favorites && <div className="market-filters">
      <label className="search-field"><Search size={19} /><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Марка, модель или поколение" aria-label="Поиск автомобиля" /></label>
      <label className="select-field"><span className="sr-only">Производитель</span><select value={make} onChange={event => setMake(event.target.value)}><option value="">Все производители</option>{vehicles.map(item => <option key={item.id} value={item.make}>{item.make}</option>)}</select><ChevronDown size={16} /></label>
      <label className="select-field"><span className="sr-only">Цена</span><select value={budget} onChange={event => setBudget(event.target.value)}><option value="">Любая цена</option><option value="11000000">До 11 млн ₽</option><option value="13000000">До 13 млн ₽</option><option value="request">Цена по запросу</option></select><ChevronDown size={16} /></label>
      <label className="select-field"><span className="sr-only">Сортировка</span><select value={sort} onChange={event => setSort(event.target.value)}><option value="collection">По коллекции</option><option value="price-asc">Сначала дешевле</option><option value="price-desc">Сначала дороже</option><option value="power">По мощности</option></select><ChevronDown size={16} /></label>
    </div>}
    <div className="market-count" role="status">Найдено: {items.length}</div>
    {items.length ? <div className="market-grid">{items.map(vehicle => <VehicleCard key={vehicle.id} vehicle={vehicle} />)}</div> :
      <div className="empty">
        {favorites ? <Heart size={30} /> : <Search size={30} />}
        <h2>{favorites ? 'Пока ничего не сохранено' : 'Автомобили не найдены'}</h2>
        {favorites ? <Link to="/catalogue" className="button button--primary">Открыть каталог <ArrowUpRight size={17} /></Link> :
          <button type="button" className="button button--outline" onClick={() => { setMake(''); setQuery(''); setSort('collection'); setBudget(''); }}>Сбросить фильтры</button>}
      </div>}
  </main>;
}
