import { Kingdom as K, type GameState } from './rules.ts';

const roles = [
  { title: 'Ударный боец', description: 'Воин с длинным копьём. Его главное преимущество — высокая атака.' },
  { title: 'Защитник строя', description: 'Закалённый воин с круглым щитом. Высокая защита укрепляет отряд.' },
];

const format = (n: number) => Math.floor(n).toLocaleString('ru-RU');

/** Calculate available recruits using the same gold, capacity and grain rules as single hire. */
export function recruitmentLimit(s: GameState, unitId: number, siteId: number): number {
  const unit = K.units[unitId];
  if (!unit || K.recruitIssue(s, unitId, siteId)) return 0;
  let max = Math.min(K.capacity(s) - K.troopCount(s), Math.floor(s.stock[3] / unit.gold));
  if (s.stock[2] === 0 && unit.food > 0) {
    max = Math.min(max, Math.floor(K.rates(s)[2] / unit.food));
  }
  return Math.max(0, max);
}

/** Batch hire is just a series of existing single-unit hires; no new balance rules. */
export function recruitBatch(s: GameState, unitId: number, siteId: number, count: number, now: number): number {
  if (!Number.isSafeInteger(count) || count < 1) return 0;
  K.tick(s, now);
  const limit = Math.min(count, recruitmentLimit(s, unitId, siteId));
  let hired = 0;
  while (hired < limit && !K.recruitIssue(s, unitId, siteId)) {
    K.act(s, 'hire', unitId, now, siteId);
    hired++;
  }
  return hired;
}

export function barracksPanel(s: GameState, siteId: number, selected: number, requested: number, portraitUrl: string, goldIcon: string, grainIcon: string): string {
  const unitId = K.units[selected] ? selected : 0;
  const unit = K.units[unitId];
  const role = roles[unitId];
  const limit = recruitmentLimit(s, unitId, siteId);
  const count = limit ? Math.min(limit, Math.max(1, requested)) : 0;
  const army = K.troopCount(s);
  const capacity = K.capacity(s);
  const fill = capacity ? Math.min(100, 100 * army / capacity) : 0;
  const issue = K.recruitIssue(s, unitId, siteId);
  return `<div class="barracks-window" style="--unit-portraits:url('${portraitUrl}')">
    <div class="barracks-banner">
      <span class="barracks-emblem" aria-hidden="true"></span>
      <div class="barracks-banner-title">
        <span class="barracks-eyebrow">Войска Эльдхольма</span>
        <h2>Казарма</h2>
        <span class="barracks-banner-subtitle">Набор королевской дружины</span>
      </div>
      <span class="barracks-level">Уровень ${s.levels[siteId]}</span>
    </div>
    <div class="barracks-summary">
      <div class="barracks-summary-stat barracks-capacity">
        <small>Численность отряда</small><strong>${army}<span> / ${capacity}</span></strong>
        <div class="barracks-capacity-meter" role="progressbar" aria-label="Заполненность отряда" aria-valuenow="${army}" aria-valuemin="0" aria-valuemax="${capacity}"><span style="width:${fill}%"></span></div>
      </div>
      <div class="barracks-summary-stat"><small>Боевая сила</small><strong>${K.power(s)}</strong><span>Атака ${K.unitSum(s,'attack')} · Защита ${K.unitSum(s,'defense')}</span></div>
      <div class="barracks-summary-stat"><small>Казна</small><strong>${goldIcon}${format(s.stock[3])}</strong><span>Золото в наличии</span></div>
    </div>
    <div class="barracks-workbench">
      <div class="barracks-roster">
        <div class="barracks-section-label">Выберите воина <span>Доступно: ${K.units.length}</span></div>
        <div class="barracks-unit-list">
          ${K.units.map((entry,i)=>`<button type="button" class="barracks-unit-card ${i===0?'unit-spear':'unit-shield'}${i===unitId?' is-selected':''}" data-unit-select="${i}" aria-pressed="${i===unitId}" aria-label="${entry.name}, ${entry.gold} золота">
            <span class="barracks-unit-art" style="--unit-position:${i * 100}%" aria-hidden="true">
              <span class="barracks-unit-count">В отряде: <b>${s.army[i]}</b></span>
            </span>
            <span class="barracks-unit-caption"><b>${entry.name}</b><small>${roles[i].title}</small>
              <span class="barracks-unit-price">${goldIcon}${entry.gold}<span> за бойца</span></span>
            </span>
          </button>`).join('')}
        </div>
      </div>
      <div class="barracks-order">
        <div class="barracks-section-label">Характеристики</div>
        <div class="barracks-order-title"><h3>${unit.name}</h3><span>${role.title}</span></div>
        <p class="barracks-description">${role.description}</p>
        <div class="barracks-stats">
          <div><span aria-hidden="true">⚔</span><strong>${unit.attack}</strong><small>Атака</small></div>
          <div><span aria-hidden="true">⛨</span><strong>${unit.defense}</strong><small>Защита</small></div>
          <div><span aria-hidden="true">${grainIcon}</span><strong>${unit.food}</strong><small>Зерно/мин</small></div>
        </div>
        <div class="barracks-quantity-label"><b>Количество</b><span>Доступно к найму: ${limit}</span></div>
        <div class="barracks-quantity">
          <button type="button" data-recruit-qty="-1" aria-label="Уменьшить количество" ${count<=1?'disabled':''}>−</button>
          <output aria-live="polite">${count}</output>
          <button type="button" data-recruit-qty="1" aria-label="Увеличить количество" ${count>=limit?'disabled':''}>+</button>
          <button type="button" data-recruit-qty="max" ${count>=limit?'disabled':''}>Макс.</button>
        </div>
        <div class="barracks-totals">
          <span>Стоимость <b>${goldIcon}${format(unit.gold * count)}</b></span>
          <span>Содержание <b>${grainIcon}${unit.food * count}/мин</b></span>
        </div>
        <button type="button" class="barracks-hire" data-recruit-batch="${unitId}" ${count===0?'disabled':''}>${count===0?(issue||'Найм недоступен'):count===1?'Нанять воина':'Нанять ×'+count}</button>
      </div>
    </div>
    <div class="barracks-bottom"><span>Каждая казарма добавляет 5 мест в отряде.</span><button type="button" class="barracks-move" data-move="${siteId}">Переместить казарму</button></div>
  </div>`;
}
