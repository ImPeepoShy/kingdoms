# Графика Эльдхольма

> **Актуальный визуальный стиль проекта:** [ART_DIRECTION.md](ART_DIRECTION.md). Ниже — история промптов и технические ориентиры ранее созданных ассетов. Старые требования к реалистичности не применяются к новым работам.


## Ориентация зданий

Для всех зданий, кроме главного замка, образец ориентации — жилище каменолома I уровня. В Blender главный вход выходит в сторону отрицательной оси Y. При стандартной игровой камере фасад с входом виден слева на спрайте. Для замка сохраняется собственный поворот.

[Модель-образец](art/quarry-I-4x4.blend) · [Рендер в игровом ракурсе](art/quarry-I-4x4-grid.png)

## Крепость и рабочие дома

Активная карта и наборы спрайтов созданы встроенным инструментом ImageGen для Эльдхольма.

### `assets/terrain/fortress-ground.png`

Square 1:1 production background image for an ORIGINAL medieval military strategy game, aimed at a crisp readable isometric 2.5D look. Entire image filled by an outdoor ground plane, elevated orthographic camera with no horizon. A modest rectangular (square on the ground) perimeter fortress exactly in the center. Ground plan is a symmetrical diamond with points roughly at x50% y33%, x91% y52%, x50% y71%, x9% y52%. Four square crenellated towers, striated slate-gray limestone walls of evenly coursed blocks, wall walks, buttresses, thin oxblood pennants, one closed fortified gate in the front-left wall. Fortress walls should be clean and precisely straight between the four corner towers. Keep the wide entire interior terrain completely EMPTY, grassy muted warm olive and a few very subtle dry patches. Grass visually continuous around the walls across the top and bottom; leave broad open empty meadow outside for asset placement in the game engine. A few subtle low angular stones at extreme edges only. Original 3D-game-style art, clean faceted forms with believable added material detail, fine stone joints and wooden gates, firm angular silhouettes, desaturated green and charcoal stone, firm soft sunlight from upper-left. Somber medieval stronghold, mature and composed. Full-bleed seamless terrain. NO roads, NO trails, NO paths, no buildings inside, no forest, no crops, no cutout base, no UI, no lettering, no fog, no border.

### `assets/terrain/working-buildings.png`

Original 2.5D medieval military strategy asset atlas for Eldholm. True TRANSPARENT PNG, canvas 1536 by 1024, exactly 3 columns by 2 rows of matching 512 square cells. One stand-alone cutout per cell with 9 percent clear margin and no cell overlaps. Orthographic isometric camera from above, same direction ~30 degrees down, ground edges diagonally slope at ~24 degrees. Matte, structured low-poly / mid-poly render with clean forms and believable finer timber joinery and stone texture. Grounded restrained palette of bronze-brown, pale cool gray, charcoal slate and oxblood banners. Sun top left. Top row: modest single-room WOODCUTTER'S HOME with split logs and an axe block at the door, small timber hut and dark staggered wooden shingles; compact STONEMASON'S HOME with a rough stone lower storey, short lean-to, one tidy stack of cut limestone and chisel; simple FARMER'S HOME with muted ochre thatch and a couple of sacks and a few stalks beside the door. All top row buildings are small workers' cottages of equivalent visual stature and NO larger industrial sheds, windmills or pits. Bottom row: stern square stone keep with two compact crenellated square towers, oxblood standard and strong limestone silhouette; sturdy military barracks with a charcoal gable roof, stone plinth, subdued red pennant, shields on a rack; construction icon of a hammer and mallet over a small oak shield. Clear legibility at small size; carefully carved wood grain, mortar seams, slight edge wear; controlled details; compact bases, no oversized ornamental grass carpets, no sky, no objects crossing cells, no text or labels.

### `assets/terrain/frontier-woodland.png`

