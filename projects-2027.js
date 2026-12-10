// Dynamic import keeps the controller compatible with cached classic-script pages.
(async()=>{
const {createProjectWall}=await import('./projects-wall.js?v=20261210-curved');
const stage=document.querySelector('.pw-stage');
const gallery=stage.querySelector('.pw-gallery');
const cards=[...gallery.querySelectorAll('.pw-card')];
const buttons=[...document.querySelectorAll('.pw-view-toggle button')];
const status=document.querySelector('.pw-status');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const wall=createProjectWall(stage,cards,reduce);
const filters=[...document.querySelectorAll('[data-filter]')];
let selected='全部';
function arrange(){
 const shown=cards.filter(c=>selected==='全部'||c.dataset.kinds.split(' ').includes(selected));
 const layout=shown.length===9?[[7,5],[4,4,4],[5,7],[6,6]]:shown.length===5?[[7,5],[4,4,4]]:shown.length===4?[[7,5],[5,7]]:shown.length===3?[[4,4,4]]:shown.length===2?[[7,5]]:[[12]];
 cards.forEach(c=>c.hidden=!shown.includes(c));
 let i=0;
 for(const row of layout)for(const span of row){
  const card=shown[i];if(!card)continue;
  card.style.setProperty('--cols',span);
  card.style.setProperty('--image-height',row.length===3?'min(18vw,345px)':span===6?'min(25vw,480px)':'min(29vw,557px)');
  card.toggleAttribute('data-wide',i%3===0 || i===shown.length-1 && i%3===1);
  i++;
 }
}
filters.forEach(btn=>btn.addEventListener('click',()=>{
 selected=btn.dataset.filter;
 filters.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 transitions.forEach(a=>a.cancel());transitions=[];
 arrange();
 const shown=cards.filter(c=>!c.hidden);
 status.textContent=selected+' · '+shown.length+' 个项目';
 if(!reduce.matches)shown.forEach((c,i)=>transitions.push(c.animate([{opacity:0,transform:'translateY(20px)'},{opacity:1,transform:'none'}],{duration:380,delay:i*30,fill:'backwards',easing:'ease-out'})));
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
 buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
 stage.setAttribute('aria-label',view==='wall'?'曲面作品墙，可拖动或使用方向键浏览':'作品矩阵');
 gallery.inert=view==='wall';gallery.setAttribute('aria-hidden',String(view==='wall'));
 stage.scrollTo(0,0);
 if(view==='wall'){cards.forEach(c=>c.hidden=false);wall.start(boxes);}else arrange();
 if(view==='matrix'&&boxes&&!reduce.matches){
  const origin=stage.getBoundingClientRect();
  for(const card of cards){
   if(card.hidden)continue;const from=boxes.get(card.getAttribute('href'));if(!from)continue;
   const to=card.getBoundingClientRect();if(to.top>=innerHeight||to.bottom<=0)continue;
   const dx=from.left+origin.left-to.left,dy=from.top+origin.top-to.top;
   transitions.push(card.animate([
    {transform:`translate(${dx}px,${dy}px) scale(${from.width/to.width},${from.height/to.height})`,opacity:.65},
    {transform:'translate(0,0) scale(1)',opacity:1}
   ],{duration:650,easing:'cubic-bezier(.22,.7,.2,1)'}));
  }
 }
 status.textContent=view==='wall'?'已切换至曲面作品墙，可拖动浏览':'已切换至平铺矩阵';
 if(updateUrl){const url=new URL(location.href);url.searchParams.set('view',view);history.replaceState(null,'',url);}
}
buttons.forEach(b=>b.addEventListener('click',()=>applyView(b.dataset.view)));
applyView(new URLSearchParams(location.search).get('view')==='matrix'?'matrix':'wall',false);
addEventListener('popstate',()=>applyView(new URLSearchParams(location.search).get('view')==='matrix'?'matrix':'wall',false));

})().catch(error=>{console.error(error);document.body.dataset.view="matrix";});
