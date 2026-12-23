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
    troops: number;
    hired: number;
    xp: number;
    level: number;
    wins: number[];
    quest: number;
    trip: { id: number; end: number } | null;
    report: number | null;
}

export interface LegacySave extends SaveData { version: 1 }
export interface LegacyGridSave extends SaveData { version: 2; sites: Plot[] }
export interface GameState extends SaveData { version: 3; sites: Plot[] }
export type SavedGame = LegacySave | LegacyGridSave | GameState;

export const Kingdom = (() => {
  const buildings = ['Дом дровосека','Дом каменолома','Дом фермера','Замок','Казармы'];
  const resources = ['Дерево','Камень','Зерно','Золото'];
  const missions = [
    {name:'Лагерь разбойников', power:20, time:10, loot:[35,15,20,25], xp:30, loss:1},
    {name:'Заброшенный рудник', power:55, time:25, loot:[45,100,35,60], xp:65, loss:2},
    {name:'Крепость изгнанников', power:110, time:45, loot:[180,140,80,150], xp:140, loss:4}
  ];
  const quests: [string, (state: GameState) => boolean][] = [
    ['Улучшите дом дровосека', s=>s.sites.some((p,i)=>p.type===0 && s.levels[i]>=2)],
    ['Наймите трёх воинов', s=>s.hired>=3],
    ['Победите разбойников', s=>s.wins[0]>0],
    ['Улучшите замок', s=>s.levels[3]>=2],
    ['Захватите рудник', s=>s.wins[1]>0],
    ['Покорите крепость', s=>s.wins[2]>0]
  ];
  const cols=26, rows=26, legacyRows=14;
  const size=(type: number)=>type===3?6:4;
  const plots=()=>[[5,15],[20,7],[13,20],[8,7],[19,16]].map(([x,y],type)=>({type,x,y}));
  const prices=[[55,30,0,10],[45,45,0,10],[50,25,0,10],null,[70,60,0,15]];
  const initial = (now: number): GameState => ({
    version:3, sites:plots(), at:now, levels:[1,1,1,1,1], stock:[240,180,160,100],
    troops:4, hired:0, xp:0, level:1, wins:[0,0,0], quest:0, trip:null, report:null
  });
  function restore(saved: SavedGame | null, now: number): GameState{
    if(saved?.version===1) return {...saved,version:3,sites:plots()};
    if(saved?.version===2) {
      const sites=saved.sites.map(plot=>{
        const half=size(plot.type)/2;
        // Stretch the center of each plot along the old short axis, leaving room between neighbors.
        return {...plot,y:Math.round((plot.y+half)*rows/legacyRows-half)};
      });
      return {...saved,version:3,sites};
    }
    return saved?.version===3?saved:initial(now);
  }
  const total=(s: GameState,type: number)=>s.sites.reduce((n,p,i)=>n+(p.type===type?s.levels[i]:0),0);
  const base=[12,9,15,6,5];
  const rates = (s: GameState) => base.slice(0,4).map((n,i)=>n*total(s,i));
  const capacity = (s: GameState) => 5+5*total(s,4);
  function blocked(s: Pick<GameState, 'sites'>,{type,x,y,id}: Placement,rowLimit=rows){
    const w=size(type);
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x+w>cols||y+w>rowLimit)
      return 'За границей участка';
    if(s.sites.some((p,i)=>i!==id && x<p.x+size(p.type) && x+w>p.x &&
      y<p.y+size(p.type) && y+w>p.y)) return 'Место занято';
    return '';
  }
  function place(s: GameState,plan: Placement,now: number){
    const {type,x,y,id}=plan;
    if(blocked(s,plan)) return false;
    if(id===null){
      if(!prices[type]||!afford(s,prices[type])) return false;
      tick(s,now);
      add(s,prices[type],-1);
      s.sites.push({type,x,y});
      s.levels.push(1);
    }else{
      if(!s.sites[id]||s.sites[id].type!==type) return false;
      s.sites[id]={type,x,y};
    }
    return true;
  }
  const power = (s: GameState) => 10*s.level+4*s.troops;
  const cost = (s: GameState,i: number) => [40,30,0,5].map(n=>n*s.levels[i]*(i===3?2:1));
  const hire = [0,0,15,8];
  const afford = (s: GameState,price: number[]) => price.every((n,i)=>s.stock[i]>=n);
  function add(s: GameState,amount: number[],sign=1) {
    amount.forEach((n,i)=>s.stock[i]+=sign*n);
  }
  function tick(s: GameState,now: number) {
    const elapsed = Math.min(8*3600000,Math.max(0,now-s.at));
    add(s,rates(s).map(n=>n*elapsed/60000));
    s.at = Math.max(now,s.at);
    if (!s.trip || now<s.trip.end) return;
    const i=s.trip.id, m=missions[i];
    add(s,m.loot);
    s.troops-=m.loss;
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
  function act(s: GameState,type: string,i: number,now: number) {
    tick(s,now);
    switch(type) {
      case 'upgrade': {
        const price=cost(s,i);
        if(!s.sites[i] || s.levels[i]>=10 || !afford(s,price)) return;
        if(i!==3 && s.levels[i]>s.levels[3]) return;
        add(s,price,-1);
        s.levels[i]++;
        return buildings[s.sites[i].type]+' · Уровень '+s.levels[i];
      }
      case 'hire':
        if(!afford(s,hire) || s.troops>=capacity(s)) return;
        add(s,hire,-1);
        s.troops++;
        s.hired++;
        return 'Воин вступил в отряд';
      case 'go': {
        const m=missions[i];
        if(!m || s.trip || power(s)<m.power || s.troops<m.loss) return;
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
  return {buildings,resources,missions,quests,initial,rates,capacity,power,cost,hire,afford,tick,act,
    restore,cols,rows,legacyRows,prices,base,size,blocked,place};
})();