Original asset atlas of woodland scenery for a serious medieval isometric military strategy game, true alpha transparent PNG, 3 columns 2 rows landscape; six individual objects exactly centered in six equal square cells separated by clear empty transparent gutters. Fixed orthographic overhead game camera 30 degrees elevation downwards, quiet sunlight upper left. Matte low-to-mid-poly 3D environment assets rendered for game readability with mature narrow silhouettes, careful modeled branch tiers and uneven bark seams, secondary polygon details in needle clusters and leaf crowns while preserving bold clean forms. Muted evergreen, dark olive, sage, ochre, slate-gray. Top left straight tall fir with tiered forest-green needle clusters; top center shorter spruce with sparser drooping detail and dark bark; top right mature chestnut with a more complex moss-green angular broadleaf crown and twisted brown trunk. Bottom left squat golden-olive oak with distinct polygonal crown clusters; bottom center low bush with tiny pale greens; bottom right two angular slate rocks and a short weathered stump in a compact cluster. Transparent between foliage where appropriate. No cast shadows, no pedestal, no ground, no text, no UI.

### `assets/terrain/frontier-farms.png`

Serious medieval isometric military strategy original 2D asset atlas, true alpha transparent PNG, 3 equal columns and 2 equal rows, one completely separate cutout per square cell, generous clear gutters. Same orthographic elevated camera, edges slope down to the right about 23 degrees. Precise matte low-to-mid-poly render; angular forms with measured believable finer details. Earthy, subdued harvested ochre and rust brown. Top left elongated flat rectangular medieval barley parcel with rows of dry ripe straw stalks forming orderly parallel rows, dry dark tan soil edges. Top middle same footprint half harvested wheat with short stubble and standing muted wheat, neat rectangular perimeter. Top right similarly sized dark uneven plowed bed with 5 or 6 clearly readable furrows. Plots sit flush to the ground with no thick chunky plinths. Bottom left neatly bundled sheaves, sacks and old wooden cart wheel. Bottom middle short aged split rail fence oriented along the same axis as the field long edge. Bottom right angular gray stone with some grass tufts and worn stump. Upper-left directional daylight, no baked cast shadows, original designs, no UI, text, streets, extra landscape or sky.

## Стилизованные окрестности

Предыдущая версия карты собиралась из этих наборов спрайтов ImageGen и фона крепости.

### `assets/terrain/woodland-atlas.png`

An original transparent PNG environment atlas for the medieval city-builder Eldholm. Output landscape 3:2, precisely 3 columns by 2 rows of equal square cells, one fully isolated sprite per cell, large empty transparent gaps, nothing touches any cell edge. Fixed orthographic isometric game camera looking down ~40 degrees. Crisp low-poly 3D game shapes with limited palette, flat shaded faces, no textures, clean silhouettes that read at 55 pixels. Sunlight upper left, clearest silhouette each. Row 1: a tall dark teal evergreen of three staggered tapered tiers on a warm brown trunk; a shorter, fuller sage evergreen with a different silhouette; a broadleaf tree with a large rounded faceted olive/chartreuse crown and visible branching trunk. Row 2: a second broadleaf with clustered wider low golden-green canopy; a chunky low hawthorn shrub with dark green facets; one small group of pale angular rocks with a low cut stump at its side. All are original designs. Color notes: fresh muted spring greens, dark teal shadows, warm accents. No text, no marks, no background, no ground blocks, no bases, no scene, no UI. True alpha, softly limited contact shadows.

### `assets/terrain/farm-atlas.png`

Original transparent game asset atlas for a medieval isometric strategy game, landscape 3:2, exactly THREE columns by TWO rows of equal square cells, each object centered in a separate cell with a generous transparent gutter on all sides. Orthographic camera looking down at ~40 degrees, axes slope about 24 degrees from horizontal. Chunky stylized low-poly 3D assets, crisp flat shading, carefully selected warm and fresh colors, sharply readable when small, no photorealism, no linework or noisy microdetail. Top left one elongated rectangular ripe wheat plot with ochre yellow crop rows on brown soil, square clean corners, narrow dirt lip. Top middle a separate rectangular partly harvested wheat plot with rows of standing ochre wheat and brown stubble clearly visible as two sections. Top right a separate small rectangular freshly plowed field with earthy brown tilled rows. Bottom left a compact set of three hay sheaves and a tidy grain sack. Bottom middle one short straight rustic timber split-rail fence segment oriented in the same isometric ground-plane direction as the long edge of the plots. Bottom right a small original gray boulder beside a broken stump. Fields are discrete parcels with an identifiable flat rectangular ground footprint, long edges sloping DOWN to the RIGHT, same camera angle in all cells. Sun upper left. Alpha background, no grid, no labels, no text, no surrounding grass or scenery, no extra objects outside cells.

