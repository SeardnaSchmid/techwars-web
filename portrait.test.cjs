const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const engine = require("./engine.js");

class Element {
  constructor() {
    this.children = []; this.attributes = {}; this.dataset = {};
    this.handlers = {}; this.clientWidth = 360; this.clientHeight = 280;
    this.textContent = ""; this.disabled = false;
  }
  append(...children) { this.children.push(...children); }
  replaceChildren() { this.children = []; }
  addEventListener(name, callback) { this.handlers[name] = callback; }
  setAttribute(name, value) { this.attributes[name] = value; }
  getAttribute(name) { return this.attributes[name]; }
  click() { if (!this.disabled) this.onclick?.(); }
  getContext() { return { setTransform(){},fillRect(){},strokeRect(){},fillText(){} }; }
  getBoundingClientRect() { return { left:0,top:0,width:this.clientWidth,height:this.clientHeight }; }
}

function loadPortrait() {
  const elements = new Map();
  const el = (id) => {
    if (!elements.has(id)) elements.set(id,new Element());
    return elements.get(id);
  };
  const ctx=vm.createContext({
    TechWars:engine, document:{getElementById:el,createElement:()=>new Element()},
    matchMedia:()=>({matches:true}), devicePixelRatio:2, requestAnimationFrame:()=>{}
  });
  const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  vm.runInContext(script,ctx);
  return {el,run:(s)=>vm.runInContext(s,ctx)};
}

test("Hochformat: auf eine Bahn tippen, bauen und nach Eroberung gezielt aufrüsten",()=>{
  const {el,run}=loadPortrait();
  assert.ok(el("builds").children.every(b=>b.disabled));
  el("start").click();
  el("field").handlers.click({clientX:35,clientY:120});
  assert.equal(el("lanes").children[0].getAttribute("aria-pressed"),"true");
  assert.ok(run("layout().point(800,0)[1] < layout().point(100,0)[1]"));
  el("builds").children[0].click();
  assert.equal(el("gold").textContent,"Gold: 60");
  const upgrade=el("upgrades").children[0];
  assert.match(upgrade.textContent,/Infanterie-Tech nötig/);
  upgrade.click();
  assert.equal(el("gold").textContent,"Gold: 60");
  run("game.points[0].owner=0; game.sides[0].gold=140; refresh()");
  assert.equal(upgrade.getAttribute("aria-disabled"),"false");
  assert.equal(el("lanes").children[0].children[1].textContent,"Deins");
  upgrade.click();
  assert.match(upgrade.textContent,/Aktiv/);
  assert.match(el("note").textContent,/Gardist/);
  assert.equal(el("gold").textContent,"Gold: 40");
  assert.equal(run("game.sides[0].buildings[0].upgraded"),true);
  el("pause").click(); assert.equal(el("pause").textContent,"Fortsetzen");
  el("start").click(); assert.equal(el("gold").textContent,"Gold: 120");
  assert.ok(el("builds").children.every(b=>!b.disabled));
});

test("Hochformat: belegten Bauplatz antippen und Produktion umrüsten",()=>{
  const {el,run}=loadPortrait();
  el("start").click();el("builds").children[0].click();
  el("refit-list").children[0].click();
  const siege=el("refit-options").children.find(b=>b.textContent.includes("Werkstatt"));
  assert.equal(siege.disabled,false);
  siege.click();assert.match(el("refit-readout").textContent,/Umbau zu Werkstatt/);
  assert.match(el("upgrades").children[0].textContent,/Umbau läuft/);
  assert.equal(el("gold").textContent,"Gold: 5");
  run("while(game.time<6) W.step(game,.05); refresh()");
  assert.match(el("refit-list").children[0].textContent,/Werkstatt/);
});
