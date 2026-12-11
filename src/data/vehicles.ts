export type Vec3 = [number, number, number];

export interface Hotspot {
  label: string;
  detail: string;
  position: Vec3;
  angle: CameraAngle;
}

export type CameraAngle = 'three-quarter' | 'front' | 'side' | 'rear-quarter' | 'rear';
export const angles: { id: CameraAngle; label: string; yaw: number }[] = [
  { id: 'three-quarter', label: '¾ спереди', yaw: 0.97 },
  { id: 'front', label: 'Спереди', yaw: 0 },
  { id: 'side', label: 'Сбоку', yaw: Math.PI / 2 },
  { id: 'rear-quarter', label: '¾ сзади', yaw: 2.35 },
  { id: 'rear', label: 'Сзади', yaw: -Math.PI },
];

export const paints = [
  { name: 'Графит', color: '#424750' },
  { name: 'Обсидиан', color: '#17191b' },
  { name: 'Полярный белый', color: '#dfdfda' },
  { name: 'Полуночный синий', color: '#263852' },
  { name: 'Изумрудный', color: '#24483d' },
  { name: 'Серебристый', color: '#a5a9ae' },
];

export interface Vehicle {
  id: string;
  brand: string;
  make: string;
  model: string;
  generation: string;
  index: string;
  backdrop: string;
  room: string;
  summary: string;
  description: string;
  price: number | null;
  spec: { power: number; acceleration: number; speed: number; transmission: string };
  theme: { accent: string; wall: string; light: string; floor: string; architecture: 'fins' | 'strips' | 'portal'; reflection: number };
  asset: { enabled: boolean; path: string; preview: string; yaw: number; length: number; paintMaterials: string[]; omitNodes?: string[] };
  hotspots: Hotspot[];
}

