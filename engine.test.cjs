"use strict";
const W=require("./engine.js");
const assert=require("node:assert/strict");
const test=require("node:test");
const tickTo=(g,s)=>{while(g.tick<s*W.HZ&&g.phase==="running")W.tick(g);};
const game=(bot=false,hq=true)=>{const g=W.create({bot,hq});W.start(g);return g;};
const buy=(g,slot,k="guard",s=0)=>W.action(g,s,slot,"buy",k);
const act=(g,slot,kind,s=0)=>W.action(g,s,slot,kind);
const add=(g,s,k,x=30,slot=0)=>W.makeUnit(g,s,k,x*W.SCALE,false,slot);

test("Abnahme 1: zwei Wachposten und die Zahlungen bei 10, 20 und 30 Sekunden",()=>{
 const g=game();
 assert.ok(buy(g,0).ok);assert.ok(buy(g,1).ok);assert.equal(g.sides[0].cash,0);
 tickTo(g,10);assert.equal(g.sides[0].cash,50);
 tickTo(g,20);assert.equal(g.sides[0].cash,100);
 tickTo(g,29.95);assert.equal(g.units.length,0);
 tickTo(g,30);assert.equal(g.sides[0].cash,150);
 assert.equal(g.wave,1);assert.deepEqual(g.lastWave[0],{guard:2,pulse:0,ranged:0});
 assert.deepEqual(g.units.map(u=>u.slot),[0,1]);assert.ok(g.units.every(u=>u.pos===3000));
});
test("Abnahme 2: letzter Kauf vor der Welle schlägt erst nachher bestätigten Kauf",()=>{
 const g=game();
 tickTo(g,29.95);assert.ok(buy(g,0).ok);
 tickTo(g,30);assert.equal(g.lastWave[0].guard,1);
 assert.ok(buy(g,1,"ranged").ok);assert.equal(g.lastWave[0].ranged,0);
 tickTo(g,60);assert.deepEqual(g.lastWave[0],{guard:1,pulse:0,ranged:1});
});
test("Abnahme 3: Ausbau gibt nur neu erzeugten Wächtern 180 LP",()=>{
 const g=game();buy(g,0);tickTo(g,30);
 const old=g.units[0];assert.ok(act(g,0,"upgrade").ok);
 assert.equal(old.hp,120);assert.equal(old.maxHp,120);
 assert.equal(g.sides[0].cash,150);assert.equal(act(g,0,"upgrade").ok,false);
 tickTo(g,60);assert.equal(g.units.find(u=>u.id!==old.id).hp,180);
 assert.equal(old.maxHp,120);
});
test("Abnahme 4: Verkauf gibt 100 zurück, entfernt Gebäude, nicht Einheit",()=>{
 const g=game();buy(g,0);tickTo(g,30);act(g,0,"upgrade");
 const old=g.units[0];const cash=g.sides[0].cash;
 assert.equal(act(g,0,"sell").value,100);assert.equal(g.sides[0].cash,cash+100);
 assert.equal(W.preview(g,0).guard,0);assert.equal(g.sides[0].slots[0],null);
 assert.ok(g.units.includes(old));assert.ok(buy(g,0,"pulse").ok);
 tickTo(g,60);assert.deepEqual(g.lastWave[0],{guard:0,pulse:1,ranged:0});
});
test("Abnahme 5: Plätze und Ressourcen bleiben bei ungültigen Käufen unverändert",()=>{
 const g=game();buy(g,0);const cash=g.sides[0].cash;
 assert.match(buy(g,0).message,/belegt/);assert.match(buy(g,1,"pulse").message,/fehlen 50/);
 assert.equal(g.sides[0].cash,cash);assert.equal(g.sides[0].slots[1],null);
});
for(const [a,na,b,nb] of [["guard",3,"ranged",2],["pulse",2,"guard",3],["ranged",2,"pulse",2]]){
 test("Abnahme 6: "+na+" "+a+" besiegen "+nb+" "+b+" bei gleichem Bauwert",()=>{
  assert.equal(na*W.TYPES[a].cost,nb*W.TYPES[b].cost);
  const g=game(false,false);
  for(let i=0;i<na;i++)add(g,0,a,20,i);
  for(let i=0;i<nb;i++)add(g,1,b,40,i);
  tickTo(g,15);assert.ok(g.units.length);assert.ok(g.units.every(u=>u.side===0));
  assert.equal(g.wave,0);
 });
}
test("Abnahme 7: Bot baut vor Welle zwei den Konter einer reinen Wächterwelle",()=>{
 const g=game(true);buy(g,0);buy(g,1);
 tickTo(g,29.95);assert.ok(g.sides[1].slots.some(Boolean));
 tickTo(g,30);assert.equal(W.preview(g,1).pulse,0);assert.equal(g.lastWave[0].guard,2);
 tickTo(g,55);assert.equal(W.preview(g,1).pulse,1);
 tickTo(g,60);assert.equal(g.lastWave[1].pulse,1);
});
test("Abnahme 8: Pause friert laufenden Kampf, Bot, Einkommen und Wellentakt ein",()=>{
 const g=game(true);buy(g,0);tickTo(g,38);assert.ok(g.units.length>=2);
 const tick=g.tick;W.pause(g);const frozen=JSON.stringify(g);
 for(let i=0;i<1000;i++)W.tick(g);
 assert.match(act(g,0,"sell").message,/pausiert/);assert.equal(JSON.stringify(g),frozen);
 W.pause(g);W.tick(g);assert.equal(g.tick,tick+1);
});
test("Abnahme 9: HQ fällt, Doppeltreffer zieht, Zeitlimit wertet erst fällige Treffer",()=>{
 for(const [side,result] of [[0,"human"],[1,"bot"]]){
  const g=game();g.sides[1-side].hp=22;add(g,side,"guard",side===0?59:1);
  W.tick(g);assert.equal(g.winner,result);assert.equal(g.reason,"hq");assert.equal(g.phase,"ended");
 }
 const both=game();
 both.sides.forEach(s=>s.hp=20);add(both,0,"guard",59);add(both,1,"guard",1);
 W.tick(both);assert.equal(both.winner,"draw");assert.equal(both.reason,"both-hq");
 const draw=game();tickTo(draw,720);assert.equal(draw.winner,"draw");assert.equal(draw.reason,"time");
 const time=game();time.tick=W.LIMIT-1;time.sides[1].hp=970;
 add(time,1,"ranged",8);W.tick(time);
 assert.equal(time.sides[0].hp,952);assert.equal(time.winner,"bot");assert.equal(time.reason,"time");
 const fresh=W.create();assert.equal(fresh.tick,0);assert.equal(fresh.wave,0);assert.equal(fresh.winner,null);
 assert.ok(fresh.sides.every(s=>s.cash===200&&s.hp===1000&&s.slots.every(x=>x===null)));
 assert.deepEqual(fresh.units,[]);assert.deepEqual(fresh.lastWave,[{guard:0,pulse:0,ranged:0},{guard:0,pulse:0,ranged:0}]);
});
test("Zeitgleiche Treffer können sich gegenseitig ausschalten",()=>{
 const g=game(false,false);
 const a=add(g,0,"guard",30),b=add(g,1,"guard",30);a.hp=b.hp=22;
 W.tick(g);assert.equal(g.units.length,0);
});
test("Gleichstand beim Abstand priorisiert die frühere ID; Zielwechsel wartet",()=>{
 const g=game(false,false), u=add(g,0,"ranged",30);
 const a=add(g,1,"guard",23,0),b=add(g,1,"guard",37,1);a.hp=40;
 g.units=[u,b,a];W.tick(g);
 assert.ok(!g.units.includes(a));assert.equal(b.hp,120);
 tickTo(g,2);assert.equal(b.hp,120);W.tick(g);assert.equal(b.hp,72);
});
test("Impulsschaden trifft jedes Ziel im Radius einmal, keine Verbündeten",()=>{
 const g=game(false,false);
 add(g,0,"pulse",30);
 const friend=add(g,0,"guard",34), a=add(g,1,"guard",34),b=add(g,1,"guard",36),c=add(g,1,"guard",36.1);
 for(const unit of [friend,a,b,c])unit.ready=100;
 W.tick(g);assert.equal(a.hp,92);assert.equal(b.hp,92);assert.equal(c.hp,120);assert.equal(friend.hp,120);
});
