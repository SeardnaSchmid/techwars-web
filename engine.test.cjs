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
test("Kontrolle über das Relais ermöglicht genau ein Upgrade",()=>{
  const g=create();g.nextBot=Infinity;g.sides[0].gold=500;
  assert.equal(upgrade(g,0),false);
  assert.equal(build(g,0,1,"tank"),true);
  advance(g,17);
  assert.equal(g.owner,0);
  assert.equal(upgrade(g,0),true);
  assert.equal(upgrade(g,0),false);
  advance(g,6);assert.ok(g.units.some(u=>u.level===1&&u.hp>47));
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
