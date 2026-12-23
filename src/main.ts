import Phaser from 'phaser';
import { CastleScene } from './castle.ts';
import { mapWidth, mapHeight } from './projection.ts';
import { Kingdom as K, type Placement } from './rules.ts';
import { decodeSave, saveKey } from './saves.ts';
import { appearanceStage, appearanceStages } from './appearance.ts';
import '../style.css';

function $<T extends Element = HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error('Missing element: ' + selector);
  return element;
}

let s = K.initial(Date.now());
let page = 'home';
let timeout: ReturnType<typeof setTimeout>;
let memoryOnly = false;
let unreadableSave = false;
try {
  const saved = localStorage.getItem(saveKey);
  if (saved) {
    try { s = decodeSave(saved, Date.now()); }
    catch { unreadableSave = true; }
  }
} catch { memoryOnly = true; }

function save() {
  if (unreadableSave) return;
  try { localStorage.setItem(saveKey, JSON.stringify(s)); }
  catch { memoryOnly = true; }
}

function exportSave() {
  const json = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(json);
  const download = document.createElement('a');
  download.href = url;
  download.download = 'eldholm-save.json';
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const saveFile = $<HTMLInputElement>('#save-file');
saveFile.addEventListener('change', async () => {
  const file = saveFile.files?.[0];
  saveFile.value = '';
  if (!file) return;
  try {
    s = decodeSave(await file.text(), Date.now());
  } catch {
    const status = document.querySelector('#save-message');
    if (status) status.textContent = 'Не удалось прочитать сохранение. Выберите JSON-файл Эльдхольма.';
    return;
  }
  unreadableSave = false;
  castle.cancelPlacement();
  openPage('home');
  castle.refresh();
  renderBuildingLinks();
  castle.centerCastle();
  update();
  toast('Сохранение загружено');
});

function toast(message: string){
  clearTimeout(timeout);
  $('#toast').textContent=message;
  timeout=setTimeout(()=>$('#toast').textContent='',3200);
}
const icon=(i: number)=>`<i style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></i>`;
const menu: [string, string, number][]=[['home','Замок',6],['build','Строить',9],['hero','Герой',4],['army','Армия',5],['trips','Походы',7],['quests','Задания',8]];
$('nav').innerHTML=menu.map(([id,name,i])=>`<button data-open="${id}">${i===9?sprite(5):i===6?sprite(3):icon(i)}<span>${name}</span></button>`).join('');
function sprite(type: number){return `<div class="sprite art${type}"></div>`;}
$('#stocks').innerHTML=K.resources.map((name,i)=>`<button data-open="stocks" title="${name}">${icon(i)}<span><em>${name}</em><strong></strong><small></small></span></button>`).join('');
const goods=(values: number[],price=false)=>`<div class="goods">${values.map((n,i)=>n?`<span title="${K.resources[i]}" class="${price&&s.stock[i]<n?'red':''}">${icon(i)}${n}</span>`:'').join('')}</div>`;
const action=(text: string,type: string,i=0,disabled=false)=>`<button class="action" data-act="${type}" data-id="${i}" ${disabled?'disabled':''}>${text}</button>`;
const link=(text: string,id: string | number)=>`<button class="action" data-open="${id}">${text}</button>`;
const timer=()=>s.trip?Math.max(0,Math.ceil((s.trip.end-Date.now())/1000))+' с':'';
const army=()=>`<p>Воины <b>${s.troops} / ${K.capacity(s)}</b> · Сила отряда <b>${K.power(s)}</b></p>`;
function panel(){
  const q=K.quests[s.quest];
  switch(page){
    case 'build':return `<h2>Строительство</h2>Выберите здание и укажите место на карте.
      ${K.prices.map((price,t)=>price?`<button class="catalog" data-build="${t}" ${K.afford(s,price)?'':'disabled'}>
        ${sprite(t)}<div><b>${K.buildings[t]}</b><small>${K.size(t)} × ${K.size(t)} клетки · ${t===4?'+5 мест в отряде':K.resources[t]+' +'+K.base[t]+'/мин'}</small>
        ${goods(price,true)}</div><b>›</b></button>`:'').join('')}
      <small>Для переноса нажмите на здание и выберите «Переместить».</small>`;
    case 'hero':return `<div class="portrait">${icon(4)}</div><h2>Сэр Альрик</h2>
      Уровень ${s.level} · Опыт ${s.xp} / ${50*s.level}
      <p>Сила героя <b>${10*s.level}</b> · Побед <b>${s.wins.reduce((a,b)=>a+b)}</b></p>
      За каждый уровень герой получает 10 силы. Опыт дают победы в походах.${army()}${link('Выбрать поход','trips')}`;
    case 'army':return `<h2>Армия</h2>${army()}Каждый воин добавляет 4 силы. Улучшайте казармы, чтобы увеличить отряд.${recruit()}${link('К казармам',4)}`;
    case 'quests':return `<h2>Задания короны</h2>${K.quests.map(([name,done],i)=>`<div class="row ${i>s.quest?'dim':''}">${name}<b>${i<s.quest?'✓':i>s.quest?'—':done(s)?'Готово':'В работе'}</b></div>`).join('')}
      ${q?'<p>Награда за задание</p>'+goods([30,30,30,30])+(q[1](s)?action('Забрать награду','claim'):link('Перейти',[0,'army','trips',3,'trips','trips'][s.quest])):'<p>Все поручения короны выполнены!</p>'}`;
    case 'stocks':return `<h2>Ресурсы</h2>${K.resources.map((n,i)=>`<div class="row">${icon(i)} ${n} · ${K.buildings[i]}<b>+${K.rates(s)[i]}/мин</b></div>`).join('')}<p>В отсутствие правителя производство продолжается до 8 часов.</p>`;
    case 'help':return `<h2>Земли короны</h2>Начните с дома дровосека. Выберите здание на карте и улучшите его. Замок приносит золото и открывает новые уровни построек.
      <p>Нанимайте воинов в казармах. В походе отряд побеждает, если хватает силы и воинов. Потери указаны заранее.</p>
      <p>Тяните карту левой кнопкой мыши. Колёсико меняет масштаб вокруг курсора. Кнопка «Замок» вернёт вид к замку.</p>
      <p>Нажмите на здание и выберите «Переместить». Постройка будет следовать за курсором. Щёлкните по свободной клетке и подтвердите перенос. Во время выбора места карту можно тянуть мышью.</p>
      <small>${memoryOnly?'Сохранение недоступно. Прогресс останется только до закрытия страницы.':'Одиночная игра · Автосохранение в этом браузере'}</small>${link('К заданиям','quests')}
      <article><h3>Сохранение</h3>
        <button class="action" data-save="export">Скачать сохранение</button>
        <button class="action move" data-save="import">Загрузить сохранение</button>
        <small id="save-message" role="status"></small>
      </article>`;
    case 'trips': {
      const report=s.report === null ? null : K.missions[s.report];
      return `<h2>Походы</h2>${army()}${s.trip?'<p>В пути · '+K.missions[s.trip.id].name+' · '+timer()+'</p>':report?'<p>Победа · '+report.name+'<br>Добыча получена · +'+report.xp+' опыта · Потери '+report.loss+'</p>':''}
      ${K.missions.map((m,i)=>{
        const ready=K.power(s)>=m.power&&s.troops>=m.loss;
        return `<article><b>${m.name}</b> · ${m.time} с<br>Сила ${m.power} · Потери ${m.loss} · +${m.xp} опыта${goods(m.loot)}
        ${action(s.trip?'Отряд в походе':ready?'Отправить отряд':'Усильте отряд','go',i,!!s.trip||!ready)}</article>`;
      }).join('')}`;
    }
    default:{
      const i=Number(page), l=s.levels[i], price=K.cost(s,i), locked=i!==3&&l>s.levels[3];
      const t=s.sites[i].type;
      const effect=t===4?'Мест в отряде · '+5*l:K.resources[t]+' · +'+K.base[t]*l+' в минуту';
      const stage = appearanceStage(l);
      const nextStage = appearanceStage(l + 1);
      const appearance = t === 3 ? `<p>Облик ${stage + 1} из ${appearanceStages.length} · ${appearanceStages[stage]}</p>` : '';
      const upcoming = t === 3 && nextStage !== stage && nextStage < appearanceStages.length
        ? `<p>Новый облик · ${appearanceStages[nextStage]}</p>` : '';
      return `<h2>${K.buildings[t]}</h2>Уровень ${l} · ${effect}
        ${appearance}
        ${t===4?army()+recruit():''}
        <article>${l===10?'Максимальный уровень':locked?link('Сначала улучшите замок',3):
          'Следующий уровень · '+(t===4?'+5 мест': '+'+K.base[t]+' в минуту')+upcoming+goods(price,true)+action(K.afford(s,price)?'Улучшить до ур. '+(l+1):'Не хватает ресурсов','upgrade',i,!K.afford(s,price))}</article><button class="action move" data-move="${i}">Переместить</button>`;
    }
  }
}
function recruit(){
  const full=s.troops>=K.capacity(s), enough=K.afford(s,K.hire);
  return goods(K.hire,true)+action(full?'Отряд укомплектован':enough?'Нанять воина':'Не хватает ресурсов','hire',0,full||!enough);
}
let lastPanel = '';
function render(){
  $('#level').textContent='Уровень '+s.level;
  $<HTMLProgressElement>('#xp').max=50*s.level;
  $<HTMLProgressElement>('#xp').value=s.xp;
  document.querySelectorAll('#stocks button').forEach((el,i)=>{
    el.querySelector('strong')!.textContent=Math.floor(s.stock[i]).toLocaleString('ru');
    el.querySelector('small')!.textContent='+'+K.rates(s)[i]+'/мин';
  });

  const q=K.quests[s.quest];
  const task=s.trip?K.missions[s.trip.id].name+' · '+timer():q?
    (q[1](s)?'Заберите награду':q[0]):'Все задания выполнены';
  $('#hint').innerHTML=`${icon(s.trip?7:8)}<span><small>${s.trip?'Отряд в походе':'Задания короны'}</small><strong>${task}</strong></span><b aria-hidden="true">›</b>`;
  $('#hint').dataset.open=s.trip?'trips':'quests';
  document.querySelectorAll<HTMLButtonElement>('nav button').forEach(el=>el.classList.toggle('active',el.dataset.open===page));
  if(page!=='home'){
    const html=panel();
    if(html!==lastPanel) $('dialog section').innerHTML=html;
    lastPanel=html;
  }
}
const dialog = $<HTMLDialogElement>('dialog');
function openPage(id: string){
  page=id;
  render();
  if(id==='home'){ dialog.close(); return; }
  dialog.showModal();
  dialog.scrollTop=0;
}
dialog.oncancel=()=>{page='home'; render();};
document.addEventListener('click',e=>{
  if(e.target===dialog) return openPage('home');
  if (!(e.target instanceof Element)) return;
  const btn=e.target.closest('button');
  if(!btn || document.body.classList.contains('editing')) return;
  const {open,act,id,build,move,save: saveAction}=btn.dataset;
  if (build !== undefined) {
    castle.startBuild(Number(build));
    return;
  }
  if (move !== undefined) {
    castle.startMove(Number(move));
    return;
  }
  if (saveAction === 'export') exportSave();
  if (saveAction === 'import') saveFile.click();
  if(open){
    if(open==='home'&&!dialog.open) castle.centerCastle();
    openPage(open);
  }else if(act){
    const message=K.act(s,act,Number(id),Date.now());
    if(message) toast(message);
    save();
    if (act === 'upgrade') {
      castle.refresh();
      renderBuildingLinks();
    }
    if(act==='go'||act==='upgrade') openPage('home');
    else render();
  }
});
function update(){
  const result=K.tick(s,Date.now());
  if(result) toast(result);
  render();
  save();
}
function renderBuildingLinks() {
  $('#building-links').innerHTML = s.sites.map((plot, id) =>
    `<button data-open="${id}">${K.buildings[plot.type]} · Уровень ${s.levels[id]}</button>`
  ).join('');
}

function placementChanged(plan: Placement | null, issue: string, following: boolean) {
  const bar = $('aside');
  const entering = bar.hidden && plan !== null;
  document.body.classList.toggle('editing', plan !== null);
  bar.hidden = plan === null;
  if (!plan) return;
  if (entering) openPage('home');
  $('#placing').textContent = K.buildings[plan.type];
  const confirm = $<HTMLButtonElement>('#confirm');
  confirm.textContent = plan.id === null ? 'Построить' : 'Переместить';
  confirm.disabled = Boolean(issue) || following;
  const message = issue || (following ? 'Щёлкните, чтобы выбрать место'
    : plan.id === null ? 'Выберите место на сетке' : 'Место выбрано');
  if ($('#status').textContent !== message) $('#status').textContent = message;
  if (entering) confirm.focus({ preventScroll: true });
}

const land = $('#land');
land.style.setProperty('--map-aspect', String(mapWidth / mapHeight));
const castle = new CastleScene($('main'), land, {
  state: () => s,
  inspect: id => openPage(String(id)),
  placementChanged,
  committed(isNew) {
    save();
    renderBuildingLinks();
    render();
    toast(isNew ? 'Строительство завершено' : 'Здание перемещено');
  },
  notify: toast,
});

$('#game-shell').hidden = false;
new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'land',
  width: mapWidth,
  height: mapHeight,
  scale: { mode: Phaser.Scale.FIT },
  backgroundColor: '#777842',
  banner: false,
  audio: { noAudio: true },
  input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } },
  scene: castle,
});

$('#confirm').addEventListener('click', () => castle.confirmPlacement());
$('#cancel').addEventListener('click', () => castle.cancelPlacement());
const arrows: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};
document.addEventListener('keydown', e => {
  if ($('aside').hidden) return;
  if (e.key === 'Escape') castle.cancelPlacement();
  const delta = arrows[e.key];
  if (delta) {
    e.preventDefault();
    castle.nudge(...delta);
  }
});

renderBuildingLinks();
update();
if (memoryOnly) toast('Сохранение недоступно в этом браузере');
if (unreadableSave) toast('Не удалось прочитать старое сохранение. Его копия осталась в браузере.');
setInterval(update, 1000);
window.addEventListener('pagehide', save);
