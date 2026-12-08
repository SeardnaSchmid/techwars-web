(function(root){
"use strict";
const types = {
  soldier: {label:"Kaserne", cost:60, hp:24, damage:7, speed:35, range:33, spawn:4, beats:"air", icon:"●"},
  tank: {label:"Fabrik", cost:90, hp:47, damage:10, speed:24, range:29, spawn:5.5, beats:"soldier", icon:"■"},
  air: {label:"Hangar", cost:80, hp:26, damage:8, speed:46, range:35, spawn:4.7, beats:"tank", icon:"◆"},
  siege: {label:"Werkstatt", cost:105, hp:30, damage:4, speed:22, range:120, spawn:6.5, icon:"▲"},
  tower: {label:"Wachturm", cost:90, hp:95, damage:8, range:108, icon:"▰"}
};
const tech = [
  {type:"soldier", name:"Infanterie"},
  {type:"tank", name:"Panzer"},
  {type:"air", name:"Flug"}
];
const elite = {
  soldier: {...types.soldier, name:"Gardist", hp:33, damage:9, icon:"✦", cost:100},
  tank: {...types.tank, name:"Schwerpanzer", hp:65, damage:13, speed:21, icon:"▣", cost:125},
  air: {...types.air, name:"Abfangjäger", hp:34, damage:10, speed:54, icon:"◈", cost:115}
};
function unitSpec(type, upgraded) { return upgraded ? elite[type] : types[type]; }
const towerX=side=>side===0?178:722;
const targetsAir=type=>type==="soldier"||type==="air";
const retoolCost=type=>type==="tower"?65:type==="siege"?55:40;
const hasTower=(s,lane)=>s.buildings.some(b=>b.lane===lane&&(b.type==="tower"||b.pending==="tower"));
function configure(b,type,now){
  Object.assign(b,{type,upgraded:false,pending:null,readyAt:null,next:now+1,hp:type==="tower"?types.tower.hp:null,hit:0});
}
const create = () => ({
  time:0, units:[], nextBuilding:1, points:tech.map(()=>({owner:null, claiming:null, progress:0, contested:false})), winner:null, nextBot:3, botTurn:0,
  sides:[{gold:120,hp:180,buildings:[]},{gold:120,hp:180,buildings:[]}]
});
function build(g, side, lane, type) {
  const s=g.sides[side], t=Object.hasOwn(types,type) ? types[type] : null;
  if(g.winner!==null || !s || ![0,1,2].includes(lane) || !t || s.gold<t.cost ||
     s.buildings.filter(b=>b.lane===lane).length>=3 || (type==="tower"&&hasTower(s,lane))) return false;
  s.gold-=t.cost;
  const b={id:g.nextBuilding++,lane};
  configure(b,type,g.time);
  s.buildings.push(b);
  return true;
}
function upgradeStatus(g, side, id) {
  const s=g.sides[side], b=s?.buildings.find(b=>b.id===id);
  if(g.winner!==null || !b) return "unavailable";
  if(b.pending || !elite[b.type]) return "unavailable";
  if(b.upgraded) return "done";
  const point=g.points[tech.findIndex(t=>t.type===b.type)];
  if(point.owner!==side) return "locked";
  if(s.gold<elite[b.type].cost) return "gold";
  return "ready";
}
function upgrade(g, side, id) {
  if(upgradeStatus(g,side,id)!=="ready") return false;
  const s=g.sides[side], b=s.buildings.find(b=>b.id===id);
  s.gold-=elite[b.type].cost;
  b.upgraded=true;
  return true;
}
function retoolStatus(g,side,id,type){
  const s=g.sides[side], b=s?.buildings.find(b=>b.id===id);
  if(g.winner!==null||!b||b.pending||b.type===type||!Object.hasOwn(types,type)) return "unavailable";
  if(type==="tower"&&hasTower(s,b.lane)) return "tower-limit";
  return s.gold>=retoolCost(type)?"ready":"gold";
}
function retool(g,side,id,type){
  if(retoolStatus(g,side,id,type)!=="ready") return false;
  const s=g.sides[side], b=s.buildings.find(b=>b.id===id);
  s.gold-=retoolCost(type);
  b.pending=type;
  // Skip the next scheduled wave; the conversion uses a full old production cycle.
  b.readyAt=b.type==="tower"?g.time+5:Math.max(g.time,b.next)+types[b.type].spawn;
  return true;
}
function updateTech(g, dt) {
  for(const [lane,point] of g.points.entries()){
    let presence=0;
    for(const u of g.units){
      if(u.hp>0 && u.lane===lane && Math.abs(u.x-450)<82) presence|=1<<u.side;
    }
    point.contested=presence===3;
    if(point.contested) continue;
    if(presence===0 || point.owner===presence-1){
      point.claiming=null;point.progress=0;continue;
    }
    const side=presence-1;
    if(point.claiming!==side){point.claiming=side;point.progress=0;}
    point.progress=Math.min(1,point.progress+dt/2.5);
    if(point.progress>=1){point.owner=side;point.claiming=null;point.progress=0;}
  }
}
function actBot(g) {
  const side=g.sides[1], enemy=g.sides[0];
  for(const lane of [1,0,2]){
    const own=side.buildings.filter(b=>b.lane===lane);
    const threat=g.units.filter(u=>u.side===0&&u.lane===lane&&u.x>575).length;
    const needTower=threat>=2&&!hasTower(side,lane);
    const needSiege=enemy.buildings.some(b=>b.lane===lane&&b.type==="tower")&&!own.some(b=>(b.pending||b.type)==="siege");
    if(needSiege||needTower){
      const kind=needSiege?"siege":"tower";
      if(build(g,1,lane,kind))return;
      if(own.length===3&&own.some(b=>b.type!=="tower"&&b.type!=="siege"&&!b.upgraded&&retool(g,1,b.id,kind)))return;
    }
  }
  if(side.buildings.some(b=>upgrade(g,1,b.id))) return;
  const order=[1,0,2];
  const lane=order.slice().sort((a,b)=>
    side.buildings.filter(x=>x.lane===a).length - side.buildings.filter(x=>x.lane===b).length
  )[0];
  const target=enemy.buildings.filter(b=>b.lane===lane&&b.type!=="tower").at(-1)?.type;
  const kind=Object.keys(types).find(k=>types[k].beats===target&&target) || ["soldier","tank","air"][g.botTurn%3];
  if(build(g,1,lane,kind)) g.botTurn++;
}
function step(g, dt) {
  if(g.winner!==null) return;
  g.time+=dt;
  for(const [side,s] of g.sides.entries()) {
    s.gold=Math.min(999,s.gold+dt*(6+(g.points.some(p=>p.owner===side)?2:0)));
    for(const b of s.buildings) {
      if(b.pending && g.time>=b.readyAt) configure(b,b.pending,g.time);
      if(b.pending || b.type==="tower" || g.time<b.next) continue;
      const t=unitSpec(b.type,b.upgraded);
      b.next+=t.spawn;
      g.units.push({side,lane:b.lane,type:b.type,x:side===0?104:796,hp:t.hp,maxHp:t.hp,hit:0,upgraded:b.upgraded,source:b.id});
    }
  }
  if(g.time>=g.nextBot){g.nextBot+=3.5; actBot(g);}
  for(const [side,s] of g.sides.entries()){
    for(const b of s.buildings){
      if(b.type!=="tower"||b.pending||b.hp<=0) continue;
      b.hit=Math.max(0,b.hit-dt);
      if(b.hit>0)continue;
      let target=null, dist=Infinity;
      for(const u of g.units){
        if(u.side===side||u.lane!==b.lane||u.hp<=0)continue;
        const d=Math.abs(u.x-towerX(side));
        if(d<=types.tower.range&&d<dist){dist=d;target=u;}
      }
      if(target){target.hp-=types.tower.damage;b.hit=.85;}
    }
  }
  for(const u of g.units) {
    if(u.hp<=0) continue;
    const t=unitSpec(u.type,u.upgraded), direction=u.side===0?1:-1;
    const foe=1-u.side, edge=u.side===0?796:104, base=g.sides[foe];
    const tower=base.buildings.find(b=>b.type==="tower"&&b.lane===u.lane&&b.hp>0);
    const towerDistance=tower?Math.abs(towerX(foe)-u.x):Infinity;
    let best=null, dist=Infinity;
    for(const v of g.units){
      if(v.side===u.side||v.lane!==u.lane||v.hp<=0||(v.type==="air"&&!targetsAir(u.type))) continue;
      const d=Math.abs(u.x-v.x);
      if(d<dist){best=v;dist=d;}
    }
    u.hit=Math.max(0,u.hit-dt);
    if(tower && towerDistance<=t.range && (u.type==="siege"||towerDistance<=dist)){
      if(u.hit===0){tower.hp=Math.max(0,tower.hp-(u.type==="siege"?24:t.damage*.6));u.hit=1;}
    } else if(best && dist<=t.range){
      if(u.hit===0){best.hp-=t.damage*(t.beats===best.type?1.85:1);u.hit=1;}
    } else if(Math.abs(edge-u.x)<=(u.type==="siege"?t.range:12)){
      if(u.hit===0){base.hp=Math.max(0,base.hp-(u.type==="siege"?15:t.damage));u.hit=1;}
    } else {
      const proposed=u.x+direction*t.speed*dt;
      const ahead=g.units.some(v=>v!==u&&v.side===u.side&&v.lane===u.lane&&v.hp>0&&
        (v.x-u.x)*direction>0.001 && (v.x-proposed)*direction<8);
      if(!ahead) u.x=proposed;
    }
  }
  g.units=g.units.filter(u=>u.hp>0);
  for(const s of g.sides)s.buildings=s.buildings.filter(b=>b.type!=="tower"||b.hp>0);
  updateTech(g,dt);
  if(g.sides[0].hp<=0&&g.sides[1].hp<=0) g.winner=2;
  else if(g.sides[0].hp<=0) g.winner=1;
  else if(g.sides[1].hp<=0) g.winner=0;
}
const engine={types,elite,tech,unitSpec,towerX,targetsAir,retoolCost,create,step,build,upgrade,upgradeStatus,retool,retoolStatus};
if(typeof module!=="undefined") module.exports=engine;
else root.TechWars=engine;
})(globalThis);
