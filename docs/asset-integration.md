# Автомобили и подготовка моделей

| Автомобиль | Рабочий файл | Источник |
| --- | --- | --- |
| Mercedes-AMG E 63 S W213 | `public/models/mercedes-e63s-w213-optimized.glb` | Предоставленный `mercedes.blend` |
| BMW M4 Competition G82 | `public/models/bmw-m4-competition-g82.glb` | Предоставленный `2025_bmw_m4_competition.glb` |
| Ferrari SF90 Stradale | `public/models/ferrari-sf90-stradale.glb` | Предоставленный `2020_ferrari_sf90_stradale.glb` |

## Mercedes

Экспорт берёт объекты автомобиля `Meshes*`. Отдельный `Cube` рядом с машиной содержит приборную текстуру и исключён. Наиболее плотные участки шасси и салона содержат около 10 тысяч треугольников каждый, окрашенные панели — около 8 тысяч. Панелям назначен `MV_BodyPaint`, стеклу — `MV_CabinGlass`. Силуэт, колёса, шильдики и видимый интерьер сохранены.

| В GLB | После Blender | Веб-версия V2 |
| --- | ---: | ---: |
| Размер в байтах | 12 957 704 | 3 465 052 |
| Треугольники | 177 159 | 177 159 |
| Меши | 150 | 32 |
| Материалы | 86 | 32 |
| Изображения | 58 | 16 |
| 1024 × 1024 | 20 | 6 |
| 512 × 512 | 24 | 7 |
| 256 × 256 | 6 | 1 |
| 128 × 128 | 8 | 2 |

Совместимая геометрия объединена, повторяющиеся ресурсы удалены. Meshopt сжимает буферы геометрии, WebP — встроенные текстуры. Декодер Meshopt загружается с приложением. Исходный Blender-файл использовался только для чтения. Его SHA-256 — `2f1b4a59b106c843d11746ef4ebb48c6b75012b9d00f16663dadf903fe4c3b58`.

## Повторная подготовка

Команды выполняются из папки проекта. Нужны Blender с экспортёром glTF, Node.js и Python с Pillow для превью. Blender создаёт промежуточный Mercedes в `.tools/source-models/`. Для повторного рендера каталожных снимков используется этот промежуточный файл.

```sh
blender -b --python scripts/prepare_models.py -- --source-dir "ПАПКА_С_ИСХОДНИКАМИ"
npx --yes --package @gltf-transform/cli@4.5.1 gltf-transform optimize .tools/source-models/mercedes-e63s-w213.glb public/models/mercedes-e63s-w213-optimized.glb --compress meshopt --meshopt-level medium --texture-compress webp --simplify false --palette false --instance false --join-named true --prune-solid-textures false
blender -b --python scripts/render_previews.py
python scripts/encode_previews.py
```

[Документация glTF Transform CLI](https://gltf-transform.dev/cli)

## Добавление модели

В [данных коллекции](../src/data/vehicles.ts) задаются GLB, превью WebP, длина в метрах и поворот вокруг Y. Перед автомобиля после нормализации направлен к +Z, нижняя точка совмещена с полом. Цвет меняется только у перечисленных `paintMaterials`. Координаты точек осмотра заданы после нормализации в метрах. Поле `asset.enabled` позволяет оставить статичное превью до появления модели.
