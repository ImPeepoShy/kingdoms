import Phaser from 'phaser';
import { CastleScene, buildingSprite } from './castle.ts';
import { WorldMap } from './world-map.ts';
import { hudIcon,hudMenu,HUD_RESOURCES } from './hud-art.ts';
import { barracksPanel, recruitmentLimit } from './barracks.ts';
import unitPortraits from '../assets/unit-portraits-fantasy.png';
import { mapWidth, mapHeight } from './projection.ts';
import { Kingdom as K, type Placement } from './rules.ts';
import { getInitialAccount, gameState, sendGameCommand, importGame, signOut, AccountError, type GameCommand, type GameSnapshot } from './account.ts';
import '../style.css';
import './hud.css';

function $<T extends Element = HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error('Missing element: ' + selector);
  return element;
}

const session = getInitialAccount();
let s = session.game;
let revision = session.revision;
let syncedAt = performance.now();
let page = 'home';
let selectedUnit = 0;
let recruitCount = 1;
const isBarracksPage = (id: string) => /^\d+$/.test(id) && s.sites[Number(id)]?.type === 4;
let timeout: ReturnType<typeof setTimeout>;
let polling = false;
let commandPending = false;
let connectionLost = false;
let leaving = false;
let settlementSleeping = false;

function acceptSnapshot(next: GameSnapshot) {
  if(next.user.id !== session.user.id || next.revision < revision) return;
  const changed=JSON.stringify(s.sites)!==JSON.stringify(next.game.sites) ||
    JSON.stringify(s.levels)!==JSON.stringify(next.game.levels);
  s=next.game;
  revision=next.revision;
  syncedAt=performance.now();
  connectionLost=false;
  if(changed) {
    renderBuildingLinks();
    castle.syncServerState();
  }
  render();
  if(next.message) toast(next.message);
}

function requestError(error: unknown, notify = true) {
  if(error instanceof AccountError && error.status===401) {
    leaving=true;
    location.reload();
    return;
  }
  if(notify || !connectionLost) toast(error instanceof AccountError ? error.message : 'Ошибка связи с сервером.');
  connectionLost=true;
  render();
}

async function command(action: GameCommand): Promise<GameSnapshot | null> {
  if(commandPending || leaving) { toast('Дождитесь ответа сервера.'); return null; }
  commandPending=true;
  try {
    const next=await sendGameCommand(action);
    acceptSnapshot(next);
    return next;
  } catch(error) {
    requestError(error);
    return null;
  } finally {commandPending=false;}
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
  if(!session.allowLegacyImport || commandPending || leaving) return;
  commandPending=true;
  try {
    const next=await importGame(await file.text());
    castle.cancelPlacement();
    acceptSnapshot(next);
    openPage('home');
    castle.centerCastle();
  } catch(error) {
    const status=document.querySelector('#save-message');
    if(status) status.textContent=error instanceof AccountError?error.message:'Не удалось загрузить сохранение.';
    if(error instanceof AccountError && error.status===401) requestError(error);
  } finally {commandPending=false;}
});

function toast(message: string){
  clearTimeout(timeout);
  $('#toast').textContent=message;
  timeout=setTimeout(()=>$('#toast').textContent='',3200);
}
const icon=(i: number)=>`<i style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></i>`;
$('nav.hud-nav').innerHTML=hudMenu();
$('.hud-profile-art').innerHTML=hudIcon('crest');
$('.hud-account-art').innerHTML=hudIcon('account');
$('.hud-help').innerHTML=hudIcon('help');
function setText(element:Element,value:string){
  if(element.textContent!==value)element.textContent=value;
}
function sprite(type: number,level=1){
  return `<div class="sprite building-art${type===3?' keep-art':''}" style="background-image:url('${buildingSprite(type,level).url}')"></div>`;
}
$('#stocks').innerHTML=K.resources.map((name,i)=>`<button type="button" class="hud-resource" data-open="stocks" title="${name}">${hudIcon(HUD_RESOURCES[i])}<span class="hud-resource-copy"><em>${name}</em><strong></strong><small></small></span></button>`).join('');
const goods=(values: number[],price=false)=>`<div class="goods">${values.map((n,i)=>n?`<span title="${K.resources[i]}" class="${price&&s.stock[i]<n?'red':''}">${icon(i)}${n}</span>`:'').join('')}</div>`;
const action=(text: string,type: string,i=0,disabled=false)=>`<button class="action" data-act="${type}" data-id="${i}" ${disabled?'disabled':''}>${text}</button>`;
const link=(text: string,id: string | number)=>`<button class="action" data-open="${id}">${text}</button>`;
const timer=()=>s.trip?Math.max(0,Math.ceil((s.trip.end-(s.at+Math.max(0,performance.now()-syncedAt)))/1000))+' с':'';
const signed=(n: number)=>n>0?'+'+n:String(n);
const army=()=>`<p>Воины <b>${K.troopCount(s)} / ${K.capacity(s)}</b> · Сила отряда <b>${K.power(s)}</b></p>
  <p>Атака <b>${K.unitSum(s,'attack')}</b> · Защита <b>${K.unitSum(s,'defense')}</b> · Содержание <b>${K.unitSum(s,'food')} зерна/мин</b></p>
  ${K.units.map((unit,i)=>`<div class="row">${unit.name}<b>${s.army[i]}</b></div>`).join('')}`;
