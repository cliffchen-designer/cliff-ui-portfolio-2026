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
let current=null;
let transitions=[];
function applyView(view,updateUrl=true){
 if(view===current)return;
 transitions.forEach(a=>a.cancel());transitions=[];
 let boxes;
 if(current==='wall')boxes=wall.snapshot();
 else if(current==='matrix')boxes=new Map(cards.map(c=>[c.getAttribute('href'),c.getBoundingClientRect()]));
 wall.stop();
 current=view;document.body.dataset.view=view;
 buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
 stage.setAttribute('aria-label',view==='wall'?'曲面作品墙，可拖动或使用方向键浏览':'作品矩阵');
 gallery.inert=view==='wall';gallery.setAttribute('aria-hidden',String(view==='wall'));
 stage.scrollTo(0,0);
 if(view==='wall')wall.start(boxes);
 else if(boxes&&!reduce.matches){
  const origin=stage.getBoundingClientRect();
  for(const card of cards){
   const from=boxes.get(card.getAttribute('href'));if(!from)continue;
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
