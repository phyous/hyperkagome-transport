(() => {
'use strict';
const $ = selector => document.querySelector(selector);
const canvas = $('#crystal'), ctx = canvas.getContext('2d');
const display = $('.display'), stage = $('.stage'), play = $('.run');
const media = matchMedia('(prefers-reduced-motion: reduce)');
const chapters = [...document.querySelectorAll('.chapter')];
const buttons = [...document.querySelectorAll('[data-part]')];

// Equilibrium embedding of the 12-site cell. Position of each site is
// the mean of its four neighbors. Coordinates in eighths of a cell.
// The fragment includes complete triangles whose centers lie in a ball.
const basis = [[0,0,0],[1,-2,1],[2,-1,-1],[-1,2,1],[-2,3,3],[0,4,2],
               [2,-3,3],[3,-2,5],[4,-4,4],[4,0,-2],[6,1,-1],[5,2,-3]];
const candidates = [];
for (let i=-2;i<=2;i++) for (let j=-2;j<=2;j++) for (let k=-2;k<=2;k++) {
  for (const [a,b,c] of basis) {
    const x=a+8*i, y=b+8*j, z=c+8*k, r=Math.hypot(x,y,z);
    if (r<10) candidates.push({x,y,z,r});
  }
}
function linked(a,b) {return (a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2===6}
const used=new Set(), faces=[];
for(const [i,a] of candidates.entries()){
  const neighbors=candidates.slice(i+1).filter(b=>linked(a,b));
  for(const [j,b] of neighbors.entries()) for(const c of neighbors.slice(j+1)){
    if(!linked(b,c)) continue;
    const r=Math.hypot(a.x+b.x+c.x,a.y+b.y+c.y,a.z+b.z+c.z)/3;
    if (r>8.75) continue;
    const center=!(a.r*b.r*c.r);
    const warm=(center ? a.x+b.x+c.x>0 : (a.z+b.z+c.z+18)%8<4);
    const pts=[a,b,c];
    for (const p of pts) {
      used.add(p);
      if (!p.center) p.warm=warm;
      if(center) p.center=true;
    }
    faces.push({pts,warm,r,center});
  }
}
const sites=[...used], tau=2*Math.PI;
const colors=['107,223,216','255,185,112'];
const tint=(i,a)=>'rgba('+colors[+i]+','+a+')';
function sprite(warm) {
  const tile=document.createElement('canvas');
  tile.width=tile.height=196;
  const c=tile.getContext('2d');
  let g=c.createRadialGradient(98,98,0,98,98,98);
  for(const [f,a] of [[0,.88],[.19,.68],[.29,.32],[.55,.09],[1,0]])g.addColorStop(f,tint(warm,a));
  c.fillStyle=g;c.fillRect(0,0,196,196);
  g=c.createRadialGradient(92,91,2,97,97,22);
  g.addColorStop(0,'#fff');g.addColorStop(.46,warm?'#fff5d6':'#edfffe');
  g.addColorStop(.77,warm?'#ffce8b':'#7edcd3');g.addColorStop(1,warm?'#b15927':'#298e9c');
  c.beginPath();c.arc(98,98,20,0,tau);c.fillStyle=g;c.fill();
  return tile;
}
const lights=[sprite(false),sprite(true)];
// Cache the static drafting marks so only the lattice needs repainting.
const backdrop=document.createElement('canvas');
backdrop.width=backdrop.height=1200;
{
  const g=backdrop.getContext('2d');
  g.translate(600,600);
  const mist=g.createRadialGradient(0,0,0,0,0,590);
  mist.addColorStop(0,'#1a494e75');mist.addColorStop(.7,'#14373f55');mist.addColorStop(1,'#10313b00');
  g.fillStyle=mist;g.fillRect(-600,-600,1200,1200);
  for(let i=0;i<120;i++){
    const major=i%10===0;
    g.strokeStyle=major?'#afd9dc99':'#97c4cf66';
    g.lineWidth=major?2:1.25;g.beginPath();g.moveTo(552,0);g.lineTo(major?578:562,0);g.stroke();
    g.rotate(tau/120);
  }
  for(const r of [540,420,295]){
    g.setLineDash(r===540?[]:[3,11]);g.strokeStyle='#9bd4e14c';g.lineWidth=1.2;
    g.beginPath();g.arc(0,0,r,0,tau);g.stroke();
  }
  let seed=167;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<600;i++){
    const x=random()*1200-600,y=random()*1200-600;
    g.fillStyle='rgba(189,234,242,'+Math.max(0,random()*.46*(1-Math.hypot(x,y)/800))+')';
    g.beginPath();g.arc(x,y,random()*2.1,0,tau);g.fill();
  }
}
let yaw=-.56, pitch=.32, focused=false, scene='', paused=media.matches;
let visible=true, frame=0, last=0, drag=null;
function paint(){
  const size=Math.min(1600,Math.max(480,Math.round(canvas.clientWidth*Math.min(2.5,devicePixelRatio||1))));
  if(canvas.width!==size) canvas.width=canvas.height=size;
  ctx.setTransform(size/1200,0,0,size/1200,0,0);
  ctx.clearRect(0,0,1200,1200);
  ctx.drawImage(backdrop,0,0);
  ctx.translate(600,600);ctx.lineJoin='round';
  const ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(pitch),sb=Math.sin(pitch);
  for(const p of sites){
    const x=p.x*ca+p.z*sa, z=p.z*ca-p.x*sa;
    p.depth=z*cb+p.y*sb;
    const k=(focused ? 171 : 52)/(1-p.depth/54);
    p.u=x*k;p.v=(p.y*cb-z*sb)*k;
  }
  for(const f of faces) f.depth=f.pts.reduce((s,p)=>s+p.depth,0)/3;
  faces.sort((a,b)=>a.depth-b.depth);
  sites.sort((a,b)=>a.depth-b.depth);
  for(const f of faces) {
    if (focused && !f.center) continue;
    const [a,b,c]=f.pts;
    const strength = focused ? 1 : .24+.73*((f.depth+9)/18);
    ctx.beginPath();ctx.moveTo(a.u,a.v);ctx.lineTo(b.u,b.v);ctx.lineTo(c.u,c.v);ctx.closePath();
    const grad=ctx.createLinearGradient(a.u,a.v,b.u,b.v);
    grad.addColorStop(0,tint(f.warm,.38*strength));grad.addColorStop(.7,tint(f.warm,.065*strength));
    grad.addColorStop(1,tint(f.warm,.21*strength));
    ctx.fillStyle=grad;ctx.fill();
    ctx.strokeStyle=tint(f.warm,.12*strength);ctx.lineWidth=11*strength;ctx.stroke();
    ctx.strokeStyle=tint(f.warm,strength);ctx.lineWidth=1.5+2.5*strength;ctx.stroke();
    ctx.strokeStyle='rgba(255,255,245,'+strength*.55+')';ctx.lineWidth=1.1;ctx.stroke();
  }
  for(const p of sites) {
    if (focused && !p.center) continue;
    const intensity=focused ? 1 : .16+.84*((p.depth+10)/20);
    const r=focused ? (p.r?117:156):34+56*intensity**1.5;
    ctx.globalAlpha=Math.min(1,intensity*1.35);
    ctx.drawImage(lights[+p.warm],p.u-r,p.v-r,2*r,2*r);
  }
  ctx.globalAlpha=1;
}
function tick(time){
  frame=0;
  if (!visible || document.hidden || $('#plot').hidden===false) {last=0;return}
  if(!paused && !drag){
    if(last) yaw+=Math.min(65,time-last)*(focused?.00012:.000175);
    last=time;frame=requestAnimationFrame(tick);
  }else last=0;
  paint();
}
function schedule(){ if(!frame)frame=requestAnimationFrame(tick) }
function pause(value) {
  paused=value;
  const label=paused?'Play rotation':'Pause rotation';
  play.title=label;play.setAttribute('aria-label',label);play.classList.toggle('still',paused);
  schedule();
}
function focusPair(value){
  focused=value;
  if(value){yaw=.2;pitch=.1}
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.part===String(value)));
  schedule();
}
play.onclick=()=>pause(!paused);
buttons.forEach(b=>b.onclick=()=>focusPair(b.dataset.part==='true'));
canvas.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,yaw,pitch};
};
canvas.onpointermove=e=>{
  if(!drag || !e.isPrimary)return;
  yaw=drag.yaw+(e.clientX-drag.x)*.01;
  pitch=drag.pitch-(e.clientY-drag.y)*.01;
  schedule();
};
canvas.onlostpointercapture=()=>{drag=null;schedule()};
media.addEventListener('change',()=>pause(media.matches));
document.addEventListener('visibilitychange',schedule);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(canvas);
pause(paused);
// Whole-zone sampling at E = 2. First column DOS, second column T.
// Each row halves the Gaussian width from 0.2 to 0.0015625.
const data=[
 [0.18170803320269233,0.006064556689344724],
 [0.2442418288867154,0.006686000093284858],
 [0.30962864977134036,0.0070218745718589205],
 [0.376468189734043,0.007177989796223491],
 [0.4442372207157434,0.007244339784128454],
 [0.512640651645445,0.007270790151300092],
 [0.5815990078966792,0.007280490466209877],
 [0.6509424554637071,0.007284489223407808]
];
const ns='http://www.w3.org/2000/svg';
const x=i=>47+i*58, y=r=>265-84*(r-1);
const ratio=(i,j)=>data[i][j]/data[0][j];
function svg(group,tag,attr,text){
  const el=document.createElementNS(ns,tag);
  for(const [name,value] of Object.entries(attr)) el.setAttribute(name,value);
  if(text)el.textContent=text;
  $(group).append(el);
  return el;
}
for(let i=1;i<=4;i++){
  svg('#grid','line',{x1:x(0),x2:x(7),y1:y(i),y2:y(i),stroke:'#44606a','stroke-dasharray':i>1?'3 5':''});
  svg('#grid','text',{x:1,y:y(i)+6},i+'×');
}
const series=['#edbd88','#89daf9'];
function marker(group,i,j,r){
  const px=x(i),py=y(ratio(i,j));
  const attrs={fill:series[j],stroke:'#0a212b','stroke-width':2};
  return j ? svg(group,'rect',{...attrs,x:px-r,y:py-r,width:r*2,height:r*2,transform:'rotate(45 '+px+' '+py+')'})
           : svg(group,'circle',{...attrs,cx:px,cy:py,r});
}
series.forEach((color,j)=>{
  svg('#curves','polyline',{points:data.map((_,i)=>x(i)+','+y(ratio(i,j))).join(' '),fill:'none',stroke:color,'stroke-width':3.2});
  data.forEach((_,i)=>marker('#curves',i,j,j?4.5:6));
});
function selectZoom(){
  const i=Number($('#zoom').value);
  $('#rho').textContent=ratio(i,0).toFixed(2)+'×';
  $('#motion').textContent=ratio(i,1).toFixed(2)+'×';
  $('#factor').textContent=2**i+'×';
  $('#zoom').setAttribute('aria-valuetext',2**i+' times closer');
  $('#selected').replaceChildren();
  svg('#selected','line',{x1:x(i),x2:x(i),y1:14,y2:y(1)+8,stroke:'#bcdadf','stroke-dasharray':'4 4'});
  series.forEach((color,j)=>{
    svg('#selected','circle',{cx:x(i),cy:y(ratio(i,j)),r:18,fill:color,opacity:.18});
    marker('#selected',i,j,j?7:10);
  });
}
$('#zoom').oninput=selectZoom;
selectZoom();

