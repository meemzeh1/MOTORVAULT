import { useState, type FormEvent } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ArrowUpRight, Check, ChevronDown } from 'lucide-react';
import { vehicles } from '../data/vehicles';

type Fields = { name: string; contact: string; vehicle: string; comment: string };
type Errors = Partial<Record<keyof Fields, string>>;

export function Contact() {
  const [params] = useSearchParams();
  const initialVehicle = vehicles.find(vehicle => vehicle.id === params.get('vehicle'))?.id ?? '';
  const [fields, setFields] = useState<Fields>({ name: '', contact: '', vehicle: initialVehicle, comment: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);

  function update(key: keyof Fields, value: string) {
    setFields(current => ({ ...current, [key]: value }));
    setErrors(current => ({ ...current, [key]: undefined }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Errors = {};
    if (fields.name.trim().length < 2) next.name = 'Укажите имя (минимум 2 символа).';
    const contact = fields.contact.trim();
    const phone = /^[+\d\s().-]+$/.test(contact) && /^\d{10,15}$/.test(contact.replace(/\D/g, ''));
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    if (!phone && !email) next.contact = 'Введите телефон с 10–15 цифрами или действующий формат почты.';
    if (!vehicles.some(vehicle => vehicle.id === fields.vehicle)) next.vehicle = 'Выберите автомобиль.';
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      const control = event.currentTarget.elements.namedItem(first);
      if (control instanceof HTMLElement) control.focus();
      return;
    }
    setSubmitted(true);
  }

  const vehicle = vehicles.find(item => item.id === fields.vehicle);
  return <main id="main" className="frame subpage contact">
    <div className="page-intro"><span className="overline"><i /> MOTORVAULT</span><h1>Связаться</h1>
      <p>Оставьте демонстрационную заявку на автомобиль из коллекции. Данные не отправляются и не сохраняются после закрытия страницы.</p>
    </div>
    <div className="contact-grid">
      <aside><h2>Запрос на автомобиль</h2><p>Для демонстрации подойдут вымышленные имя и контакт.</p>
        {vehicle && <div className="contact-vehicle"><img src={vehicle.asset.preview} alt="" /><span>{vehicle.brand} {vehicle.model}</span></div>}
      </aside>
      {submitted ? <div className="confirmation" role="status">
        <Check size={30} /><h2>Демо-заявка принята</h2><p>Вы выбрали {vehicle?.brand} {vehicle?.model}. Заявка прошла проверку в браузере.</p>
        <Link className="button button--primary" to="/catalogue">Вернуться в каталог <ArrowUpRight size={18} /></Link>
      </div> : <form className="inquiry-form" onSubmit={submit} noValidate>
        <label>Имя<input name="name" autoComplete="off" maxLength={70} value={fields.name} onChange={e => update('name', e.target.value)} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined} required />
          {errors.name && <span className="field-error" id="name-error">{errors.name}</span>}</label>
        <label>Телефон или электронная почта<input name="contact" autoComplete="off" maxLength={120} value={fields.contact} onChange={e => update('contact', e.target.value)} aria-invalid={!!errors.contact} aria-describedby={errors.contact ? 'contact-error' : undefined} required />
          {errors.contact && <span className="field-error" id="contact-error">{errors.contact}</span>}</label>
        <label>Автомобиль<span className="select-field"><select name="vehicle" value={fields.vehicle} onChange={e => update('vehicle', e.target.value)} aria-invalid={!!errors.vehicle} aria-describedby={errors.vehicle ? 'vehicle-error' : undefined} required>
          <option value="">Выберите автомобиль</option>{vehicles.map(item => <option key={item.id} value={item.id}>{item.brand} {item.model}</option>)}
        </select><ChevronDown size={16} /></span>{errors.vehicle && <span className="field-error" id="vehicle-error">{errors.vehicle}</span>}</label>
        <label>Комментарий <small>необязательно</small><textarea name="comment" rows={3} maxLength={600} value={fields.comment} onChange={e => update('comment', e.target.value)} /></label>
        <button className="button button--primary" type="submit">Проверить демо-заявку <ArrowUpRight size={18} /></button>
      </form>}
    </div>
  </main>;
}