export const vehicles: Vehicle[] = [
  {
    id: 'mercedes-e63s', brand: 'Mercedes-AMG', make: 'Mercedes-AMG', model: 'E 63 S',
    generation: 'W213', index: '01', backdrop: 'AMG', room: 'Графитовый зал',
    summary: 'Битурбо V8 и полный привод 4MATIC+ в кузове бизнес-седана.',
    description: 'Пятиместный спортивный седан с 4,0-литровым V8 и девятиступенчатой коробкой AMG SPEEDSHIFT MCT. В камере осмотра можно рассмотреть кузов, тормоза и оптику и подобрать оттенок краски.',
    price: 10900000, spec: { power: 612, acceleration: 3.4, speed: 300, transmission: '9-ступ. АКПП' },
    theme: { accent: '#645d53', wall: '#a5a6a2', light: '#f5f1e8', floor: '#828585', architecture: 'fins', reflection: 0 },
    asset: { enabled: true, path: import.meta.env.BASE_URL + 'models/mercedes-e63s-w213-optimized.glb', preview: import.meta.env.BASE_URL + 'previews/mercedes-e63s.webp', yaw: Math.PI, length: 4.99, paintMaterials: ['MV_BodyPaint'] },
    hotspots: [
      { label: 'Передняя оптика', detail: 'Светодиодная оптика по краям передней панели.', position: [0.83, 0.88, 2.3], angle: 'three-quarter' },
      { label: 'Колесо', detail: 'Передний легкосплавный диск и низкопрофильная шина.', position: [1.01, 0.33, 1.50], angle: 'side' },
      { label: 'Тормоза', detail: 'За спицами видны перфорированный диск и тормозной суппорт.', position: [1.01, 0.35, -1.18], angle: 'side' },
      { label: 'Решётка', detail: 'Центральный воздухозаборник с эмблемой Mercedes-Benz.', position: [0, 0.7, 2.53], angle: 'front' },
      { label: 'Аэродинамика', detail: 'Нижняя часть заднего бампера объединяет диффузор и выпуск.', position: [0.46, 0.23, -2.52], angle: 'rear-quarter' },
      { label: 'Двигатель', detail: 'Четырёхлитровый битурбо V8 AMG под капотом.', position: [0.15, 1.07, 1.62], angle: 'three-quarter' },
    ],
  },
  {
    id: 'bmw-m4', brand: 'BMW', make: 'BMW', model: 'M4 Competition',
    generation: 'G82', index: '02', backdrop: 'M4', room: 'Синий зал',
    summary: 'Рядная «шестёрка», широкая колея и шасси семейства BMW M.',
    description: 'Купе поколения G82 с двухтурбинным рядным шестицилиндровым двигателем. В синем зале видны характерные воздухозаборники, рельеф крыльев и линия крыши.',
    price: 12500000, spec: { power: 530, acceleration: 3.5, speed: 290, transmission: '8-ступ. АКПП' },
    theme: { accent: '#435f71', wall: '#9daab2', light: '#dce6f0', floor: '#7c8389', architecture: 'strips', reflection: 0 },
    asset: { enabled: true, path: import.meta.env.BASE_URL + 'models/bmw-m4-competition-g82.glb', preview: import.meta.env.BASE_URL + 'previews/bmw-m4.webp', yaw: 0, length: 4.80, paintMaterials: [], omitNodes: ['Icosphere'] },
    hotspots: [
      { label: 'Передняя оптика', detail: 'Фара с дневными ходовыми огнями над боковым воздухозаборником.', position: [0.75, 0.78, 2.24], angle: 'three-quarter' },
      { label: 'Колесо', detail: 'Передний диск с открытой геометрией спиц.', position: [0.98, 0.37, 1.49], angle: 'side' },
      { label: 'Тормоза', detail: 'Спереди виден вентилируемый диск с перфорацией и красный суппорт.', position: [0.97, 0.39, 1.28], angle: 'side' },
      { label: 'Решётка', detail: 'Два вертикальных воздухозаборника формируют переднюю часть кузова.', position: [0.23, 0.64, 2.44], angle: 'front' },
      { label: 'Аэродинамика', detail: 'На крышке багажника расположен компактный спойлер.', position: [0.25, 1.08, -2.29], angle: 'rear-quarter' },
      { label: 'Двигатель', detail: 'Рядная трёхлитровая «шестёрка» с двумя турбокомпрессорами.', position: [0.04, 1.04, 1.41], angle: 'three-quarter' },
    ],
  },
  {
    id: 'ferrari-sf90', brand: 'Ferrari', make: 'Ferrari', model: 'SF90 Stradale',
    generation: 'SF90', index: '03', backdrop: 'SF90', room: 'Красный зал',
    summary: 'Гибридный V8 и три электромотора. Совокупная мощность — 1 000 л. с.',
    description: 'Подключаемый гибрид Ferrari с полным приводом и восьмиступенчатой коробкой с двумя сцеплениями. Низкий силуэт, развитые воздуховоды и задние крылья формируют профиль SF90.',
    price: null, spec: { power: 1000, acceleration: 2.5, speed: 340, transmission: '8-ступ. DCT' },
    theme: { accent: '#9e211c', wall: '#a5a29f', light: '#f4dfdf', floor: '#817c79', architecture: 'portal', reflection: 0 },
    asset: { enabled: true, path: import.meta.env.BASE_URL + 'models/ferrari-sf90-stradale.glb', preview: import.meta.env.BASE_URL + 'previews/ferrari-sf90.webp', yaw: 0, length: 4.71, paintMaterials: [] },
    hotspots: [
      { label: 'Передняя оптика', detail: 'Узкий световой блок встроен в линию переднего крыла.', position: [0.77, 0.66, 1.91], angle: 'three-quarter' },
      { label: 'Колесо', detail: 'Переднее колесо с серебристым диском и тормозным суппортом за спицами.', position: [1.01, 0.33, 1.06], angle: 'side' },
      { label: 'Тормоза', detail: 'Суппорт и тормозной диск видны через заднее колесо.', position: [1.04, 0.37, -1.42], angle: 'side' },
      { label: 'Воздухозаборники', detail: 'Нижние воздухозаборники подают воздух системам охлаждения.', position: [0.47, 0.34, 2.38], angle: 'front' },
      { label: 'Аэродинамика', detail: 'Задняя часть кузова направляет поток к диффузору.', position: [0.46, 0.32, -2.33], angle: 'rear-quarter' },
      { label: 'Двигатель', detail: 'Битурбо V8 расположен за салоном и работает вместе с тремя электромоторами.', position: [0.12, 0.98, -0.75], angle: 'rear-quarter' },
    ],
  },
];

export const formatPrice = (price: number | null) =>
  price === null ? 'Цена по запросу' : `${new Intl.NumberFormat('ru-RU').format(price)} ₽`;

export function specifications(vehicle: Vehicle) {
  const { power, acceleration, speed, transmission } = vehicle.spec;
  return [
    { label: 'Мощность', value: new Intl.NumberFormat('ru-RU').format(power), unit: 'л. с.' },
    { label: 'Разгон 0–100 км/ч', value: acceleration.toLocaleString('ru-RU'), unit: 'с' },
    { label: 'Макс. скорость', value: String(speed), unit: 'км/ч' },
    { label: 'Трансмиссия', value: transmission, unit: '' },
  ];
}
