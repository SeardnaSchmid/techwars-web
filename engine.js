(function (root) {
"use strict";
const HZ=20, INCOME=10*HZ, WAVE=30*HZ, LIMIT=720*HZ, SCALE=1000;
const TYPES={
  guard:{building:"Wachposten",unit:"Wächter",cost:100,hp:120,damage:22,interval:1,range:1,speed:3,symbol:"●",role:"Günstiger Nahkämpfer. In Gruppen stark gegen Schützen."},
  pulse:{building:"Impulswerk",unit:"Impulsgeber",cost:150,hp:75,damage:28,interval:1.2,range:4,speed:2,symbol:"◆",role:"Flächenschaden gegen dicht stehende Wächter."},
  ranged:{building:"Fernstation",unit:"Schütze",cost:150,hp:70,damage:48,interval:2,range:10,speed:2,symbol:"▲",role:"Hohe Reichweite gegen empfindliche Impulsgeber."}
};
const KEYS=Object.keys(TYPES), COUNTER={guard:"pulse",pulse:"ranged",ranged:"guard"};
const HQ=[0,60*SCALE], RALLY=[3*SCALE,57*SCALE];
const counts=()=>({guard:0,pulse:0,ranged:0});
function create({bot=true,hq=true}={}){
  return {phase:"ready",tick:0,wave:0,bot,hq,nextId:1,reason:null,winner:null,
    sides:Array.from({length:2},()=>({cash:200,hp:1000,slots:Array(8).fill(null)})),
    units:[],lastWave:[counts(),counts()],effects:[]};
}
function start(g){if(g.phase!=="ready")return false;g.phase="running";return true;}
function pause(g){
  if(g.phase==="running"){g.phase="paused";return true;}
  if(g.phase==="paused"){g.phase="running";return true;}
  return false;
}
const fail=message=>({ok:false,message});
function action(g,side,slot,kind,type){
  if(g.phase!=="running")return fail(g.phase==="paused"?"Das Spiel ist pausiert.":"Es läuft keine Partie.");
  const s=g.sides[side];
  if(!s||!Number.isInteger(slot)||slot<0||slot>=8)return fail("Wähle einen gültigen Bauplatz.");
  const b=s.slots[slot];
  if(kind==="buy"){
    if(b)return fail("Dieser Bauplatz ist bereits belegt.");
    if(!Object.hasOwn(TYPES,type))return fail("Unbekanntes Gebäude.");
    const spec=TYPES[type];
    if(s.cash<spec.cost)return fail("Nicht genug Ressourcen. Es fehlen "+(spec.cost-s.cash)+".");
    s.cash-=spec.cost;s.slots[slot]={type,upgraded:false,invested:spec.cost};
    return {ok:true,message:spec.building+" gebaut."};
  }
  if(!b)return fail("Dieser Bauplatz ist leer.");
  if(kind==="upgrade"){
    if(b.upgraded)return fail("Dieses Gebäude ist bereits ausgebaut.");
    if(s.cash<100)return fail("Nicht genug Ressourcen. Es fehlen "+(100-s.cash)+".");
    s.cash-=100;b.invested+=100;b.upgraded=true;
    return {ok:true,message:"Ausbau fertig: Neue Einheiten erhalten 50 % mehr LP."};
  }
  if(kind==="sell"){
    const value=b.invested/2;s.cash+=value;s.slots[slot]=null;
    return {ok:true,message:"Gebäude verkauft: +"+value+" Ressourcen.",value};
  }
  return fail("Unbekannte Aktion.");
}
function preview(g,side){
  const n=counts();for(const b of g.sides[side].slots)if(b)n[b.type]++;
  return n;
}
function makeUnit(g,side,type,pos=RALLY[side],upgraded=false,slot=0){
  const maxHp=TYPES[type].hp*(upgraded?1.5:1);
  const u={id:g.nextId++,side,type,pos,hp:maxHp,maxHp,ready:g.tick,born:g.tick,slot,upgraded};
  g.units.push(u);return u;
}
function spawn(g){
  g.wave++;
  g.lastWave=g.sides.map((s,side)=>{
    const tally=counts();
    for(const [slot,b] of s.slots.entries())if(b){makeUnit(g,side,b.type,RALLY[side],b.upgraded,slot);tally[b.type]++;}
    return tally;
  });
}
function botAct(g){
  const s=g.sides[1],free=s.slots.indexOf(null);
  if(g.wave===0){if(free>=0)action(g,1,free,"buy","guard");return;}
  const recent=g.lastWave[0], total=KEYS.reduce((a,k)=>a+recent[k],0);
  const majority=KEYS.find(k=>recent[k]*2>total);
  if(majority&&free>=0&&s.cash>=TYPES[COUNTER[majority]].cost){
    action(g,1,free,"buy",COUNTER[majority]);return;
  }
  const own=preview(g,1);
  if(free>=0){
    const wanted=KEYS.slice().sort((a,b)=>own[a]-own[b]);
    const pick=wanted.find(k=>s.cash>=TYPES[k].cost);
    if(pick){action(g,1,free,"buy",pick);return;}
  }
  let upgradeAt=s.slots.findIndex(b=>b&&!b.upgraded&&(!majority||b.type===COUNTER[majority]));
  if(upgradeAt<0)upgradeAt=s.slots.findIndex(b=>b&&!b.upgraded);
  if(upgradeAt>=0)action(g,1,upgradeAt,"upgrade");
}
function resolveCombat(g){
  const living=g.units.filter(u=>u.hp>0);
  const damage=new Map(), hqDamage=[0,0],moves=[],effects=[];
  const hurt=(u,amount)=>damage.set(u.id,(damage.get(u.id)||0)+amount);
  for(const u of living){
    const s=TYPES[u.type], foe=1-u.side;
    let target=null,dist=Infinity;
    for(const v of living){
      if(v.side===u.side)continue;
      const d=Math.abs(v.pos-u.pos);
      if(d<dist||(d===dist&&target&&v.id<target.id)){target=v;dist=d;}
    }
    const unitInRange=target&&dist<=s.range*SCALE;
    const hqInRange=g.hq&&Math.abs(HQ[foe]-u.pos)<=s.range*SCALE;
    if(unitInRange||hqInRange){
      if(g.tick<u.ready)continue;
      u.ready=g.tick+Math.round(s.interval*HZ);
      if(unitInRange){
        hurt(target,s.damage);
        if(u.type==="pulse")for(const v of living)if(v.side===foe&&v!==target&&Math.abs(v.pos-target.pos)<=2*SCALE)hurt(v,s.damage);
        effects.push({from:u.pos,to:target.pos,targetType:target.type,side:u.side,type:u.type,tick:g.tick});
      }else{
        hqDamage[foe]+=s.damage;
        effects.push({from:u.pos,to:HQ[foe],side:u.side,type:u.type,tick:g.tick});
      }
    }else if(u.born!==g.tick){
      const move=s.speed*SCALE/HZ*(u.side===0?1:-1);
      const next=Math.max(0,Math.min(60*SCALE,u.pos+move));
      moves.push([u,next]);
    }
  }
  for(const [u,pos] of moves)u.pos=pos;
  for(const u of living)u.hp-=damage.get(u.id)||0;
  g.units=living.filter(u=>u.hp>0);
  for(let i=0;i<2;i++)g.sides[i].hp=Math.max(0,g.sides[i].hp-hqDamage[i]);
  g.effects=g.effects.filter(e=>g.tick-e.tick<5).concat(effects);
}
function tick(g){
  if(g.phase!=="running")return false;
  g.tick++;
  if(g.tick%INCOME===0)for(const s of g.sides)s.cash+=50;
  if(g.bot&&(g.tick===5*HZ||(g.wave>0&&g.tick%WAVE===25*HZ)))botAct(g);
  if(g.tick%WAVE===0)spawn(g);
  resolveCombat(g);
  const [a,b]=g.sides.map(s=>s.hp);
  if((g.hq&&(!a||!b))||g.tick>=LIMIT){
    g.phase="ended";g.winner=a===b?"draw":a>b?"human":"bot";
    g.reason=!a&&!b?"both-hq":!a||!b?"hq":"time";
  }
  return true;
}
const api={HZ,WAVE,INCOME,LIMIT,SCALE,TYPES,KEYS,create,start,pause,action,preview,makeUnit,tick};
if(typeof module!=="undefined")module.exports=api;else root.Engpass=api;
})(globalThis);