function buildingEffect(type: number,level=1){
  if(type===4) return '+5 мест в отряде';
  if(type===5) return 'Жильё для жителей';
  return K.resources[type]+' +'+K.base[type]*level+'/мин';
}
function panel(){
  const q=K.quests[s.quest];
  switch(page){
    case 'build':return `<h2>Строительство</h2>Выберите здание и укажите место на карте.
      ${K.prices.map((price,t)=>price?`<button class="catalog" data-build="${t}" ${K.canBuild(s,t)?'':'disabled'}>
        ${sprite(t)}<div><b>${K.buildings[t]}</b><small>${K.size(t)} × ${K.size(t)} клетки · ${buildingEffect(t)}</small>
        ${s.storedBuildings[t]>0?`<small>В запасе: ${s.storedBuildings[t]} · Бесплатное размещение</small>`:goods(price,true)}</div><b>›</b></button>`:'').join('')}
      <small>Для переноса нажмите на здание и выберите «Переместить».</small>`;
    case 'hero':return `<div class="portrait">${icon(4)}</div><h2>Сэр Альрик</h2>
      Уровень ${s.level} · Опыт ${s.xp} / ${50*s.level}
      <p>Сила героя <b>${10*s.level}</b> · Побед <b>${s.wins.reduce((a,b)=>a+b)}</b></p>
      За каждый уровень герой получает 10 силы. Опыт дают победы в походах.${army()}${link('Выбрать поход','trips')}`;
    case 'army':return `<h2>Армия</h2>${army()}Нанимайте воинов за золото в казармах. Каждая казарма добавляет 5 мест.${link('К казармам',4)}`;
    case 'quests':return `<h2>Задания короны</h2>${K.quests.map(([name,done],i)=>`<div class="row ${i>s.quest?'dim':''}">${name}<b>${i<s.quest?'✓':i>s.quest?'—':done(s)?'Готово':'В работе'}</b></div>`).join('')}
      ${q?'<p>Награда за задание</p>'+goods([30,30,30,30])+(q[1](s)?action('Забрать награду','claim'):link('Перейти',['build',4,'trips',3,'trips','trips'][s.quest])):'<p>Все поручения короны выполнены!</p>'}`;
    case 'stocks':return `<h2>Ресурсы</h2>${K.resources.map((n,i)=>`<div class="row">${icon(i)} ${n} · ${K.buildings[i]}<b>${signed(K.rates(s)[i])}/мин</b></div>`).join('')}
      <p>Фермы дают ${K.production(s)[2]} зерна в минуту. Армия расходует ${K.unitSum(s,'food')}.</p>
      <p>В отсутствие правителя производство и содержание армии учитываются за период до 8 часов.</p>`;
    case 'account':return `<h2>Учётная запись</h2><p>Ваше владение: <b>${session.user.username}</b></p><p>Прогресс, ресурсы и игровые действия сохраняются на сервере.</p><button class="action" data-account-logout="true">Выйти из аккаунта</button><small>После выхода можно войти под другим логином.</small>`;
    case 'help':return `<h2>Земли короны</h2>Стройте дома и производственные здания. Замок приносит золото, его можно улучшить до II уровня.
      <p>Нанимайте воинов за золото в казармах. Солдаты едят зерно каждую минуту. Сила отряда складывается из силы героя, атаки воинов и половины их защиты. Потери в походе указаны заранее.</p>
      <p>Тяните карту левой кнопкой мыши. Колёсико меняет масштаб вокруг курсора. Кнопка «Замок» вернёт вид к замку.</p>
      <p>Нажмите на здание и выберите «Переместить». Постройка будет следовать за курсором. Щёлкните по свободной клетке и подтвердите перенос. Во время выбора места карту можно тянуть мышью.</p>
      <small>Прогресс и игровые действия сохраняются на сервере · ${connectionLost?'Связь с сервером прервана':'Учетная запись активна'}</small>${link('К заданиям','quests')}
      <article><h3>Сохранение</h3>
        <button class="action" data-save="export">Скачать сохранение</button>
        ${session.allowLegacyImport?'<button class="action move" data-save="import">Загрузить локальное сохранение</button><small>Это заменит владение в текущем аккаунте.</small>':'<small>Импорт локальных сохранений на публичном сервере недоступен.</small>'}
        <small id="save-message" role="status"></small>
      </article>`;
    case 'trips': {
      const report=s.report === null ? null : K.missions[s.report];
      return `<h2>Походы</h2>${army()}${s.trip?'<p>В пути · '+K.missions[s.trip.id].name+' · '+timer()+'</p>':report?'<p>Победа · '+report.name+'<br>Добыча получена · +'+report.xp+' опыта · Потери '+report.loss+'</p>':''}
      ${K.missions.map((m,i)=>{
        const ready=K.power(s)>=m.power&&K.troopCount(s)>=m.loss;
        return `<article><b>${m.name}</b> · ${m.time} с<br>Сила ${m.power} · Потери ${m.loss} · +${m.xp} опыта${goods(m.loot)}
        ${action(s.trip?'Отряд в походе':ready?'Отправить отряд':'Усильте отряд','go',i,!!s.trip||!ready)}</article>`;
      }).join('')}`;
    }
    default:{
      const i=Number(page), l=s.levels[i];
      const t=s.sites[i].type;
      if(t===4) return barracksPanel(s,i,selectedUnit,recruitCount,unitPortraits,icon(3),icon(2));
      const enough=K.afford(s,K.keepUpgrade);
      const upgrade=t===3&&l===1?`<article><b>Замок II уровня</b><p>Каменный цоколь · Золото +${K.base[3]} в минуту</p>
        ${goods(K.keepUpgrade,true)}${action(enough?'Улучшить до II уровня':'Не хватает ресурсов','upgrade',i,!enough)}</article>`:'';
      return `<h2>${K.buildings[t]}</h2>${t===3?`Уровень ${l} из 2 · `:''}${buildingEffect(t,l)}
        ${upgrade}<button class="action move" data-move="${i}">Переместить</button>`;
    }
  }
}
let lastPanel = '';
function render(){
  dialog.classList.toggle('barracks-dialog', isBarracksPage(page));
  setText($('#account-name'),session.user.username);
  $('#account-menu').dataset.offline=String(connectionLost);
  setText($('#level'),'Уровень '+s.level);
  $<HTMLProgressElement>('#xp').max=50*s.level;
  $<HTMLProgressElement>('#xp').value=s.xp;
  document.querySelectorAll('#stocks button').forEach((el,i)=>{
    setText(el.querySelector('strong')!,Math.floor(s.stock[i]).toLocaleString('ru'));
    const rate=K.rates(s)[i];
    setText(el.querySelector('small')!,signed(rate)+'/мин');
    el.querySelector('small')!.classList.toggle('red',rate<0);
  });
  setText($('.hud-keep-tier'),s.levels[3]===2?'II':'I');

  const q=K.quests[s.quest];
  const task=s.trip?K.missions[s.trip.id].name+' · '+timer():q?
    (q[1](s)?'Заберите награду':q[0]):'Все задания выполнены';
  const hint=$('#hint'),hintIcon=$('.hud-quest-art');
  const mode=s.trip?'trips':'quests';
  if(hint.dataset.open!==mode||!hintIcon.firstChild)hintIcon.innerHTML=hudIcon(mode);
  setText($('#hint-status'),s.trip?'Отряд в походе':'Задания короны');
  setText($('#hint-task'),task);
  hint.dataset.open=mode;
  const questReady=Boolean(q&&q[1](s));
  hint.dataset.complete=String(questReady&&!s.trip);
  $<HTMLElement>('.hud-quest-dot').hidden=!questReady;
  document.querySelectorAll<HTMLButtonElement>('nav.hud-nav button').forEach(el=>{
    const active=el.dataset.open===page;
    el.classList.toggle('active',active);
    if(active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  });
  if(page!=='home' && page!=='world'){
    const html=panel();
    if(html!==lastPanel) $('dialog section').innerHTML=html;
    lastPanel=html;
  }
}
const dialog = $<HTMLDialogElement>('dialog');
function openPage(id: string){
  const wasWorld=page==='world';
  if(id==='world') {
    if(wasWorld)return;
    page='world';
    dialog.close();
    settlementSleeping=castle.sleepForWorld();
    viewport.hidden=true;
    document.body.classList.add('world-view');
    worldMap.show();
    render();
    return;
  }
  if(wasWorld){
    worldMap.hide();
    viewport.hidden=false;
    document.body.classList.remove('world-view');
    if(settlementSleeping){castle.scene.wake('castle');settlementSleeping=false;}
    if(id==='home')requestAnimationFrame(()=>castle.centerCastle());
  }
  if(id!==page && isBarracksPage(id)) recruitCount=1;
  page=id;
  render();
  if(id==='home'){ dialog.close(); return; }
  dialog.showModal();
  dialog.scrollTop=0;
}
dialog.oncancel=()=>{page='home'; render();};
document.addEventListener('click',async e=>{
  if(e.target===dialog) return openPage('home');
  if (!(e.target instanceof Element)) return;
  const btn=e.target.closest('button');
  if(!btn || document.body.classList.contains('editing')) return;
  const {open,act,id,build,move,save: saveAction,unitSelect,recruitQty,recruitBatch: batch,accountLogout}=btn.dataset;
  if(accountLogout) {
    if(commandPending||leaving) return;
    leaving=true;
    try { await signOut(); location.reload(); }
    catch(error) {leaving=false;requestError(error);}
    return;
  }
  if(leaving) return;
  if (unitSelect !== undefined || recruitQty !== undefined || batch !== undefined) {
    if (!isBarracksPage(page)) return;
    const siteId=Number(page);
    if (unitSelect !== undefined) {
      const unit=Number(unitSelect);
      if (K.units[unit]) { selectedUnit=unit; recruitCount=1; }
    } else if (recruitQty !== undefined) {
      const limit=recruitmentLimit(s,selectedUnit,siteId);
      recruitCount=recruitQty==='max'?Math.max(1,limit):Math.max(1,Math.min(limit,recruitCount+Number(recruitQty)));
    } else if (batch !== undefined) {
      const unit=Number(batch);
      const count=Math.min(recruitCount,recruitmentLimit(s,unit,siteId));
      if(count<1) { toast(K.recruitIssue(s,unit,siteId)||'Найм недоступен.'); return; }
      const result=await command({kind:'recruit',unitId:unit,siteId,count});
      if(result?.ok) recruitCount=1;
    }
    render();
    return;
  }
  if (build !== undefined) {
    castle.startBuild(Number(build));
    return;
  }
  if (move !== undefined) {
    castle.startMove(Number(move));
    return;
  }
  if (saveAction === 'export') exportSave();
  if (saveAction === 'import' && session.allowLegacyImport && !commandPending && !leaving) saveFile.click();
  if(open){
    if(open==='home'&&!dialog.open&&page!=='world') castle.centerCastle();
    openPage(open);
  }else if(act){
    if(act!=='go'&&act!=='upgrade'&&act!=='claim') return;
    const result=await command({kind:'act',action:act,id:Number(id)});
    if(result?.ok&&(act==='go'||act==='upgrade')) openPage('home');
    else render();
  }
});
async function update(){
  if(polling||commandPending||leaving||document.hidden) return;
  polling=true;
  try { acceptSnapshot(await gameState()); }
  catch(error) { requestError(error,false); }
  finally {polling=false;}
}
function renderBuildingLinks() {
  $('#building-links').innerHTML = s.sites.map((plot, id) =>
    `<button data-open="${id}">${K.buildings[plot.type]}${plot.type===3?' · Уровень '+s.levels[id]:''}</button>`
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
const viewport = $('main');
land.style.setProperty('--map-aspect', String(mapWidth / mapHeight));
const castle = new CastleScene(viewport, land, {
  state: () => s,
  inspect: id => openPage(String(id)),
  placementChanged,
  async place(plan) {
    const result=await command({kind:'place',plan});
    return result?.ok===true;
  },
  committed() {
    renderBuildingLinks();
    render();
  },
  notify: toast,
});

const worldMap = new WorldMap($('#world-shell'), {
  onHome: () => openPage('home'),
  onTrips: missionId => {
    openPage('trips');
    document.querySelector(`dialog [data-act="go"][data-id="${missionId}"]`)?.closest('article')?.scrollIntoView({block:'nearest'});
  },
  onError: error => requestError(error,false),
});

$('#game-shell').hidden = false;
new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'land',
  width: viewport.clientWidth,
  height: viewport.clientHeight,
  scale: { mode: Phaser.Scale.NONE },
  fps: { limit: 30 },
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
  if(page==='world' && e.key==='Escape'){openPage('home');return;}
  if ($('aside').hidden) return;
  if (e.key === 'Escape') castle.cancelPlacement();
  const delta = arrows[e.key];
  if (delta) {
    e.preventDefault();
    castle.nudge(...delta);
  }
});

renderBuildingLinks();
render();
if(session.message) toast(session.message);
setInterval(update, 1500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void update();});