function align(){
  const mobile=getComputedStyle($('.narrative')).display==='block';
  const box=display.getBoundingClientRect();
  display.classList.toggle('pinned',mobile && box.top<=1);
  if(mobile){
    const extra=parseFloat(getComputedStyle($('.chapters')).paddingTop);
    stage.style.height=(box.height+Math.max(0,Math.min(extra,box.top)))+'px';
  } else stage.style.height='';
  const focus=mobile ? box.height + (innerHeight-box.height)*.37 : innerHeight*.50;
  let next='crystal';
  for(const c of chapters) if(c.getBoundingClientRect().top<focus)next=c.dataset.scene;
  if(scene===next)return;
  scene=next; display.dataset.view=scene;
  const plot=['density','transport'].includes(scene);
  for(const el of [$('.object'),$('#explore'),$('#rotate')])el.hidden=plot;
  $('#plot').hidden=!plot;
  if(!plot) focusPair(scene==='triangles');
  if(scene==='transport'){$('#zoom').value='7';selectZoom()}
}
let scrolling=false;
function update(){
  if(scrolling)return;
  scrolling=true;
  requestAnimationFrame(()=>{scrolling=false;align()});
}
addEventListener('scroll',update,{passive:true});
addEventListener('resize',update);
new ResizeObserver(()=>{schedule();update()}).observe($('.object'));
document.fonts.ready.then(align);
align();
})();
