/** Original miniatures for the strategic layer; deliberately lit from upper left.
 * The SVGs share a ground anchor, palette and silhouette language. */
const tower=(x:number,y:number,scale:number,roof=true)=>`<g transform="translate(${x} ${y}) scale(${scale})">
 <path d="M-10-25 0-30 11-25 11-5 0 1-10-5Z" fill="#c6bc94" stroke="#675f47" stroke-width="1"/>
 <path d="M0-20 11-25 11-5 0 1Z" fill="#999576" stroke="#706a50" stroke-width=".8"/>
 <path d="m-9-24 9 5 10-5M-9-15l8 5m2-1 9-5M-9-7l5 3" fill="none" stroke="#827b60" stroke-width=".75"/>
 <path d="M-7-17v5m4-8v5m9-2v5" stroke="#494f43" stroke-width="1.8" stroke-linecap="round"/>
 ${roof?`<path d="M-14-26 0-45 15-26 0-18Z" class="roof" stroke="#354d42" stroke-width="1"/>
 <path d="m0-45 15 19-15 8Z" class="roof-shadow"/>
 <path d="m-10-28 10-13 9 13M-7-24l7-10 6 10" stroke="#d7d79b" stroke-opacity=".54" stroke-width="1" fill="none"/>
 <path d="M0-45v-7" stroke="#6b4c32" stroke-width="1.3"/><path d="M1-52 11-49 1-45Z" class="flag" stroke="#775638" stroke-width=".7"/>`:
 `<path d="M-12-25-12-31-8-29-8-25-4-23-4-28 0-26 0-20 4-23 4-28 8-30 8-25 12-27 12-21 0-15Z" fill="#aeab86" stroke="#64634c" stroke-width="1"/>`}
 </g>`;
const wall=(x:number,y:number)=>`<g transform="translate(${x} ${y})"><path d="M-18-9 0-18 17-9 0 1Z" fill="#d0c29a" stroke="#77664d"/><path d="M-18-9 0 1V9l-18-9Z" fill="#a69b79" stroke="#77664d"/><path d="M0 1 17-9v9L0 9Z" fill="#858466" stroke="#645b45"/><path d="m-13-6 4 2m4 2 4 2m6-2 4-2m4-2 3-2" stroke="#736e55" stroke-width="1.3"/></g>`;
export const castleArt=`<svg viewBox="0 0 88 86" aria-hidden="true">
 <ellipse cx="46" cy="72" rx="36" ry="9" fill="#375638" opacity=".43"/>
 <path d="M6 62 44 43 82 62 45 82Z" fill="#5b7444" stroke="#5d6940"/>
 <path d="M12 61 44 45 76 61 45 77Z" fill="#b5ac78" stroke="#6b7950" stroke-width="1"/>
 ${wall(44,55)}${tower(44,45,1.08)}${tower(21,62,.85)}${tower(66,62,.85)}
 <path d="M23 60 43 70 65 60 65 67 43 78 23 67Z" fill="#a4a17c" stroke="#6d684e"/>
 <path d="M23 60 23 56 28 59 28 62 33 65 33 61 38 63 38 68 43 70 48 67 48 63 53 60 53 65 58 62 58 58 63 55 65 60 43 72Z" fill="#c6bd90" stroke="#786e4f" stroke-width=".8"/>
 <path d="M39 75v-7q4-6 8-2v5l-4 3Z" fill="#4a4838"/>
 ${tower(44,75,.7)}
 </svg>`;
const camp=`<svg viewBox="0 0 76 76" aria-hidden="true">
 <ellipse cx="39" cy="66" rx="29" ry="7" fill="#4e6636" opacity=".53"/>
 <path d="M10 60 36 47 67 59 39 73Z" fill="#a18552" stroke="#6b613a"/>
 <path d="m12 56 5-18 4 1 4-10 5 3 6-13 22 17 6 20-28 14Z" fill="#614730" stroke="#493d2d" stroke-width="1.4"/>
 <path d="m15 50 21-31 22 17-25 13Z" fill="#9a6d3e"/>
 <path d="m36 19 22 17 6 20-27 14-4-21Z" fill="#75492d"/>
 <path d="M32 46v13l7 7V53l7-6v15" fill="none" stroke="#c39a55" stroke-width="2"/>
 <path d="m19 39 15 8m-11-15 16 8m-8-13 16 8M42 47l16-9M44 54l15-8" stroke="#503c2f" stroke-width="1.3"/>
 <path d="M35 21V8" stroke="#725332" stroke-width="2"/><path d="M36 8 52 11 47 17 36 15Z" fill="#9a4735" stroke="#623a2b"/>
 <path d="m9 60 7-6 8 4 3 6-8 4Z" fill="#be9b5b" stroke="#785c37"/>
 <path d="m52 61 7-7 9 4-5 8-8 2Z" fill="#c4a26b" stroke="#775e3f"/>
 <path d="m13 59 10 5m32-5 8 4" stroke="#815f37" stroke-width="1.2"/>
 </svg>`;
const mine=`<svg viewBox="0 0 76 76" aria-hidden="true">
 <ellipse cx="38" cy="65" rx="31" ry="7" fill="#405d39" opacity=".46"/>
 <path d="M8 62 19 33 33 20 48 26 58 16 69 60 39 73Z" fill="#91987b" stroke="#667254" stroke-width="1.4"/>
 <path d="m19 33 14-13 15 6-13 15-15 10-12 11zM58 16 48 26l12 20 9 14z" fill="#d0c6a0"/>
 <path d="m33 20 2 21 13-15-6 25-18 14-16-3 12-11z" fill="#a7aa87"/>
 <path d="M20 64V48Q36 27 52 48v15l-16 7Z" fill="#6c5134" stroke="#745330" stroke-width="3"/>
 <path d="M25 64V49Q36 34 47 49v14l-11 5Z" fill="#333b32"/>
 <path d="m20 48 16-14 16 14M20 49v15m32-15v15" fill="none" stroke="#c5a36b" stroke-width="4"/>
 <path d="m13 67 5-8 8 5-4 6zm42 0 6-8 9 4-6 7z" fill="#d3c7a1" stroke="#76765b"/>
 <path d="m29 64 6-3 8 4-6 4z" fill="#d9ae55" stroke="#977638"/>
 </svg>`;
const fort=`<svg viewBox="0 0 88 86" aria-hidden="true">
 <ellipse cx="45" cy="73" rx="35" ry="8" fill="#3c5536" opacity=".49"/>
 <path d="M8 62 43 43 80 62 44 81Z" fill="#665e43" stroke="#555739" />
 <path d="m13 60 30-16 31 16-30 17Z" fill="#8a875f" stroke="#626440"/>
 ${wall(43,54)}${tower(43,50,1.14,false)}${tower(20,65,.82,false)}${tower(66,65,.82,false)}
 <path d="M23 60 43 70 65 60 65 67 43 78 23 67Z" fill="#81856c" stroke="#525c4d"/>
 <path d="m32 66 10 5 12-6M44 71v6" stroke="#c1b992" stroke-width="1.8"/>
 <path d="M43 14V3" stroke="#675339" stroke-width="2"/><path d="M44 3 60 7 55 14 44 10Z" fill="#9e3f37" stroke="#66352a"/>
 </svg>`;
export const neutralArt={camp,mine,fort};
