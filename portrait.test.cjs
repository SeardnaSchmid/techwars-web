"use strict";
const vm=require("node:vm"), fs=require("node:fs"), path=require("node:path"), assert=require("node:assert/strict"), test=require("node:test");
const W=require("./engine.js");
class El {
 constructor(){this.children=[];this.attrs={};this.textContent="";this.disabled=false;this.hidden=false;this.clientWidth=390;this.clientHeight=185;}
 append(...nodes){this.children.push(...nodes);}
 focus(){this.focused=true;}
 setAttribute(k,v){this.attrs[k]=v;}
 getAttribute(k){return this.attrs[k];}
 click(){if(!this.disabled)this.onclick?.();}
 getContext(){return new Proxy({},{get:(_,p)=>typeof p==="string"?()=>{}:undefined,set:()=>true});}
}
function display(){
 const els=new Map(),$=id=>{if(!els.has(id))els.set(id,new El());return els.get(id);};
 let next=null,now=0;
 const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 vm.runInNewContext(script,{Engpass:W,document:{getElementById:$,createElement:()=>new El(),addEventListener(){}},
  devicePixelRatio:2,window:{},matchMedia:()=>({matches:true}),requestAnimationFrame:cb=>{next=cb;}});
 const advance=(s)=>{const end=now+s*1000;while(now<end){now+=50;next(now);}};
 return {el:$,advance};
}
test("Handy-Bedienfolge: Kauf, Meldung, Welle, Pause, Verkauf, Partieende und Revanche",()=>{
 const {el,advance}=display();
 assert.equal(el("start").disabled,false);
 el("start").click();el("offers").children[0].click();
 assert.equal(el("cash").textContent,"100");assert.match(el("next").textContent,/1 Wächter/);
 el("slots").children[1].click();el("offers").children[1].click();
 assert.match(el("note").textContent,/fehlen 50/);assert.equal(el("cash").textContent,"100");
 advance(30.1);
 assert.match(el("last").textContent,/1 Wächter/);
 el("pause").click();const time=el("clock").textContent;
 advance(2);assert.equal(el("clock").textContent,time);
 el("pause").click();el("slots").children[0].click();assert.match(el("sell").textContent,/\+50/);
 el("sell").click();assert.match(el("next").textContent,/keine Einheiten/);
 advance(250);assert.equal(el("result").hidden,false);assert.equal(el("outcome").textContent,"Niederlage");
 assert.match(el("reason").textContent,/Dein HQ ist gefallen/);
 el("rematch").click();assert.equal(el("result").hidden,true);
 assert.equal(el("clock").textContent,"12:00");assert.equal(el("countdown").textContent,"0:30");
 assert.equal(el("cash").textContent,"200");assert.equal(el("player").textContent,"1.000");assert.equal(el("bot").textContent,"1.000");
 assert.ok(el("slots").children.every(btn=>btn.children[0].textContent.includes("Frei")));
});

test("Schluchtgrafik ist lokal vorhanden und in Pages und Release enthalten",()=>{
 const read=p=>fs.readFileSync(path.join(__dirname,p),"utf8");
 const webp=fs.readFileSync(path.join(__dirname,"canyon-crossing.webp"));
 assert.equal(webp.subarray(8,12).toString(),"WEBP");
 assert.match(read("index.html"),/url\('canyon-crossing\.webp'\)/);
 const workflow=read(".github/workflows/publish.yml");
 assert.match(workflow,/cp index.html engine.js canyon-crossing.webp dist\//);
 assert.match(workflow,/cp index.html engine.js canyon-crossing.webp README.md dist\/techwars-web\//);
});
