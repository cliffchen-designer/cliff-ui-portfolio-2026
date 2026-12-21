// Dynamic import keeps the controller compatible with cached classic-script pages.
(async()=>{
const {createProjectWall}=await import('./projects-wall.js?v=mobile4');
const stage=document.querySelector('.pw-stage');
const gallery=stage.querySelector('.pw-gallery');
const header=document.querySelector('.studio');
const contact=document.querySelector('.studio-contact');
const cards=[...gallery.querySelectorAll('.pw-card')];
const buttons=[...document.querySelectorAll('.pw-view-toggle button')];
const status=document.querySelector('.pw-status');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const wall=createProjectWall(stage,cards,reduce);
const revealOrder=new WeakMap();
const filters=[...document.querySelectorAll('[data-filter]')];
const readings=[...gallery.querySelectorAll('.reading')];
let selected='全部';
function arrange(){
 for(const reading of readings)reading.hidden=selected!=='全部'&&selected!=='文章';
 const shown=cards.filter(card=>selected==='全部'||card.dataset.kinds.split(' ').includes(selected));
 const rows={
  17:[[6,6],[6,6],[4,4,4],[6,6],[4,4,4],[5,7],[4,4,4]],
  8:[[6,6],[4,4,4],[4,4,4]],
  15:[[6,6],[4,4,4],[6,6],[4,4,4],[5,7],[4,4,4]],
  6:[[4,4,4],[4,4,4]],
  10:[[6,6],[4,4,4],[5,7],[4,4,4]],
  9:[[7,5],[4,4,4],[5,7],[6,6]],
  5:[[7,5],[4,4,4]],
  4:[[7,5],[5,7]],
  3:[[4,4,4]],
  2:[[7,5]],
  1:[[12]]
 };
 cards.forEach(card=>card.hidden=!shown.includes(card));
 let index=0;
 for(const row of rows[shown.length]||[]){
  for(const [column,columns] of row.entries()){
   const card=shown[index];
   revealOrder.set(card,column);
   card.style.setProperty('--cols',columns);
   card.style.setProperty('--image-height',row.length===3?'min(18vw,345px)':columns===6?'min(25vw,480px)':'min(29vw,557px)');
   card.toggleAttribute('data-wide',index%3===0 || index===shown.length-1 && index%3===1);
   index++;
  }
 }
}
let revealFrame=0;
function updateScrollReveal(){
 revealFrame=0;
 const matrix=document.body.dataset.view==='matrix'&&!reduce.matches;
 const bounds=stage.getBoundingClientRect();
 const height=stage.clientHeight;
 if(document.body.dataset.view==='matrix'){
  const firstRow=gallery.getBoundingClientRect().top-bounds.top+stage.scrollTop;
  const fade=Math.max(0,Math.min(1,stage.scrollTop/Math.max(1,firstRow)));
  document.body.style.setProperty('--matrix-background-opacity',1-fade*fade*(3-2*fade));
  document.body.style.setProperty('--matrix-background-y',reduce.matches?'0px':(-fade*48)+'px');
 }
 const remaining=stage.scrollHeight-height-stage.scrollTop;
 const positions=cards.map(card=>{
  if(!matrix||card.hidden||!height)return 1;
  const previousShift=parseFloat(card.style.getPropertyValue('--reveal-shift'))||0;
  const top=card.getBoundingClientRect().top-bounds.top-previousShift;
  const center=top+Math.min(card.offsetHeight,height*.72)/2;
  const column=revealOrder.get(card)??0;
  const entry=height*(1.08-column*.16);
  const end=height*(.56-column*.07);
  const progress=(entry-center)/(entry-end);
  // Finish revealing the final cards when there is no more room to scroll.
  const tail=center<height?1-Math.max(0,remaining)/(height*.14):0;
  const amount=Math.max(0,Math.min(1,progress),Math.min(1,tail));
  return amount*amount*(3-2*amount);
 });
 cards.forEach((card,index)=>{
  const progress=positions[index];
  card.style.setProperty('--reveal-shift',((1-progress)*Math.min(230,height*(.23+.08*(revealOrder.get(card)??0))))+'px');
  card.style.setProperty('--reveal-opacity',Math.min(1,progress*2.8));
 });
}
function scheduleScrollReveal(){
 if(!revealFrame)revealFrame=requestAnimationFrame(updateScrollReveal);
}
stage.addEventListener('scroll',scheduleScrollReveal,{passive:true});
addEventListener('resize',scheduleScrollReveal);
reduce.addEventListener('change',scheduleScrollReveal);
filters.forEach(btn=>btn.addEventListener('click',()=>{
 selected=btn.dataset.filter;
 filters.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 transitions.forEach(a=>a.cancel());transitions=[];
 arrange();
 const shown=cards.filter(c=>!c.hidden);
 status.textContent=selected+' · '+(shown.length?shown.length+' 个案例':'')+(readings[0].hidden?'':' '+readings.length+' 篇文章');
 updateScrollReveal();
}));
let current=null;
let transitions=[];
function applyView(view,updateUrl=true){
 if(view===current)return;
 transitions.forEach(a=>a.cancel());transitions=[];
 let boxes;
 if(current==='wall')boxes=wall.snapshot();
 else if(current==='matrix')boxes=new Map(cards.filter(c=>!c.hidden).map(c=>[c.getAttribute('href'),c.getBoundingClientRect()]));
 wall.stop();
 current=view;document.body.dataset.view=view;
 if(header){
  if(view==='matrix')stage.prepend(header);
  else stage.before(header);
 }
 if(contact){
  const disclosure=contact.querySelector('details');
  disclosure.open=view==='matrix';
  if(view==='matrix')stage.append(contact);
  else stage.after(contact);
 }
 buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
 stage.setAttribute('aria-label',view==='wall'?'曲面作品墙，可拖动或使用方向键浏览':'作品矩阵');
 gallery.inert=view==='wall';gallery.setAttribute('aria-hidden',String(view==='wall'));
 stage.scrollTo(0,0);
 if(view==='wall'){cards.forEach(c=>c.hidden=false);wall.start(boxes);}else arrange();
 updateScrollReveal();
 status.textContent=view==='wall'?'已切换至曲面作品墙，可拖动浏览':'已切换至作品矩阵';
 if(updateUrl){const url=new URL(location.href);url.searchParams.set('view',view);history.replaceState(null,'',url);}
}
buttons.forEach(b=>b.addEventListener('click',()=>applyView(b.dataset.view)));
applyView(new URLSearchParams(location.search).get('view')==='matrix'?'matrix':'wall',false);
addEventListener('popstate',()=>applyView(new URLSearchParams(location.search).get('view')==='matrix'?'matrix':'wall',false));

})().catch(error=>{console.error(error);document.body.dataset.view="matrix";});
