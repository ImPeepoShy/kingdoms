// All time values are Unix milliseconds. The UI supplies the clock.
export interface Plot {
    type: number;
    x: number;
    y: number;
}

export interface Placement extends Plot {
    id: number | null;
}

export interface SaveData {
    at: number;
    levels: number[];
    stock: number[];
    hired: number;
    xp: number;
    level: number;
    wins: number[];
    quest: number;
    trip: { id: number; end: number } | null;
    report: number | null;
}

interface LegacyData extends SaveData { troops: number }
export interface LegacySave extends LegacyData { version: 1 }
export interface LegacyGridSave extends LegacyData { version: 2 | 3; sites: Plot[] }
export interface GameState extends SaveData {
    version: 4;
    sites: Plot[];
    army: number[];
    storedBuildings: number[];
}
export type SavedGame = LegacySave | LegacyGridSave | GameState;

export const Kingdom = (() => {
  const buildings = ['Дом дровосека','Дом каменолома','Дом фермера','Замок','Казармы','Жилой шатёр'];
  const resources = ['Дерево','Камень','Зерно','Золото'];
  const units = [
    { name:'Копейщик', attack:7, defense:3, gold:12, food:2 },
    { name:'Щитоносец', attack:4, defense:9, gold:20, food:3 },
  ];
  const missions = [
    {name:'Лагерь разбойников', power:20, time:10, loot:[35,15,20,25], xp:30, loss:1},
    {name:'Заброшенный рудник', power:55, time:25, loot:[45,100,35,60], xp:65, loss:2},
    {name:'Крепость изгнанников', power:110, time:45, loot:[180,140,80,150], xp:140, loss:4}
  ];
  const quests: [string, (state: GameState) => boolean][] = [
    ['Постройте жилой шатёр', s=>s.sites.some(p=>p.type===5)],
    ['Наймите трёх воинов', s=>s.hired>=3],
    ['Победите разбойников', s=>s.wins[0]>0],
    ['Улучшите замок', s=>s.levels[3]>=2],
    ['Захватите рудник', s=>s.wins[1]>0],
    ['Покорите крепость', s=>s.wins[2]>0]
  ];
  const cols=26, rows=26, legacyRows=14;
  const size=(type: number)=>type===3?12:4;
  const legacySize=(type: number)=>type===3?6:4;
  const legacyPlots=()=>[[5,15],[20,7],[13,20],[8,7],[19,16]].map(([x,y],type)=>({type,x,y}));
  const plots=()=>[[4,17],[20,6],[12,20],[6,4],[19,14]].map(([x,y],type)=>({type,x,y}));
  const prices=[[55,30,0,10],[45,45,0,10],[50,25,0,10],null,[70,60,0,15],[25,0,0,5]];
  const emptyStorage=()=>buildings.map(()=>0);
  const initial = (now: number): GameState => ({
    version:4, sites:plots(), at:now, levels:[1,1,1,1,1], stock:[240,180,160,100],
    army:[3,1], storedBuildings:emptyStorage(), hired:0, xp:0, level:1, wins:[0,0,0], quest:0, trip:null, report:null
  });
  function restore(saved: SavedGame | null, now: number): GameState{
    if(!saved) return initial(now);
    if(saved.version===4) return saved;
    const {troops, levels, ...progress}=saved;
    const oldSites=saved.version===1?legacyPlots():saved.sites.map(plot=>{
      if(saved.version===3) return plot;
      const half=legacySize(plot.type)/2;
      return {...plot,y:Math.round((plot.y+half)*rows/legacyRows-half)};
    });
    const keep=oldSites[3];
    const centerShift=(size(3)-legacySize(3))/2;
    const clamp=(n: number,max: number)=>Math.min(max,Math.max(0,n));
    const keepPlot={type:3,x:clamp(keep.x-centerShift,cols-size(3)),y:clamp(keep.y-centerShift,rows-size(3))};
    const occupied={sites:[keepPlot]};
    const relocated=new Map<number, Plot>([[3,keepPlot]]);
    const storedBuildings=emptyStorage();
    const placeLegacy=(id: number,plot: Plot)=> {
      if(!blocked(occupied,{...plot,id:null})){
        relocated.set(id,plot);
        occupied.sites.push(plot);
        return true;
      }
      return false;
    };
    const fitLegacy=(id: number,plot: Plot)=> {
      let nearest: Plot | undefined;
      let distance=Infinity;
      for(let y=0;y<=rows-size(plot.type);y++){
        for(let x=0;x<=cols-size(plot.type);x++){
          const d=(x-plot.x)**2+(y-plot.y)**2;
          if(d>=distance) continue;
          const candidate={type:plot.type,x,y};
          if(blocked(occupied,{...candidate,id:null})) continue;
          nearest=candidate;
          distance=d;
        }
      }
      if(nearest) placeLegacy(id,nearest);
      else storedBuildings[plot.type]++;
    };
    // Reserve room for the original buildings before relocating additional ones.
    for(const [from,to] of [[0,5],[5,oldSites.length]]){
      for(let id=from;id<to;id++){
        if(!relocated.has(id)) placeLegacy(id,oldSites[id]);
      }
      for(let id=from;id<to;id++){
        if(!relocated.has(id)) fitLegacy(id,oldSites[id]);
      }
    }
    const sites=oldSites.flatMap((_,id)=>{
      const plot=relocated.get(id);
      return plot?[plot]:[];
    });
    return {...progress,version:4,sites,levels:sites.map(p=>p.type===3?Math.min(levels[3],2):1),
      army:[troops,0],storedBuildings};
  }
  const total=(s: GameState,type: number)=>s.sites.reduce((n,p,i)=>n+(p.type===type?s.levels[i]:0),0);
  const base=[12,9,15,6,5];
  const production = (s: GameState) => base.slice(0,4).map((n,i)=>n*total(s,i));
  const unitSum=(s: GameState,stat:'attack'|'defense'|'food')=>
    units.reduce((sum,unit,i)=>sum+unit[stat]*s.army[i],0);
  const troopCount=(s: GameState)=>s.army.reduce((sum,n)=>sum+n,0);
  const rates = (s: GameState) => production(s).map((n,i)=>i===2?n-unitSum(s,'food'):n);
  const capacity = (s: GameState) => 5+5*total(s,4);
  function blocked(s: Pick<GameState, 'sites'>,{type,x,y,id}: Placement,rowLimit=rows,plotSize:(type:number)=>number=size){
    const w=plotSize(type);
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x+w>cols||y+w>rowLimit)
      return 'За границей участка';
    if(s.sites.some((p,i)=>i!==id && x<p.x+plotSize(p.type) && x+w>p.x &&
      y<p.y+plotSize(p.type) && y+w>p.y)) return 'Место занято';
    return '';
  }
  function place(s: GameState,plan: Placement,now: number){
    const {type,x,y,id}=plan;
    if(blocked(s,plan)) return false;
    if(id===null){
      if(!prices[type] || !canBuild(s,type)) return false;
      tick(s,now);
      if(!canBuild(s,type)) return false;
      if(s.storedBuildings[type]>0) s.storedBuildings[type]--;
      else add(s,prices[type],-1);
      s.sites.push({type,x,y});
      s.levels.push(1);
    }else{
      if(!s.sites[id]||s.sites[id].type!==type) return false;
      s.sites[id]={type,x,y};
    }
    return true;
  }
  const power = (s: GameState) => 10*s.level+unitSum(s,'attack')+Math.floor(unitSum(s,'defense')/2);
  const keepUpgrade = [80,60,0,10];
  const afford = (s: GameState,price: number[]) => price.every((n,i)=>s.stock[i]>=n);
  const canBuild=(s: GameState,type: number)=>Boolean(prices[type]&&
    (s.storedBuildings[type]>0||afford(s,prices[type])));
  function recruitIssue(s: GameState,unitId: number,siteId: number){
    const unit=units[unitId];
    if(!unit || s.sites[siteId]?.type!==4) return 'Найм доступен в казармах';
    if(troopCount(s)>=capacity(s)) return 'Отряд укомплектован';
    if(s.stock[3]<unit.gold) return 'Не хватает золота';
    if(s.stock[2]===0 && rates(s)[2]<unit.food) return 'Не хватает зерна на содержание';
    return '';
  }
  function add(s: GameState,amount: number[],sign=1) {
    amount.forEach((n,i)=>s.stock[i]+=sign*n);
  }
  function tick(s: GameState,now: number) {
    const elapsed = Math.min(8*3600000,Math.max(0,now-s.at));
    add(s,rates(s).map(n=>n*elapsed/60000));
    s.stock[2]=Math.max(0,s.stock[2]);
    s.at = Math.max(now,s.at);
    if (!s.trip || now<s.trip.end) return;
    const i=s.trip.id, m=missions[i];
    add(s,m.loot);
    let remaining=m.loss;
    for(let i=0;i<units.length&&remaining>0;i++){
      const loss=Math.min(s.army[i],remaining);
      s.army[i]-=loss;
      remaining-=loss;
    }
    s.wins[i]++;
    s.xp+=m.xp;
    while(s.xp>=50*s.level) {
      s.xp-=50*s.level;
      s.level++;
    }
    s.trip=null;
    s.report=i;
    return 'Победа! '+m.name;
  }
  function act(s: GameState,type: string,i: number,now: number,siteId=-1) {
    tick(s,now);
    switch(type) {
      case 'upgrade': {
        if(s.sites[i]?.type!==3 || s.levels[i]!==1 || !afford(s,keepUpgrade)) return;
        add(s,keepUpgrade,-1);
        s.levels[i]=2;
        return 'Замок улучшен до II уровня';
      }
      case 'hire': {
        const issue=recruitIssue(s,i,siteId);
        if(issue) return issue;
        s.stock[3]-=units[i].gold;
        s.army[i]++;
        s.hired++;
        return units[i].name+' вступил в отряд';
      }
      case 'go': {
        const m=missions[i];
        if(!m || s.trip || power(s)<m.power || troopCount(s)<m.loss) return;
        s.trip={id:i,end:now+m.time*1000};
        s.report=null;
        return 'Отряд в пути';
      }
      case 'claim':
        if(!quests[s.quest]?.[1](s)) return;
        s.quest++;
        add(s,[30,30,30,30]);
        return 'Получено по 30 каждого ресурса';
    }
  }
  return {buildings,resources,units,missions,quests,initial,rates,production,capacity,power,keepUpgrade,
    troopCount,unitSum,recruitIssue,afford,canBuild,tick,act,restore,cols,rows,legacyRows,prices,base,size,
    legacySize,blocked,place};
})();
