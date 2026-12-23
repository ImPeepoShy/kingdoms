
/** Deterministic illustrated playfield. Coordinates are normalized and shared with
 * the location layer, so foliage and rivers never occupy reserved castle plots. */
import {TILE_WIDTH as W,TILE_HEIGHT as H,TILE_COORD_SIZE,tileSpawns,tileNeutralSites,tileLocalPoint} from './world-data.ts';

export const RIVER_LINES: readonly (readonly (readonly [number,number])[])[] = [[[18,-5],[18,13],[15,23],[21,35],[20,48],[16,57],[22,65],[23,77],[29,86],[27,105]],[[86,-4],[86,12],[82,21],[87,34],[94,41],[91,52],[94,66],[89,76],[89,90],[96,105]],[[0,49],[6,46],[12,51],[16,57]],[[23,77],[31,79],[34,75],[39,74],[43,70],[45,69],[50,70],[54,74],[58,75],[62,79],[67,84],[75,87],[83,84],[89,76]]];
const px=(v:number)=>v*W/100,py=(v:number)=>v*H/100;
function segmentDistance(x:number,y:number,a:readonly [number,number],b:readonly [number,number]){
  const bx=px(a[0]),by=py(a[1]),dx=px(b[0])-bx,dy=py(b[1])-by;
  const t=Math.max(0,Math.min(1,((x-bx)*dx+(y-by)*dy)/(dx*dx+dy*dy)));
  return Math.hypot(x-bx-t*dx,y-by-t*dy);
}
export function tileRivers(tx=0,ty=0){
  return RIVER_LINES.map(r=>r.map(([x,y])=>{
    const p=tileLocalPoint(x,y,tx,ty);
    return [p.x,p.y] as const;
  }));
}
function distanceToRivers(lines:ReturnType<typeof tileRivers>,x:number,y:number){
  let nearest=Infinity;
  for(const r of lines)for(let i=1;i<r.length;i++)nearest=Math.min(nearest,segmentDistance(x,y,r[i-1],r[i]));
  return nearest;
}
export function riverDistance(x:number,y:number,tx=0,ty=0){
  return distanceToRivers(tileRivers(tx,ty),x,y);
}
const defs=`
<g id="oak">
 <ellipse cx="9" cy="3" rx="14" ry="5" fill="#4a6736" opacity=".54"/>
 <path d="M-2 2-1-11 3-11 3 2Z" fill="#84613c"/>
 <path d="m-15-13 1-10 10-7 12 3 7 11-2 9-12 5-12-5Z" fill="#537b36"/>
 <path d="m-14-23 10-7 12 3 4 8-10 8-12-3Z" fill="#86ac45"/>
 <path d="m-12-23 8-5 10 2-6 7-6 2Z" fill="#a5bf54"/>
 <path d="m2-11 10-8 3 7-2 5-10 4Z" fill="#3e713a"/>
</g>
<g id="pine">
 <ellipse cx="8" cy="2" rx="10" ry="4" fill="#426339" opacity=".46"/>
 <path d="M-1 4v-23h3V4Z" fill="#77563b"/>
 <path d="M0-36-8-20h4l-7 12h5l-7 9 13-4 12 4-6-9h5L4-20h4Z" fill="#386e37"/>
 <path d="M0-36-8-20h7l-10 12h9l-11 9 13-4Z" fill="#79a347"/>
 <path d="m0-31 6 11-6-3 8 15-8-3 8 9-8-3z" fill="#2f6035"/>
</g>
<g id="rock">
 <path d="m-16 0 16-8 21 5 5 5-17 5-22-2z" fill="#546d43" opacity=".44"/>
 <path d="m-14 1 4-13 8-5 9 5 5 12-10 5Z" fill="#929479"/>
 <path d="m-10-12 8-5 9 5-10 5Z" fill="#d2cca3"/>
 <path d="m-3-7 10-5 5 12-10 5Z" fill="#6c7963"/>
 <path d="m7 4 4-7 8 1 4 6-7 3Z" fill="#b9bb91"/>
</g>
<g id="peak">
 <path d="M-36 4-8-20 27-15 56 3 26 15-12 17Z" fill="#4b693c" opacity=".44"/>
 <path d="M-34 2-19-26-10-32-3-48 12-61 25-43 34-22 40 4 11 13-12 8Z" fill="#9ca485" stroke="#718064" stroke-width="1"/>
 <path d="m-34 2 15-28 9-6 7-16 15-13-5 23-8 9 4 16-15 21Z" fill="#c6c8a4"/>
 <path d="m12-61 13 18 9 21 6 26-18-9-9-29-6-4Z" fill="#72836b"/>
 <path d="m-3-48 15-13-5 23-5 7-3-10-7 8Z" fill="#e1dec0"/>
 <path d="m-19-26 6 7 1 14 8 8-8 5-9-14-13 8Z" fill="#a7b18b"/>
 <path d="M11 13 5 3 11-12 15 0 22-5 40 4Z" fill="#899b77"/>
 <path d="m19 5 6-16 9-4 8 15-7 8z" fill="#c3c6a5"/>
</g>
<g id="logs">
 <ellipse cx="4" cy="5" rx="19" ry="7" fill="#54653b" opacity=".42"/>
 <path d="m-18-4 17-11 13 8-15 13z" fill="#986237" stroke="#76502e"/>
 <path d="m-11 1 17-12 6 4-16 13z" fill="#bd8a42"/>
 <path d="m-18-4 15 10-1 3-15-10z" fill="#744b2b"/>
 <path d="m-10 1 6 4-3 5-6-4zM-18-4l6 4-3 5-6-4z" fill="#d7a364" stroke="#976736" stroke-width=".7"/>
 <path d="m2-1 12-9 5 4-12 9z" fill="#a6753f" stroke="#77502f"/>
 <path d="m2-1 5 4-3 4-5-4z" fill="#e5b46d"/>
</g>
<g id="hay">
 <ellipse cx="4" cy="5" rx="14" ry="5" fill="#65723a" opacity=".4"/>
 <path d="m-13-3 12-7 14 5-2 9-11 6-13-6z" fill="#bb8d32"/>
 <path d="m-13-3 12-7 14 5-12 7z" fill="#e8bd54"/>
 <path d="m1 2 12-7-2 9-11 6z" fill="#cd9b33"/>
 <path d="m-8-6 13 6m-2-8 12 6m-7 4-1 7" stroke="#956c31" stroke-width="1.4"/>
</g>
<g id="grass">
 <path d="M-6 2-8-4-3 0-1-6 1 0 5-3 4 2" fill="none" stroke="#5b7c3d" stroke-linecap="round" stroke-width="1.3"/>
</g>`;
export function makeTerrainSvg(tx=0,ty=0,detail=true){
  const rivers=tileRivers(tx,ty);
  const occupied=[...tileSpawns(tx,ty),...tileNeutralSites(tx,ty)].map(p=>({
    x:px(p.x-tx*TILE_COORD_SIZE),y:py(p.y-ty*TILE_COORD_SIZE)
  }));
  const clear=(x:number,y:number,r:number)=>occupied.every(p=>Math.hypot(x-p.x,y-p.y)>r+22)&&distanceToRivers(rivers,x,y)>r+18;
  let seed=(217381+Math.imul(tx,15731)+Math.imul(ty,789221))>>>0;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const range=(a:number,b:number)=>a+(b-a)*rand();
  const pick=<T>(a:readonly T[])=>a[Math.floor(rand()*a.length)];
  const n=(v:number)=>v.toFixed(1);
  const pieces:string[]=[];
  pieces.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${detail?W:W/4}" height="${detail?H:H/4}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs><rect width="${W}" height="${H}" fill="#829a4a"/>`);
  const colors=['#8da34d','#91a34f','#769344','#789046','#a1ab55','#708b42'];
  for(let i=0;i<(detail?330:26);i++){
    const x=range(-80,W),y=range(-60,H),w=range(42,160),h=range(23,85);
    pieces.push(`<path d="M${n(x)} ${n(y)}l${n(w*.42)} ${n(-h*.2)} ${n(w*.58)} ${n(h*.2)} ${n(-w*.26)} ${n(h*.53)} ${n(-w*.4)} ${n(h*.47)} ${n(-w*.46)} ${n(-h*.41)}Z" fill="${pick(colors)}" opacity="${n(range(.23,.60))}"/>`);
  }
  // Bank, shallow margin and main current: all share the tested river paths.
  for(const [i,r] of rivers.entries()){
    const points=r.map(([x,y])=>`${n(px(x))},${n(py(y))}`).join(' ');
    const width=i===2?14:i===3?19:25;
    for(const [stroke,sw] of [['#728d49',width+12],['#b3b97c',width+5],['#76c4be',width],['#4ba9ac',width*.66]] as const)
      pieces.push(`<polyline points="${points}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`);
  }
  // Little streaks on the water make the rivers read as flowing, not roads.
  if(detail)for(const r of rivers)for(let i=1;i<r.length;i++){
    const [a,b]=[r[i-1],r[i]],dx=px(b[0]-a[0]),dy=py(b[1]-a[1]);
    pieces.push(`<path d="M${n(px(a[0])+dx*.32)} ${n(py(a[1])+dy*.32)}l${n(dx*.24)} ${n(dy*.24)}" stroke="#9cd5c9" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`);
  }
  // Overview tiles are light assets: no thousands of hidden scenery elements
  // and a quarter of the intrinsic dimensions on either axis.
  if(!detail){
    for(let i=0;i<50;i++){
      const x=range(42,W-42),y=range(42,H-20);
      if(clear(x,y,14))pieces.push(`<use href="#${pick(['oak','pine','peak'])}" transform="translate(${n(x)} ${n(y)}) scale(1.3)" opacity=".8"/>`);
    }
    pieces.push('</svg>');
    return pieces.join('');
  }
  const scenery:{x:number;y:number;size:number;id:string}[]=[];
  const place=(id:string,x:number,y:number,size:number,r:number)=>{
    if(!clear(x,y,r)||scenery.some(p=>Math.hypot(x-p.x,y-p.y)<(id==='peak'||p.id==='peak'?34:12)))return false;
    scenery.push({x,y,size,id});return true;
  };
  // Large rocky silhouettes first, then clusters of woodland and resources.
  for(let i=0,placed=0;i<220&&placed<21;i++){
    const x=range(35,W-35),y=range(62,H-22),size=range(.65,1.15);
    if(place('peak',x,y,size,32*size))placed++;
  }
  for(let i=0;i<146;i++){
    const x=range(12,W-12),y=range(14,H-12),kind=pick(['oak','oak','pine','pine','rock']);
    for(let k=0;k<Math.floor(range(2,5));k++){
      const ax=x+range(-28,28),ay=y+range(-22,22),id=rand()<.77?kind:pick(['oak','pine','rock']);
      place(id,ax,ay,range(.57,.98),12);
    }
  }
  for(let i=0;i<150;i++){
    const x=range(12,W-12),y=range(16,H-12);
    place(pick(['logs','rock','hay','grass','grass','grass']),x,y,range(.65,.94),9);
  }
  for(let i=0;i<420;i++){
    const x=range(0,W),y=range(0,H);
    if(clear(x,y,1))pieces.push(`<use href="#grass" transform="translate(${n(x)} ${n(y)}) scale(${n(range(.5,.8))})" opacity=".57"/>`);
  }
  scenery.sort((a,b)=>a.y-b.y);
  for(const p of scenery)pieces.push(`<use href="#${p.id}" transform="translate(${n(p.x)} ${n(p.y)}) scale(${n(p.size)})"/>`);
  pieces.push('</svg>');
  return pieces.join('');
}
