const test=require("node:test");
const assert=require("node:assert/strict");
const {create,build,step,upgrade}=require("./engine.js");
function advance(g, seconds){for(let i=0;i<Math.round(seconds*20);i++) step(g,.05);}
test("Bau kostet Gold und produziert automatisch auf der gewählten Bahn",()=>{
  const g=create();
  assert.equal(build(g,0,9,"tank"),false);
  assert.equal(build(g,0,0,"tank"),true);
  assert.equal(g.sides[0].gold,30);
  assert.equal(build(g,0,1,"tank"),false);
  advance(g,1.1);
  assert.equal(g.units.length,1);
  assert.equal(g.units[0].lane,0);
});
test("Tech wird je Bahn unabhängig erobert und bleibt ohne Truppen beim Besitzer",()=>{
  const g=create();g.nextBot=Infinity;g.sides[0].gold=500;
  assert.equal(build(g,0,0,"tank"),true);
  advance(g,26);
  assert.deepEqual(g.points.map(p=>p.owner),[0,null,null]);
  g.units=[];
  advance(g,.1);
  assert.equal(g.points[0].owner,0);
});
test("Umkämpfter Tech-Punkt hält Fortschritt an und kann zurückerobert werden",()=>{
  const g=create();g.nextBot=Infinity;
  const unit=(side)=>({side,lane:1,type:"tank",x:450,hp:10000,maxHp:10000,hit:0,upgraded:false});
  g.units=[unit(0)];
  advance(g,1);
  const started=g.points[1].progress;
  g.units.push(unit(1));
  advance(g,3);
  assert.equal(g.points[1].progress,started);
  assert.equal(g.points[1].contested,true);
  g.units=[unit(0)];advance(g,3);
  assert.equal(g.points[1].owner,0);
  g.units=[unit(1)];advance(g,3);
  assert.equal(g.points[1].owner,1);
});
test("Upgrades sind gebäudespezifisch und gelten nur für neue Einheiten",()=>{
  const g=create();g.nextBot=Infinity;g.sides[0].gold=500;
  assert.equal(build(g,0,0,"soldier"),true);
  assert.equal(build(g,0,0,"soldier"),true);
  const [a,b]=g.sides[0].buildings;
  assert.equal(upgrade(g,0,a.id),false);
  advance(g,1.1);
  g.points[0].owner=0;
  const gold=g.sides[0].gold;
  assert.equal(upgrade(g,0,a.id),true);
  assert.equal(g.sides[0].gold,gold-100);
  assert.equal(upgrade(g,0,a.id),false);
  assert.ok(g.units.every(u=>!u.upgraded&&u.hp===24));
  g.points[0].owner=1;
  assert.equal(upgrade(g,0,b.id),false);
  advance(g,4);
  assert.ok(g.units.some(u=>u.source===a.id&&u.upgraded&&u.hp===33));
  assert.ok(g.units.filter(u=>u.source===b.id).every(u=>!u.upgraded));
});
test("Falscher Tech-Punkt und zu wenig Gold schalten kein Upgrade frei",()=>{
  const g=create();g.nextBot=Infinity;
  assert.equal(build(g,0,2,"air"),true);
  const [b]=g.sides[0].buildings;
  g.points[0].owner=0;g.sides[0].gold=200;
  assert.equal(upgrade(g,0,b.id),false);
  g.points[2].owner=0;g.sides[0].gold=114;
  assert.equal(upgrade(g,0,b.id),false);
  assert.equal(g.sides[0].gold,114);
});
test("Einheiten zerstören das HQ; danach ist das Spiel eingefroren",()=>{
  const g=create();g.nextBot=Infinity;
  assert.equal(build(g,0,0,"air"),true);
  advance(g,100);assert.equal(g.winner,0);
  const t=g.time;step(g,.05);assert.equal(g.time,t);
  assert.equal(build(g,0,0,"air"),false);
});
test("Der Bot kann ein untätiges HQ besiegen",()=>{
  const g=create();
  advance(g,180);assert.equal(g.winner,1);
});
