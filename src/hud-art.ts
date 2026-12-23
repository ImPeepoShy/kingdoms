/** Original, compact illustrated icons for the Eldholm settlement HUD.
 * Each silhouette is drawn for a 36–54 pixel display: no tiny photographic detail. */
const ink='#4c3526';
const shadow='<ellipse cx="33" cy="55" rx="26" ry="6" fill="#261b15" opacity=".34"/>';
const outline=`stroke="${ink}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"`;
const gold='#eac776',darkGold='#94602f',light='#f9e3a8',teal='#36786c';
const icons={
  wood:`
    ${shadow}
    <path d="M7 39 36 17 51 24 24 49Z" fill="#a76b3d" ${outline}/>
    <path d="m7 39 29-22 8 4-28 22z" fill="#c68e4e"/>
    <path d="m12 35 24-16m-17 20 25-18m-15 24 20-16" stroke="#794827" stroke-width="2" stroke-linecap="round"/>
    <path d="M7 39q6-5 12 1t5 9q-5 6-12 0T7 39Z" fill="#e1af68" ${outline}/>
    <path d="m11 40 6 1 4 5-4 3-5-3z" fill="none" stroke="#9e6738" stroke-width="1.3"/>
    <path d="M18 45 45 27 57 33 31 53Z" fill="#9d6438" ${outline}/>
    <path d="m18 45 27-18 7 3-26 20z" fill="#c68b4c"/>
    <path d="m23 44 24-15m-17 19 24-15" stroke="#71482a" stroke-width="1.7"/>
    <path d="M17 46q7-5 13 1t1 7q-6 6-13 0t-1-8Z" fill="#e5b46d" ${outline}/>
    <path d="m21 47 5 1 3 4-4 3-5-4z" fill="none" stroke="#9c6534" stroke-width="1.3"/>
    <path d="M35 42 39 37 43 40 47 39 49 43 41 47Z" fill="#77934c" stroke="#4d6634" stroke-width="1.3"/>
  `,
  stone:`
    ${shadow}
    <path d="M9 35 13 18 30 9 44 19 48 36 31 47Z" fill="#8f9a89" ${outline}/>
    <path d="m13 18 17-9 14 10-19 9z" fill="#d2cdad"/>
    <path d="m25 28 19-9 4 17-17 11z" fill="#68796c"/>
    <path d="m14 21 9 5-7 11 15 10" fill="none" stroke="#68796b" stroke-width="1.6"/>
    <path d="m26 13 8 2-4 5-10 3" fill="none" stroke="#e9ddbd" stroke-width="1.4"/>
    <path d="M4 48 12 36 26 33 34 44 26 56 10 54Z" fill="#a6ac91" ${outline}/>
    <path d="m12 36 14-3 8 11-16 2z" fill="#d2d2b2"/>
    <path d="m18 46 16-2-8 12-16-2z" fill="#777e69"/>
    <path d="m35 49 8-13 12 1 6 11-12 10-13-3z" fill="#a4aa90" ${outline}/>
    <path d="m43 36 12 1 6 11-14-2z" fill="#dbd6b7"/>
    <path d="m47 46 14 2-12 10-13-3z" fill="#6d806e"/>
  `,
  grain:`
    ${shadow}
    <path d="M29 56 14 11M32 55 31 4M36 55 49 10M32 51 53 24M30 50 9 26" stroke="#74502b" stroke-width="3" stroke-linecap="round"/>
    <g fill="#e6b950" ${outline}>
    <path d="M14 12q-10-9-9-2 0 8 10 12Z"/><path d="M16 19q8-11 12-3 1 7-10 14Z"/>
    <path d="M22 30q-13-13-16-7-2 6 17 17Z"/><path d="M25 35q5-13 10-7 3 8-8 16Z"/>
    <path d="M31 4q-7 10 1 15 7-8-1-15Z"/><path d="M30 17q-13-8-13-1 0 7 14 10Z"/>
    <path d="M33 25q12-12 13-3 0 8-13 12Z"/>
    <path d="M48 9q-4 9 2 14 10-9-2-14Z"/><path d="M46 21q-12-5-10 2 3 7 8 8Z"/>
    <path d="M42 35q13-12 15-4 0 7-17 12Z"/>
    <path d="M53 24q10-6 9 1-3 7-13 10Z"/>
    </g>
    <path d="m23 45 18-3-1 9-17 2Z" fill="#bc7140" ${outline}/>
    <path d="m24 48 17-2" stroke="#efbc66" stroke-width="1.5"/>
  `,
  gold:`
    ${shadow}
    <g ${outline}>
    <path d="M7 42v8q1 7 17 7t18-7v-8" fill="#ab7030"/>
    <ellipse cx="24" cy="42" rx="17" ry="8" fill="#edc05b"/>
    <path d="M12 32v9q0 7 17 7t17-7v-9" fill="#b27932"/>
    <ellipse cx="29" cy="32" rx="17" ry="8" fill="#e9b34d"/>
    <path d="M21 22v9q1 7 15 7t16-7v-9" fill="#b77c33"/>
    <ellipse cx="36" cy="22" rx="16" ry="8" fill="#f3cf70"/>
    <ellipse cx="36" cy="22" rx="11" ry="5" fill="#dbab4d" stroke="#9e652e"/>
    <path d="m29 22 7-4 7 4-7 4Z" fill="#ffe59a"/>
    <circle cx="49" cy="43" r="13" fill="#b47b34"/><circle cx="47" cy="41" r="12" fill="#f0c85e"/>
    <circle cx="47" cy="41" r="8" fill="#dca84a" stroke="#9b682f"/>
    <path d="m43 44 4-9 4 9-4-2Z" fill="#ffe8a0"/>
    </g><path d="M16 36v5m6-2v5m-8 4v5m9-3v5m8-3v5" stroke="#f0c46b" stroke-width="1.3"/>
  `,
  castle:`
    ${shadow}
    <path d="M6 48 32 34 58 48 32 60Z" fill="#8c7d54" ${outline}/>
    <path d="M12 40 12 23 22 18 32 24 32 49 22 55 12 49Z" fill="#d3c49e" ${outline}/>
    <path d="m22 28 10-4v25l-10 6z" fill="#9a9277"/>
    <path d="M9 23 22 8 35 23 22 29Z" fill="#4a9687" ${outline}/><path d="m22 8 13 15-13 6z" fill="#26594f"/>
    <path d="M30 33 30 16 41 11 52 16 52 43 41 49 30 43Z" fill="#c6ba96" ${outline}/>
    <path d="m41 21 11-5v27l-11 6z" fill="#867f65"/>
    <path d="M27 16 41 1 55 16 41 23Z" fill="#58a092" ${outline}/><path d="m41 1 14 15-14 7z" fill="#33695b"/>
    <path d="M29 51 29 39 43 32 55 39 55 52 42 59Z" fill="#cebe91" ${outline}/>
    <path d="M26 39 43 23 58 39 43 47Z" fill="#3e8478" ${outline}/>
    <path d="m43 23 15 16-15 8z" fill="#275b52"/>
    <path d="M17 35v7m9-7v7m10-21v6m12-2v6m-12 17v4" stroke="#5d5541" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M40 57v-6q3-5 6-2v5z" fill="#493b2c"/>
    <path d="M41 3v-3m1 2 13 3-13 5Z" fill="#e9bd64" stroke="#725332" stroke-width="1.2"/>
  `,
  world:`
    ${shadow}
    <path d="M8 16 23 10 39 15 54 8 57 46 41 54 25 48 10 55Z" fill="#d6b47a" ${outline}/>
    <path d="m8 16 15-6 2 38-15 7z" fill="#f1d59a"/>
    <path d="m39 15 15-7 3 38-16 8z" fill="#f0ce88"/>
    <path d="M23 10 25 48m14-33 2 39" stroke="#a27a45" stroke-width="1.5"/>
    <path d="m12 40 13-11 8 5 10-16 11 4" stroke="#4b8d83" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="m14 24 5-9 5 6m14 23 8-12 8 13" fill="#8c9a6a" stroke="#6b7953" stroke-width="1.4"/>
    <path d="M13 44 26 39 34 44" fill="none" stroke="#99683d" stroke-width="1.4" stroke-dasharray="3 2"/>
    <circle cx="39" cy="23" r="5" fill="#9c4734" stroke="#633728" stroke-width="1.2"/>
    <path d="m39 20 2 3-2 3-2-3Z" fill="#f4d28a"/>
    <path d="M8 16Q3 13 4 19l2 31q2 5 4 5M54 8q5-2 6 2l2 31q0 5-5 5" fill="#c3a06b" ${outline}/>
  `,
  build:`
    ${shadow}
    <path d="M11 45 33 24 39 30 17 55 9 56Z" fill="#81512c" ${outline}/>
    <path d="M14 47 34 28 37 31 17 53Z" fill="#c18a4d"/>
    <path d="m23 22 7-8 2-5 14-1 12 10-5 8-12-4-5 9Z" fill="#a8ab91" ${outline}/>
    <path d="m30 14 2-5 14-1 12 10-7 1-14-8z" fill="#e0d9ba"/>
    <path d="m31 22 9-4 13 8-12-4-5 9z" fill="#6b7770"/>
    <path d="M35 45 50 38 59 43 59 51 44 58 35 52Z" fill="#b88c57" ${outline}/>
    <path d="m35 45 15-7 9 5-15 7z" fill="#e1b979"/>
    <path d="m44 50 15-7v8l-15 7z" fill="#967046"/>
    <path d="m19 39 6 5-4 5-6-5" fill="#dcbb75" ${outline}/>
  `,
  hero:`
    ${shadow}
    <path d="M13 49 15 35 22 30 42 30 51 38 53 50 32 60Z" fill="#36786c" ${outline}/>
    <path d="m13 49 11-8 8 9 10-9 11 9-21 10z" fill="#24584f"/>
    <path d="M19 30V19q0-12 13-15 13 3 13 15v20l-13 9-13-9Z" fill="#b5b39a" ${outline}/>
    <path d="M19 19q0-12 13-15v18L19 28Z" fill="#e0d9b8"/>
    <path d="m32 4 13 15v20l-13 9V22z" fill="#7f8b82"/>
    <path d="M19 22 32 26 45 22 43 31 35 29v15l-6-3V29l-8 2Z" fill="#4c5752" ${outline}/>
    <path d="m22 24 7 2m6 0 7-2" stroke="#f3cf72" stroke-width="1.5"/>
    <path d="m27 6 5-5 5 5-5 14Z" fill="#d3a956" stroke="#8c6637" stroke-width="1"/>
    <path d="M17 46 24 43 29 50 22 55Z" fill="#e1b75f" ${outline}/>
  `,
  army:`
    ${shadow}
    <path d="M12 50 45 8 51 4 49 15 18 54Z" fill="#c9d0bb" ${outline}/>
    <path d="m18 49 30-42-5 13-22 32Z" fill="#748a85"/>
    <path d="m10 41 13 9m-11 6 6 4" stroke="#b48642" stroke-width="5" stroke-linecap="round"/>
    <path d="M47 50 14 8 9 4 10 15 41 54Z" fill="#d9d4b8" ${outline}/>
    <path d="m41 49-30-42 5 13 22 32z" fill="#82908b"/>
    <path d="m53 42-13 9m10 5-6 4" stroke="#b48642" stroke-width="5" stroke-linecap="round"/>
    <path d="M18 26 32 20 46 26v14q-1 12-14 21-14-9-14-21Z" fill="#9f583b" ${outline}/>
    <path d="M22 28 32 24 42 28v12q-1 10-10 16-11-7-10-16Z" fill="#36786c" stroke="#efc775" stroke-width="1.8"/>
    <path d="m32 30 3 8 6 2-6 3-3 8-3-8-6-3 6-2z" fill="#f2d383"/>
  `,
  trips:`
    ${shadow}
    <path d="M17 7 22 7 22 55 17 59Z" fill="#957244" ${outline}/>
    <path d="M20 5 23 8 20 12 17 8Z" fill="#e7ba62" ${outline}/>
    <path d="M22 10 49 8 60 17 52 28 59 36 33 40 22 34Z" fill="#a4533a" ${outline}/>
    <path d="M22 10 49 8 60 17 44 16 31 22 22 20Z" fill="#ce8154"/>
    <path d="m22 34 11 6 26-4-7-8-11 3-12-5Z" fill="#7e3e32"/>
    <path d="m32 18 7 2 6-3-2 7 5 5-8-1-5 5-1-7-7-3Z" fill="#f2d17e" stroke="#a67439" stroke-width="1.2"/>
    <path d="M8 54 21 47 35 53 24 60Z" fill="#a39365" ${outline}/>
    <path d="m21 47 14 6-11 7-8-5z" fill="#d5c398"/>
  `,
  quests:`
    ${shadow}
    <path d="M17 12 51 11 48 45 16 49Z" fill="#ecd09a" ${outline}/>
    <path d="m17 12 34-1-2 9-31 1Z" fill="#f8e3b2"/>
    <path d="m19 34 29-2-1 13-31 4Z" fill="#c6a670"/>
    <path d="M15 12q-5-7 2-10l34 1q8 4 1 10Z" fill="#dcb477" ${outline}/>
    <path d="M16 8q3-5 6-2m8 17 13-1m-21 8 21-2m-21 7 14-1" stroke="#9c7445" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M15 43q-9-4-11 3 0 7 10 8l33-3q5-7-1-9Z" fill="#d8ae6f" ${outline}/>
    <path d="m37 43 1 15 5-3 4 4 3-15" fill="#b34f39" ${outline}/>
    <circle cx="44" cy="40" r="9" fill="#a44834" ${outline}/><circle cx="44" cy="40" r="5" fill="#d1784b" stroke="#7f3e2e"/>
    <path d="m44 36 3 6-6 1Z" fill="#efd29a"/>
  `,
  crest:`
    <path d="M17 43Q1 35 8 18l7 6-4 6 8 2-4 6 9 3M47 43Q63 35 56 18l-7 6 4 6-8 2 4 6-9 3" fill="#a48343" stroke="#62492b" stroke-width="1.5"/>
    <path d="M14 12 32 7 50 12v23Q49 50 32 60 15 50 14 35Z" fill="#b48948" ${outline}/>
    <path d="M19 16 32 12 45 16v19q-1 11-13 20-13-9-13-20Z" fill="#36786c" stroke="#f1d58a" stroke-width="1.7"/>
    <path d="m32 13 13 3v19q-1 11-13 20z" fill="#26564c"/>
    <path d="m23 26 4 5 5-9 5 9 4-5-2 14H25Z" fill="#edc569" ${outline}/>
    <path d="m26 36 12 0" stroke="#fff1b1" stroke-width="1.5"/>
    <path d="M28 43 32 40 36 43 32 48Z" fill="#e6bd67"/>
    <path d="m20 6 5 4 7-9 7 9 5-4-3 13-9-3-9 3Z" fill="#f0ca70" ${outline}/>
    <path d="m26 12 6-5 6 5" fill="none" stroke="#fff1b0" stroke-width="1.2"/>
  `,
  account:`
    ${shadow}
    <circle cx="32" cy="20" r="12" fill="#d5ad72" ${outline}/><path d="M24 13q7-8 15 0l3 8-5-3-2 4-11-5Z" fill="#795236" ${outline}/>
    <path d="M10 50v-7q4-14 22-14t22 14v7L32 57Z" fill="#39796d" ${outline}/>
    <path d="m21 32 11 10 11-10-5 18-6 7-6-7z" fill="#c7a364" ${outline}/>
  `,
  help:`
    ${shadow}
    <path d="M13 15 32 7 51 15v29L32 57 13 44Z" fill="#a88a50" ${outline}/>
    <path d="M18 18 32 12 46 18v23L32 51 18 41Z" fill="#36786c" stroke="#f0d48a" stroke-width="1.6"/>
    <path d="M26 23q-1-6 6-6 8 1 8 8-1 5-6 7-2 2-2 5" fill="none" stroke="#f8df98" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="32" cy="43" r="2.8" fill="#f8df98"/>
  `,
} as const;
export type HudIconName=keyof typeof icons;
export function hudIcon(name:HudIconName){
  return `<svg class="hud-icon hud-icon--${name}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${icons[name]}</svg>`;
}
export const HUD_RESOURCES=['wood','stone','grain','gold'] as const;
export const HUD_MENU=[
  {id:'home',label:'Замок',icon:'castle'},
  {id:'world',label:'Мир',icon:'world'},
  {id:'build',label:'Строить',icon:'build'},
  {id:'hero',label:'Герой',icon:'hero'},
  {id:'army',label:'Армия',icon:'army'},
  {id:'trips',label:'Походы',icon:'trips'},
  {id:'quests',label:'Задания',icon:'quests'},
] as const;
export function hudMenu(){
  return HUD_MENU.map(({id,label,icon})=>`<button type="button" class="hud-nav-button" data-open="${id}" title="${label}"><span class="hud-nav-art">${hudIcon(icon)}${id==='home'?'<span class="hud-keep-tier">I</span>':''}${id==='quests'?'<span class="hud-quest-dot" hidden>!</span>':''}</span><span class="hud-nav-name">${label}</span></button>`).join('');
}
