'use strict';
const stage=document.querySelector('.pw-stage');
const gallery=stage.querySelector('.pw-gallery');
const buttons=[...document.querySelectorAll('.pw-view-toggle button')];
const status=document.querySelector('.pw-status');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let current='wall';
let wallPosition=null;
let drag=null;
let suppressClick=false;
function initialWallPosition(){return {left:Math.max(0,(stage.scrollWidth-stage.clientWidth)/2),top:0};}
function applyView(view,updateUrl=true){
 if(view===current&&document.body.dataset.ready)return;
 if(current==='wall'&&document.body.dataset.ready)wallPosition={left:stage.scrollLeft,top:stage.scrollTop};
 current=view;
 document.body.dataset.view=view;
 document.body.dataset.ready='true';
 buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
 stage.setAttribute('aria-label',view==='wall'?'作品墙，可拖动或使用方向键浏览':'作品矩阵');
 const position=view==='wall'?(wallPosition??initialWallPosition()):{left:0,top:0};
 stage.scrollTo({...position,behavior:'instant'});
 if(!reduce.matches&&updateUrl)gallery.animate([{opacity:.65,transform:'translateY(10px)'},{opacity:1}],{duration:280,easing:'ease-out'});
 status.textContent=view==='wall'?'已切换至作品墙，可拖动浏览':'已切换至矩阵展示';
 if(updateUrl){const url=new URL(location.href);url.searchParams.set('view',view);history.replaceState(null,'',url);}
}
buttons.forEach(b=>b.addEventListener('click',()=>applyView(b.dataset.view)));
applyView(new URLSearchParams(location.search).get('view')==='matrix'?'matrix':'wall',false);
addEventListener('popstate',()=>applyView(new URLSearchParams(location.search).get('view')==='matrix'?'matrix':'wall',false));
stage.addEventListener('pointerdown',event=>{
 if(current!=='wall'||event.pointerType!=='mouse'||event.button!==0)return;
 drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:stage.scrollLeft,top:stage.scrollTop,moved:false};
});
stage.addEventListener('pointermove',event=>{
 if(!drag||event.pointerId!==drag.id)return;
 const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)>8){drag.moved=true;stage.setPointerCapture(drag.id);stage.classList.add('is-dragging');}
 if(drag.moved){event.preventDefault();stage.scrollLeft=drag.left-dx;stage.scrollTop=drag.top-dy;}
});
function endDrag(event){
 if(!drag||event.pointerId!==drag.id)return;
 if(drag.moved){suppressClick=true;setTimeout(()=>suppressClick=false,250);}
 if(stage.hasPointerCapture(drag.id))stage.releasePointerCapture(drag.id);
 stage.classList.remove('is-dragging');drag=null;
}
stage.addEventListener('pointerup',endDrag);
stage.addEventListener('pointercancel',endDrag);
stage.addEventListener('click',event=>{if(suppressClick){event.preventDefault();event.stopPropagation();suppressClick=false;}},true);
stage.addEventListener('keydown',event=>{
 if(current!=='wall')return;
 const offsets={ArrowLeft:[-160,0],ArrowRight:[160,0],ArrowUp:[0,-160],ArrowDown:[0,160]};
 if(offsets[event.key]){event.preventDefault();stage.scrollBy({left:offsets[event.key][0],top:offsets[event.key][1],behavior:reduce.matches?'instant':'smooth'});}
 if(event.key==='Home'){event.preventDefault();stage.scrollTo({...initialWallPosition(),behavior:reduce.matches?'instant':'smooth'});}
});
