"use strict";
/* APEX FPV extra QA tests: edge cases, win/lose paths, combo/hold, input mapping,
   i18n parity, DOM wiring, fuzz invariants, perf. Extracts real logic from index.html. */
const fs=require("fs"),path=require("path");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const m=html.match(/\/\*LOGIC_START\*\/([\s\S]*?)\/\*LOGIC_END\*\//);
if(!m){console.error("FAIL logic block not found");process.exit(1);}
const mod={exports:{}};new Function("module","exports",m[1])(mod,mod.exports);
const L=mod.exports;
let pass=0,fail=0;const ok=(name,cond,extra)=>{cond?pass++:fail++;
  console.log((cond?"PASS":"FAIL")+" "+name+(extra?" — "+extra:""));};
const finiteState=s=>[s.pos.x,s.pos.y,s.pos.z,s.vel.x,s.vel.y,s.vel.z,s.pitch,s.roll,s.yaw,
  s.hull,s.batt,s.voltage,s.signal,s.timeLeft,s.score].every(Number.isFinite);
const hover={pitch:0,roll:0,yaw:0,throttle:0.5};

/* --- determinism / seed --- */
function runSeq(seed,map){const s=L.createState(seed,false,map);s.pos.y+=25;
  for(let i=0;i<600;i++)L.step(s,{pitch:Math.sin(i*0.05),roll:Math.cos(i*0.03),yaw:0.2,throttle:0.62},1/60);
  return s;}
{const a=runSeq(42,"canyon"),b=runSeq(42,"canyon"),c=runSeq(43,"canyon");
 ok("deterministic: same seed identical trajectory",
   JSON.stringify(a.pos)===JSON.stringify(b.pos)&&a.score===b.score&&a.batt===b.batt,
   "pos="+a.pos.x.toFixed(2)+","+a.pos.y.toFixed(2)+","+a.pos.z.toFixed(2));
 ok("different seed changes wind phase",a.windPhase!==c.windPhase,
   a.windPhase.toFixed(2)+" vs "+c.windPhase.toFixed(2));}

/* --- input clamping / dt clamping / invalid input robustness --- */
{const a=L.createState(3,false);a.pos.y+=25;const b=L.createState(3,false);b.pos.y+=25;
 for(let i=0;i<120;i++){L.step(a,{pitch:99,roll:-99,yaw:99,throttle:5},1/60);
   L.step(b,{pitch:1,roll:-1,yaw:1,throttle:1},1/60);}
 ok("extreme inputs clamped to [-1,1]/[0,1]",JSON.stringify(a.pos)===JSON.stringify(b.pos));}
{const a=L.createState(3,false);a.pos.y+=25;const b=L.createState(3,false);b.pos.y+=25;
 L.step(a,{pitch:1,throttle:0.8},10);L.step(b,{pitch:1,throttle:0.8},0.05);
 const c=L.createState(3,false);c.pos.y+=25;const d=L.createState(3,false);d.pos.y+=25;
 L.step(c,hover,0);L.step(d,hover,0.0001);
 ok("dt clamped to [0.0001,0.05] (no spiral of death)",
   JSON.stringify(a.pos)===JSON.stringify(b.pos)&&JSON.stringify(c.pos)===JSON.stringify(d.pos));}
{let threw=false;const s=L.createState(3,false);s.pos.y+=20;
 try{L.step(s,undefined,1/60);L.step(s,{throttle:NaN,pitch:NaN,roll:"x"},NaN);
     L.step(s,{throttle:Infinity},1/60);}catch(e){threw=true;}
 ok("invalid input (undefined/NaN/dt=NaN) does not throw or poison state",
   !threw&&finiteState(s),"t="+s.t.toFixed(3)+" batt="+s.batt.toFixed(1));}

/* --- lose paths: hull / battery / time + frozen after end --- */
{const s=L.createState(3,false);s.hull=5;s.pos.y+=40;s.vel.y=-25;let lost=0;
 for(let i=0;i<180;i++){L.step(s,{throttle:0},1/60);lost+=s.events.filter(e=>e==="lost").length;}
 const snap=JSON.stringify([s.pos,s.t,s.score]);
 for(let i=0;i<60;i++)L.step(s,{pitch:1,throttle:1,boost:true},1/60);
 ok("lose by hull destruction, reason=hull, lost fired once, state frozen after",
   s.phase===5&&s.reason==="hull"&&lost===1&&JSON.stringify([s.pos,s.t,s.score])===snap&&s.events.length===0,
   "hull="+s.hull);}
{const s=L.createState(3,false);s.pos.y+=20;s.batt=0.01;
 L.step(s,{throttle:1,boost:true},0.05);
 ok("lose by battery depletion, reason=battery",s.phase===5&&s.reason==="battery"&&s.batt===0);}
{const s=L.createState(3,false);s.timeLeft=0.01;L.step(s,hover,1/60);
 ok("lose by timeout, reason=time, clock clamped at 0",
   s.phase===5&&s.reason==="time"&&s.timeLeft===0);}

/* --- win path: slow pad landing only in phase 3 --- */
function padLanding(phase,vy){const s=L.createState(3,false);s.phase=phase;
  s.pos={x:s.world.pad.x,y:s.world.pad.y+0.7,z:s.world.pad.z};s.vel={x:0,y:vy,z:0};
  for(let i=0;i<60&&s.phase===phase;i++)L.step(s,{throttle:0.3},1/60);return s;}
{const s=padLanding(3,-2);
 ok("slow pad landing in phase 3 wins + bonus score",s.phase===4&&s.score>5300,"score="+s.score);}
{const s=padLanding(3,-10);
 ok("fast pad slam in phase 3 does NOT win, damages hull",s.phase===3&&s.hull<100,"hull="+Math.round(s.hull));}
{const s=padLanding(2,-2);
 ok("pad landing before delivery (phase 2) does NOT win",s.phase===2);}
{const s=L.createState(3,false);s.phase=3;
 s.pos={x:s.world.pad.x+20,y:s.world.pad.y+0.7,z:s.world.pad.z};s.vel={x:0,y:-2,z:0};
 for(let i=0;i<60;i++)L.step(s,{throttle:0.3},1/60);
 ok("landing 20m off pad in phase 3 does NOT win",s.phase===3);}

/* --- gates: order, perfect, combo chain/expiry/cap --- */
{const s=L.createState(3,false);const g=L.WORLD.gates[1];
 s.pos={x:g.x,y:g.y,z:g.z};s.vel={x:0,y:0,z:0};L.step(s,hover,1/60);
 ok("touching gate 2 before gate 1 scores nothing",s.gatesDone===0&&s.score===0);}
{const s=L.createState(3,false);const g0=L.WORLD.gates[0],g1=L.WORLD.gates[1];
 s.pos={x:g0.x,y:g0.y,z:g0.z};s.vel={x:0,y:0,z:0};L.step(s,hover,1/60);
 const after1=s.score;
 s.pos={x:g1.x,y:g1.y,z:g1.z};s.vel={x:0,y:0,z:0};L.step(s,hover,1/60);
 ok("perfect center 520, chained gate combo x2 = +1040",
   after1===520&&s.combo===2&&s.score===1560&&s.perfect===2,"score="+s.score);}
{const s=L.createState(3,false);s.combo=4;s.comboT=0.01;
 for(let i=0;i<5;i++)L.step(s,hover,1/60);
 const g=L.WORLD.gates[0];s.pos={x:g.x,y:g.y,z:g.z};s.vel={x:0,y:0,z:0};L.step(s,hover,1/60);
 ok("combo expires after window, next gate back to x1",s.combo===1&&s.score===520);}
{const s=L.createState(3,false);s.combo=5;s.comboT=9;const g=L.WORLD.gates[0];
 s.pos={x:g.x,y:g.y,z:g.z};s.vel={x:0,y:0,z:0};L.step(s,hover,1/60);
 ok("combo capped at x5",s.combo===5&&s.score===2600);}

/* --- pickup / deliver hold mechanics --- */
{const s=L.createState(3,false);s.phase=1;
 s.pos={x:s.world.medkit.x,y:s.world.medkit.y,z:s.world.medkit.z};s.vel={x:0,y:0,z:0};
 for(let i=0;i<90&&s.phase===1;i++)L.step(s,hover,1/60);
 ok("slow hover 1s picks up medkit (+800, phase 2)",s.phase===2&&s.score===800);}
{const s=L.createState(3,false);s.phase=2;
 s.pos={x:s.world.hiker.x,y:s.world.hiker.y+1,z:s.world.hiker.z};s.vel={x:0,y:0,z:0};
 for(let i=0;i<90&&s.phase===2;i++)L.step(s,hover,1/60);
 ok("slow hover delivers to hiker (+1200, phase 3)",s.phase===3&&s.score===1200);}
{const s=L.createState(3,false);s.phase=1;
 s.pos={x:s.world.medkit.x,y:s.world.medkit.y,z:s.world.medkit.z};s.vel={x:0,y:0,z:0};
 for(let i=0;i<30;i++)L.step(s,hover,1/60);const h1=s.hold;
 s.pos.x+=60;for(let i=0;i<12;i++)L.step(s,hover,1/60);
 ok("hold progress decays when leaving pickup zone",h1>0.4&&s.hold<h1-0.25&&s.phase===1,
   "hold "+h1.toFixed(2)+"->"+s.hold.toFixed(2));}

/* --- battery / voltage analytic rates --- */
function drain(inp,secs){const s=L.createState(3,false);s.pos.y+=30;
  for(let i=0;i<secs*60;i++)L.step(s,inp,1/60);return 100-s.batt;}
{const d0=drain({throttle:0},10),dH=drain(hover,10),dB=drain({throttle:1,boost:true},10);
 ok("battery drain rates idle/hover/boost-full ≈1.6/3.4/17.3 per 10s",
   Math.abs(d0-1.6)<0.05&&Math.abs(dH-3.4)<0.05&&Math.abs(dB-17.3)<0.1,
   d0.toFixed(2)+"/"+dH.toFixed(2)+"/"+dB.toFixed(2));}
{const s=L.createState(3,false);s.pos.y+=20;L.step(s,{throttle:0},1/60);
 ok("full battery idle voltage ≈16.8V (4S)",Math.abs(s.voltage-16.8)<0.05,s.voltage.toFixed(2)+"V");}

/* --- flight model edges --- */
{const a=L.createState(3,true);a.pos.y+=60;a.pitch=Math.PI;
 const b=L.createState(3,false);b.pos.y+=60;
 for(let i=0;i<30;i++){L.step(a,{throttle:1},1/60);L.step(b,{throttle:1},1/60);}
 ok("acro inverted thrust pushes down, angle full throttle climbs",
   a.vel.y<-4&&b.vel.y>2,"vy acro="+a.vel.y.toFixed(1)+" angle="+b.vel.y.toFixed(1));}
{const s=L.createState(3,false);s.pos.y+=30;s.pitch=0.66;s.roll=-0.66;
 for(let i=0;i<120;i++)L.step(s,hover,1/60);
 ok("angle mode self-levels when sticks released",Math.abs(s.pitch)<0.05&&Math.abs(s.roll)<0.05,
   "pitch="+s.pitch.toFixed(3));}
{const s=L.createState(3,false);s.pos.y+=30;
 for(let i=0;i<60;i++)L.step(s,{yaw:1,throttle:0.5},1/60);
 const yawAfter=s.yaw;
 for(let i=0;i<120;i++)L.step(s,{pitch:1,throttle:0.65},1/60);
 ok("yaw right turns heading east, forward pitch then moves +x",
   yawAfter>1&&s.vel.x>4,"yaw="+yawAfter.toFixed(2)+" vx="+s.vel.x.toFixed(1));}
{const s=L.createState(3,false);s.pos={x:214,y:119,z:-244};s.vel={x:60,y:60,z:-60};
 L.step(s,{throttle:1},0.05);
 ok("world bounds clamp x/z/ceiling",s.pos.x<=215&&s.pos.z>=-245&&s.pos.y<=120,
   s.pos.x+","+s.pos.y+","+s.pos.z);}
{const lo=L.createState(3,false);lo.pos.y=L.terrainH(lo.pos.x,lo.pos.z)+1;
 const hi=L.createState(3,false);hi.pos.y=L.terrainH(hi.pos.x,hi.pos.z)+25;
 L.step(lo,hover,0.05);L.step(hi,hover,0.05);
 ok("ground effect: stronger lift at 1m than 25m",lo.vel.y>hi.vel.y+0.03,
   "vy "+hi.vel.y.toFixed(3)+"->"+lo.vel.y.toFixed(3));}
{const s=L.createState(3,false);s.pos.y=100;
 for(let i=0;i<60*20;i++)L.step(s,{pitch:1,throttle:1,boost:true},1/60);
 const spd=Math.hypot(s.vel.x,s.vel.y,s.vel.z);
 ok("drag caps boost terminal speed (25<spd<45)",spd>25&&spd<45&&finiteState(s),
   "spd="+spd.toFixed(1)+" batt="+s.batt.toFixed(0));}
{const posAt=hz=>{const s=L.createState(3,false);s.pos.y+=25;
   for(let i=0;i<hz*4;i++)L.step(s,{pitch:0.7,roll:0.3,yaw:0.2,throttle:0.65},1/hz);return s.pos;};
 const a=posAt(30),b=posAt(120),d=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
 ok("frame-rate independence 30Hz vs 120Hz within 1m after 4s",d<1,"drift="+d.toFixed(2)+"m");}

/* --- collisions: slow bump vs flyover vs center push-out --- */
{const o=L.WORLD.obstacles[0];const s=L.createState(3,false);
 s.pos={x:o.x-o.r-1.2,y:L.terrainH(o.x,o.z)+8,z:o.z};s.vel={x:3,y:0,z:0};let bump=false;
 for(let i=0;i<60;i++){L.step(s,hover,1/60);if(s.events.includes("bump"))bump=true;}
 ok("slow obstacle contact = bump, no hull damage",bump&&s.hull===100);}
{const o=L.WORLD.obstacles[0];const s=L.createState(3,false);
 s.pos={x:o.x-o.r-14,y:L.terrainH(o.x,o.z)+o.h+6,z:o.z};s.vel={x:16,y:0,z:0};let hit=false;
 for(let i=0;i<90;i++){L.step(s,hover,1/60);
   if(s.events.includes("crash")||s.events.includes("bump"))hit=true;}
 ok("flyover above obstacle top = no collision",!hit&&s.hull===100&&s.pos.x>o.x);}
{const o=L.WORLD.obstacles[0];const s=L.createState(3,false);
 s.pos={x:o.x,y:L.terrainH(o.x,o.z)+8,z:o.z};s.vel={x:0,y:0,z:0};L.step(s,hover,1/60);
 const d=Math.hypot(s.pos.x-o.x,s.pos.z-o.z);
 ok("spawned at obstacle center pushes out to rim, finite",d>=o.r&&finiteState(s),"d="+d.toFixed(2));}

/* --- patrol AI edges --- */
{const s=L.createState(3,false);s.pos.y+=22;
 s.patrols[0].x=s.pos.x+2;s.patrols[0].y=s.pos.y;s.patrols[0].z=s.pos.z;
 L.step(s,hover,1/60);
 ok("patrol contact: -8 hull, knockback, patrol stunned 3.5s",
   s.hull===92&&s.patrols[0].stun>3&&Math.abs(s.vel.x)>3,"hull="+s.hull+" stun="+s.patrols[0].stun);}
{const s=L.createState(3,false);s.pos.y+=22;let maxSpd=0;
 for(let i=0;i<60*20;i++){L.step(s,hover,1/60);
   for(const p of s.patrols)maxSpd=Math.max(maxSpd,Math.hypot(p.vx,p.vy,p.vz));}
 ok("patrol speed capped (chase maxV=11)",maxSpd<=11.6,"max="+maxSpd.toFixed(1));}

/* --- wind / signal / grade / targetOf --- */
{const mk=map=>{const s=L.createState(5,false,map);s.t=0;s.windPhase=1;
   s.pos={x:0,y:60,z:0};s.vel={x:0,y:0,z:0};L.step(s,hover,0.05);return s;};
 const a=mk("canyon"),b=mk("oasis");
 ok("oasis wind gust stronger than canyon (x1.35)",
   Math.abs(b.vel.x)>Math.abs(a.vel.x)*1.2,
   "vx "+a.vel.x.toFixed(3)+"->"+b.vel.x.toFixed(3));}
{const sigAt=d=>{const s=L.createState(3,false);
   s.pos={x:s.world.pad.x+d,y:40,z:s.world.pad.z};L.step(s,hover,1/60);return s.signal;};
 const s0=sigAt(0),s50=sigAt(50),s100=sigAt(100),s200=sigAt(200);
 ok("signal monotonic decreasing, clamped [4,100]",
   s0>s50&&s50>s100&&s100>s200&&s200>=4&&s0<=100,
   [s0,s50,s100,s200].map(v=>Math.round(v)).join(">"));}
{const g=v=>L.gradeOf({score:v});
 ok("grade boundaries S/A/B/C exact",
   g(10500)==="S"&&g(10499)==="A"&&g(8600)==="A"&&g(8599)==="B"&&g(6200)==="B"&&g(6199)==="C");}
{const s=L.createState(3,false,"oasis");const W=s.world;let all=true;
 s.phase=0;all&&=L.targetOf(s)===W.gates[0];
 s.phase=1;all&&=L.targetOf(s)===W.medkit;
 s.phase=2;all&&=L.targetOf(s)===W.hiker;
 s.phase=3;const t=L.targetOf(s);all&&=t.x===W.pad.x&&t.z===W.pad.z;
 ok("targetOf follows mission phase on oasis",all);}

/* --- map geometry sanity (both maps) --- */
for(const map of["canyon","oasis"]){
 const W=L.MAPS[map];let finite=true;
 for(let x=-260;x<=260;x+=20)for(let z=-260;z<=260;z+=20)
   if(!Number.isFinite(L.terrainH(x,z,map)))finite=false;
 const gatesClear=W.gates.every(g=>g.y>L.terrainH(g.x,g.z,map)+4);
 const gateObs=W.gates.every(g=>W.obstacles.every(o=>Math.hypot(g.x-o.x,g.z-o.z)>o.r+3));
 const padClear=W.obstacles.every(o=>Math.hypot(W.pad.x-o.x,W.pad.z-o.z)>o.r+8);
 const objClear=[W.medkit,W.hiker].every(t=>W.obstacles.every(o=>Math.hypot(t.x-o.x,t.z-o.z)>o.r+2));
 ok(map+": terrain finite on grid, gates above ground, no obstacle overlaps pad/gates/objectives",
   finite&&gatesClear&&gateObs&&padClear&&objClear&&W.gates.length===6);
}

/* --- touch/keyboard input mapping (extracted readInput, Mode-2 sticks) --- */
{const src=html.match(/(?:const dz=[\s\S]*?\n)?const expo=[\s\S]*?\nfunction readInput\(\)\{[\s\S]*?\n\}/);
 ok("readInput+expo extractable",!!src);
 if(src){
  const keys={},stickIn={lx:0,ly:0,rx:0,ry:0},boostHeld={v:false};
  const readInput=new Function("keys","stickIn","boostHeld","L",
    src[0]+";return readInput;")(keys,stickIn,boostHeld,L);
  const reset=()=>{Object.assign(stickIn,{lx:0,ly:0,rx:0,ry:0});
    for(const k in keys)delete keys[k];boostHeld.v=false;};
  reset();stickIn.ry=-1;const up=readInput();
  reset();stickIn.ry=1;const down=readInput();
  reset();stickIn.rx=1;const right=readInput();
  reset();stickIn.lx=1;stickIn.ly=-1;const leftUp=readInput();
  reset();stickIn.ly=1;const thrDown=readInput();
  reset();keys.KeyW=true;const w=readInput();
  reset();keys.KeyS=true;keys.Space=true;const sKey=readInput();
  reset();stickIn.ry=-0.5;const half=readInput();
  ok("Mode-2 right stick UP = pitch forward (same as W), DOWN = backward",
     up.pitch>0.9&&down.pitch<-0.9&&w.pitch===1,
     "up="+up.pitch.toFixed(2)+" down="+down.pitch.toFixed(2)+" W="+w.pitch);
  ok("sticks: roll right+, yaw right+, left stick up=full throttle, down=zero",
     right.roll>0.9&&leftUp.yaw>0.9&&leftUp.throttle===1&&thrDown.throttle===0);
  ok("keyboard S=backward, Space=boost, expo softens half stick",
     sKey.pitch===-1&&sKey.boost===true&&half.pitch>0.3&&half.pitch<0.5,
     "half="+half.pitch.toFixed(2));
 }}

/* --- i18n parity + DOM wiring + syntax --- */
{const mm=html.match(/const I18N=(\{[\s\S]*?\n\});\nlet lang/);
 const I18N=new Function("return "+mm[1])();
 const keysOf=(o,p="",out=[])=>{for(const k of Object.keys(o)){const v=o[k];
   out.push(p+k+(Array.isArray(v)?"["+v.length+"]":""));
   if(v&&typeof v==="object"&&!Array.isArray(v))keysOf(v,p+k+".",out);
   if(Array.isArray(v))v.forEach((e,i)=>{if(e&&typeof e==="object")keysOf(e,p+k+"["+i+"].",out);});}
   return out;};
 const ka=keysOf(I18N.ar),ke=keysOf(I18N.en);
 ok("i18n AR/EN key+array parity ("+ka.length+" keys), rtl/ltr, lose reasons complete",
   ka.length===ke.length&&ka.every(k=>ke.includes(k))&&
   I18N.ar.dir==="rtl"&&I18N.en.dir==="ltr"&&
   ["hull","battery","time"].every(r=>I18N.ar.lose[r]&&I18N.en.lose[r])&&
   I18N.ar.cam.length===4&&I18N.en.stats.length===6);}
{const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(x=>x[1]);
 const refs=[...new Set([...html.matchAll(/\$\("([^"]+)"\)/g)].map(x=>x[1]))];
 ok("DOM: "+refs.length+" $() refs all exist, no duplicate ids ("+ids.length+" ids)",
   refs.every(r=>ids.includes(r))&&new Set(ids).size===ids.length);}
{let syntaxOk=true;
 try{const logic=html.match(/<script>([\s\S]*?)<\/script>/)[1];
     new Function(logic);
     const modSrc=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]
       .replace(/^import .*$/gm,"");
     new Function(modSrc);
     JSON.parse(html.match(/<script type="importmap">([^<]+)<\/script>/)[1]);
 }catch(e){syntaxOk=false;console.log("  syntax error: "+e.message);}
 ok("both script blocks parse, importmap is valid JSON",syntaxOk);}
ok("regression: blur clears stuck keys/boost",
   /addEventListener\("blur"/.test(html));
ok("regression: end-screen timer cleared on restart (no overlay over new game)",
   /clearTimeout\(endTimer\)/.test(html)&&/endTimer=setTimeout/.test(html));
ok("regression: localStorage access guarded (sandboxed iframe safe)",
   /const lsGet=/.test(html)&&!/[^a-zA-Z]localStorage\.(get|set)Item/.test(
     html.replace(/try\{return localStorage\.getItem[^}]*\}/,"")
         .replace(/try\{localStorage\.setItem[^}]*\}/,"")));
ok("visibilitychange auto-pause + resize handler present",
   html.includes("visibilitychange")&&html.includes('"resize"'));

/* --- fuzz invariants, both maps x both modes --- */
for(const map of["canyon","oasis"])for(const acro of[false,true]){
 const rng=L.mulberry(acro?777:123);let s=L.createState(9,acro,map),restarts=0,bad="";
 let inp=hover;
 for(let i=0;i<15000;i++){
   if(i%30===0)inp={pitch:rng()*2-1,roll:rng()*2-1,yaw:rng()*2-1,
     throttle:rng(),boost:rng()<0.3};
   L.step(s,inp,1/60);
   if(!finiteState(s)){bad="non-finite @"+i;break;}
   if(s.hull<0||s.hull>100||s.batt<0||s.batt>100||s.signal<4||s.signal>100||
      s.timeLeft<0||s.phase<0||s.phase>5||Math.abs(s.pos.x)>215||
      s.pos.z<-245||s.pos.z>215||s.pos.y>120){bad="range @"+i;break;}
   if(s.phase>=4){restarts++;s=L.createState(9+restarts,acro,map);}
 }
 ok("fuzz 15000 steps "+map+"/"+(acro?"acro":"angle")+" invariants hold",
   !bad,"restarts="+restarts+(bad?" "+bad:""));
}

/* --- perf: logic step cost --- */
{let s=L.createState(11,false,"oasis");s.pos.y+=25;const N=60000;
 const t0=process.hrtime.bigint();
 for(let i=0;i<N;i++){L.step(s,{pitch:0.6,roll:0.2,yaw:0.1,throttle:0.7,boost:i%3===0},1/60);
   if(s.phase>=4){s=L.createState(11+i,false,"oasis");s.pos.y+=25;}}
 const ms=Number(process.hrtime.bigint()-t0)/1e6;
 ok("perf: "+N+" logic steps < 3000ms",ms<3000,
   ms.toFixed(0)+"ms total, "+(ms/N*1000).toFixed(1)+"us/step, "+
   Math.round(N/(ms/1000)).toLocaleString()+" steps/s");}

console.log("\n"+pass+"/"+(pass+fail)+" PASS");
process.exit(fail?1:0);
