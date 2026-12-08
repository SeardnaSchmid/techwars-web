(function(root){
"use strict";
const types = {
  soldier: {label:"Kaserne", cost:60, hp:24, damage:7, speed:35, range:33, spawn:4, beats:"air", icon:"●"},
  tank: {label:"Fabrik", cost:90, hp:47, damage:10, speed:24, range:29, spawn:5.5, beats:"soldier", icon:"■"},
  air: {label:"Hangar", cost:80, hp:26, damage:8, speed:46, range:35, spawn:4.7, beats:"tank", icon:"◆"}
};
const create = () => ({
  time:0, units:[], relay:0, owner:null, winner:null, nextBot:3, botTurn:0,
  sides:[{gold:120,hp:180,level:0,buildings:[]},{gold:120,hp:180,level:0,buildings:[]}]
});
function build(g, side, lane, type) {
  const s=g.sides[side], t=Object.hasOwn(types,type) ? types[type] : null;
  if(g.winner!==null || !s || ![0,1,2].includes(lane) || !t || s.gold<t.cost ||
     s.buildings.filter(b=>b.lane===lane).length>=3) return false;
  s.gold-=t.cost;
  s.buildings.push({lane,type,next:g.time+1});
  return true;
}
function upgrade(g, side) {
  const s=g.sides[side];
  if(g.winner!==null || !s || g.owner!==side || s.level || s.gold<110) return false;
  s.gold-=110; s.level=1; return true;
}
function actBot(g) {
  const side=g.sides[1];
  if(upgrade(g,1)) return;
  const order=[1,0,2];
  const lane=order.slice().sort((a,b)=>
    side.buildings.filter(x=>x.lane===a).length - side.buildings.filter(x=>x.lane===b).length
  )[0];
  const target=g.sides[0].buildings.filter(b=>b.lane===lane).at(-1)?.type;
  const kind=Object.keys(types).find(k=>types[k].beats===target) || ["soldier","tank","air"][g.botTurn%3];
  if(build(g,1,lane,kind)) g.botTurn++;
}
function step(g, dt) {
  if(g.winner!==null) return;
  g.time+=dt;
  for(const [side,s] of g.sides.entries()) {
    s.gold=Math.min(999,s.gold+dt*(6+(g.owner===side?2:0)));
    for(const b of s.buildings) {
      if(g.time<b.next) continue;
      const t=types[b.type];
      b.next+=t.spawn;
      g.units.push({side,lane:b.lane,type:b.type,x:side===0?104:796,hp:t.hp*(s.level?1.25:1),maxHp:t.hp*(s.level?1.25:1),hit:0,level:s.level});
    }
  }
  if(g.time>=g.nextBot){g.nextBot+=3.5; actBot(g);}
  for(const u of g.units) {
    if(u.hp<=0) continue;
    const t=types[u.type], direction=u.side===0?1:-1;
    const edge=u.side===0?796:104, base=g.sides[1-u.side];
    let best=null, dist=Infinity;
    for(const v of g.units){
      if(v.side===u.side||v.lane!==u.lane||v.hp<=0) continue;
      const d=Math.abs(u.x-v.x);
      if(d<dist){best=v;dist=d;}
    }
    u.hit=Math.max(0,u.hit-dt);
    if(best && dist<=t.range){
      if(u.hit===0){best.hp-=t.damage*(t.beats===best.type?1.85:1)*(u.level?1.2:1);u.hit=1;}
    } else if(Math.abs(edge-u.x)<=12){
      if(u.hit===0){base.hp=Math.max(0,base.hp-t.damage*(u.level?1.2:1));u.hit=1;}
    } else {
      const proposed=u.x+direction*t.speed*dt;
      const ahead=g.units.some(v=>v!==u&&v.side===u.side&&v.lane===u.lane&&v.hp>0&&
        (v.x-u.x)*direction>0.001 && (v.x-proposed)*direction<8);
      if(!ahead) u.x=proposed;
    }
  }
  g.units=g.units.filter(u=>u.hp>0);
  const control=g.units.reduce((n,u)=>n+(u.lane===1&&Math.abs(u.x-450)<85?(u.side===0?1:-1):0),0);
  if(control!==0){
    g.relay=Math.max(-1,Math.min(1,g.relay+Math.sign(control)*dt/3));
    if(g.relay===1)g.owner=0;
    else if(g.relay===-1)g.owner=1;
  }
  if(g.sides[0].hp<=0&&g.sides[1].hp<=0) g.winner=2;
  else if(g.sides[0].hp<=0) g.winner=1;
  else if(g.sides[1].hp<=0) g.winner=0;
}
const engine={types,create,step,build,upgrade};
if(typeof module!=="undefined") module.exports=engine;
else root.TechWars=engine;
})(globalThis);