## Предыдущая версия окрестностей на основе фотоматериалов

Эти материалы Poly Haven под лицензией CC0 использовались в предыдущей версии окрестностей.

- [Leafy Grass](https://polyhaven.com/a/leafy_grass) — диффузная карта, основа луга.
- [Dirt Aerial 03](https://polyhaven.com/a/dirt_aerial_03) — диффузная карта для дорог.
- [Farm Furrows](https://polyhaven.com/a/farm_furrows) — диффузная карта для борозд.
- [Pine Tree 01](https://polyhaven.com/a/pine_tree_01) — ортографический рендер дерева.
- [Fir Tree 01](https://polyhaven.com/a/fir_tree_01) — три варианта пихт.
- [Pine Sapling Medium](https://polyhaven.com/a/pine_sapling_medium) — рендер молодых сосен.
- [Fern 02](https://polyhaven.com/a/fern_02) — подлесок и растительность вдоль дороги.

## `keep-outskirts.png`

Фон расширен по вертикали встроенным инструментом ImageGen. Исходное изображение для правки — `keep-ground.png`.

Edit the input image (edit target), an original orthographic medieval strategy game map background. OUTPAINT VERTICALLY to an exact 1:1 square, full-bleed view with no sky. Keep original input width and original middle ~56% height at the same scale, camera angle, lighting, and position relative to its walls. Preserve the entire existing four-tower diamond-shaped stone enclosure as close as possible, keeping its single gate on the screen-left foreground wall. The grass courtyard inside must remain completely empty and the inner wall geometry must stay intact. Extend the terrain continuously above and below this middle image. On the FAR / upper side add a substantial deep temperate forest with Scots pines, birches, old oak canopies, natural groups with clearings, mossy rocks and a small dirt track. On the NEAR / lower side outside the walls add a substantial cultivated golden wheat field with irregular natural borders and earth furrows, a narrow path curving from the existing gate along the field edge, a few hedgerows. Keep the four walls and every tower fully visible with a grassy buffer between them and both new biomes. Olive-green ground, restrained golden hues, credible rough medieval materials, sun from upper left, distinctly authored painted 2D strategy asset. No mountains, no horizon, no rivers, no additional buildings or walls, no labels, UI, border, vignette or grids.

Материалы Poly Haven использовались как ориентиры в описании поверхностей.

- [Raw Plank Wall](https://polyhaven.com/a/raw_plank_wall) — сучки, волокна и сколы на грубых досках.
- [Castle Wall Variation](https://polyhaven.com/a/castle_wall_varriation) — неровные блоки, швы и оттенки кладки.
- [Roof 09](https://polyhaven.com/a/roof_09) — выцветшая глиняная черепица со сколами и следами выветривания.

Оба изображения созданы встроенным инструментом ImageGen.

## `assets/terrain/fortress-verges.png`

Фактура земли для новых участков по бокам карты. Создана встроенным ImageGen с `fortress-ground.png` в качестве референса цвета и материала.

> Create a NEW standalone game ground texture for an isometric medieval strategy game. Use the attached game asset as VISUAL MATERIAL REFERENCE ONLY, specifically its olive grass surrounding the walls and in the courtyard. Generate ONLY the grass surface, no castle, no architecture, no trees or other items, no paths, no water, no cliffs, no skyline. Wide landscape canvas approximately 5:4, filled edge to edge with level close-cropped grass, viewed from the exact game isometric camera, no vanishing point, no horizon. The grass is predominantly subdued warm dark olive (average RGB near 99,94,49), with subtle dry yellow-brown, dull green tuft clusters, and scattered extremely small natural bits of gravel well integrated into the grass. Match the size and subtle texture of the original ground across the whole new image. Quiet finely hand-painted realistic ground for a military strategy game, diffuse daylight, mostly uniform brightness across the material, subtle irregular varied ground markings, no obvious tiling or large contrasting marks. This image supplies the newly drawn left and right verges beyond the original map, so both sides should have their own natural variation.

## `keep-ground.png`

Original medieval settlement strategy game environment, one full-bleed 16:9 screenshot-size landscape artwork with no interface. Fixed orthographic 3/4 isometric overhead camera, no horizon, crisp expertly hand-painted game art, natural muted olive and sage green meadow, light from upper left. One large rectangular empty fortress enclosure projected as a diamond with four corner towers. Exact ground corners in (% image width,% image height) are far (47,15), right (93,52), nearest (54,88), left (7,51). Straight lines connecting those corners. Ground base of each corner tower at the listed coordinate. All four walls visible, low curtain walls with crenellations, warm gray irregular limestone blocks, mottled mortar, chipped edges, roofless chunky octagonal watchtowers, a small closed gate on the near left wall. The interior needs to be entirely open continuous short grass for player buildings, restrained worn sandy tracks and tiny scattered flat cobbles only, no buildings, no bushes or trees inside. Outside walls, grassland with a handful of hawthorn trees, tufts and boulders, especially at screen edges. Matte colors, broad purposeful painterly shapes, hand-placed color accents, varied weathering only where rain and dirt collect. No texture noise, no photoreal photography, no bloom, no mountains, no tilt shift, no text, no grids, no UI. This is original asset art.

## `keep-buildings.png`

Original game building sprite atlas on fully transparent alpha PNG, landscape 3:2, six separate sprites in exactly three equal columns by two equal rows. Each centered in its cell, generous clear margin in every cell, body of building fills 80% of cell, ground base aligned at 90% height within each cell. Fixed orthographic isometric 3/4 view from above, upper left daylight. Top row left to right: rustic timber sawmill with slanted slate roof and pile of stacked logs; limestone quarry with short timber crane and stacked cut pale-gray stone; medieval octagonal stone windmill with ochre canvas sails and a tiny wheat patch. Bottom row left to right: main keep, a sturdy early medieval stone hall with two staggered square towers, forest-teal pennant, weathered timber upper storey and slate roofs; military barracks with rust red chimney-tiled roof, stone plinth, timber framing, two practice shields; simple construction hammer and trowel over a small wooden shield (menu icon). Art-directed 2D game illustration with deliberate economical brushwork and dark occlusion in seams. Materials based on real weathered assets: rough pine with prominent knots and split ends, rough-cut old gray-beige castle limestone with irregular mortar and chipping, overlapping clay shingles with varied dusty terracotta and restrained lichen, like Poly Haven Raw Plank Wall, Castle Wall Variation and Roof 09. Matte muted colors, readable simple silhouettes, a few deliberate surface marks instead of excessive detail, no glossy lighting, no sparkle, no gradients around items, clear transparent gutters, no text, no labels.

## Пробное рисованное оформление казармы (23.12.2026)

- `assets/unit-portraits-fantasy.png` — новый оригинальный рисованный диптих в соответствии с [ART_DIRECTION.md](ART_DIRECTION.md): выразительные фэнтези-персонажи, упрощённые формы, охра и бирюза, видимые художественные мазки; левый портрет — копейщик, правый — щитоносец. Активный вариант для оценки пользователем.
- `assets/barracks-emblem.svg` и `assets/barracks-corner.svg` — оригинальные декоративные элементы нового интерфейса казармы.
- `assets/unit-portraits.png` — предыдущая реалистичная итерация, оставлена как история; не использовать как стилистический ориентир для новой графики.


## Глобальная карта: Северные земли (24.12.2026)

- `assets/world-map-northern-realm.png` — оригинальная рисованная фэнтези-карта 1536×1024, утверждение визуального варианта ожидается. Горы, леса, река, равнины и побережье; без запечённых зданий и надписей.
- `src/world-data.ts` задаёт постоянные позиции владений, нейтральные точки и названия регионов относительно этого изображения. При замене фона обязательно сохранить или мигрировать координаты. Маркеры и названия отрисовываются отдельно, чтобы быть чёткими при масштабе.
