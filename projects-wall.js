// Infinite curved gallery renderer. Uses standard projective geometry, with
// locally owned markup/assets; no external gallery runtime is required.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const modulo=(n,period)=>(n%period+period)%period;
const wrap=(n,period)=>modulo(n+period/2,period)-period/2;
const mix=(a,b,t)=>a+(b-a)*t;

// Solve the eight homography coefficients for a unit rectangle and four corners.
// The normalized coordinates keep the linear system stable across viewport sizes.
export function projectRectangle(points,width,height){
 const source=[[0,0],[1,0],[0,1],[1,1]];
 const equations=[];
 for(let i=0;i<4;i++){
  const [u,v]=source[i],{x,y}=points[i];
  equations.push([u,v,1,0,0,0,-x*u,-x*v,x]);
  equations.push([0,0,0,u,v,1,-y*u,-y*v,y]);
 }
 for(let col=0;col<8;col++){
  let pivot=col;
  for(let row=col+1;row<8;row++)if(Math.abs(equations[row][col])>Math.abs(equations[pivot][col]))pivot=row;
  [equations[col],equations[pivot]]=[equations[pivot],equations[col]];
  const divisor=equations[col][col];
  if(Math.abs(divisor)<1e-10)return null;
  for(let j=col;j<=8;j++)equations[col][j]/=divisor;
  for(let row=0;row<8;row++){
   if(row===col)continue;
   const factor=equations[row][col];
   for(let j=col;j<=8;j++)equations[row][j]-=factor*equations[col][j];
  }
 }
 const [a,b,c,d,e,f,g,h]=equations.map(row=>row[8]);
 return `matrix3d(${a/width},${d/width},0,${g/width},${b/height},${e/height},0,${h/height},0,0,1,0,${c},${f},0,1)`;
}

export function createProjectWall(stage,sourceCards,reducedMotion){
 let surface=stage.querySelector('.pw-wall-surface');
 if(!surface){surface=document.createElement('div');surface.className='pw-wall-surface';surface.hidden=true;surface.setAttribute('aria-hidden','true');stage.append(surface);}
 let tiles=[],columns=0,rows=0,width=0,height=0,cardWidth=0,cardHeight=0,pitchX=0,pitchY=0;
 let running=false,frame=0,lastTime=0,position={x:0,y:0},target={x:0,y:0};
 let pointer=null,mouse={x:0,y:0},mouseTarget={x:0,y:0},hover=0,hoverTarget=0;
 let bend=1,entrance=null,gestureConsumed=false;
 const count=sourceCards.length;
 function build(){
  const nextColumns=Math.ceil((width/pitchX+3)/count)*count;
  const periodRows=count%3===0?count/3:count;
  const nextRows=Math.ceil((height/pitchY+3)/periodRows)*periodRows;
  if(nextColumns===columns&&nextRows===rows)return;
  columns=nextColumns;rows=nextRows;tiles=[];
  const fragment=document.createDocumentFragment();
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
   const gx=col-Math.floor(columns/2),gy=row-Math.floor(rows/2);
   const index=modulo(gx+gy*3,count);
   const card=sourceCards[index].cloneNode(true);
   card.classList.add('pw-wall-tile');card.removeAttribute('id');card.style.visibility='hidden';
   card.tabIndex=-1;card.setAttribute('aria-hidden','true');
   const image=card.querySelector('img');if(card.classList.contains('mobile-case'))image.src=image.src.replace('-phone.webp','-wall.webp');image.loading='eager';
   fragment.append(card);tiles.push({card,image,gx,gy,index,visible:false,corners:null});
  }
  surface.replaceChildren(fragment);
 }
 function measure(){
  width=stage.clientWidth;height=stage.clientHeight;
  cardWidth=clamp(width/3.12,245,560);cardHeight=cardWidth*1.087;
  const gap=Math.max(7,cardWidth*.018);
  pitchX=cardWidth+gap;pitchY=cardHeight+gap;
  surface.style.setProperty('--wall-card-width',`${cardWidth}px`);
  surface.style.setProperty('--wall-card-height',`${cardHeight}px`);
  build();
 }
 function paint(now){
  const elapsed=entrance?clamp((now-entrance.time)/700,0,1):1;
  const progress=1-(1-elapsed)**3;
  const warp=(x,y)=>{
   const radial=1+.15*bend*((x/(width/2))**2+(y/(height/2))**2);
   const px=x*radial,py=y*radial,dx=px-mouse.x,dy=py-mouse.y;
   const influence=.23*hover*Math.exp(-(dx*dx+dy*dy)/(pitchX*1.5)**2);
   return {x:width/2+px+dx*influence,y:height/2+py+dy*influence};
  };
  for(const tile of tiles){
   const x=wrap(tile.gx*pitchX+position.x,columns*pitchX);
   const y=wrap(tile.gy*pitchY+position.y,rows*pitchY);
   const visible=Math.abs(x)<width/2+pitchX&&Math.abs(y)<height/2+pitchY;
   if(visible!==tile.visible){tile.visible=visible;tile.card.style.visibility=visible?'visible':'hidden';}
   tile.card.setAttribute('aria-hidden',String(!visible));
   tile.card.tabIndex=visible&&Math.abs(x)<width/2&&Math.abs(y)<height/2?0:-1;
   if(!visible)continue;
   let corners=[warp(x-cardWidth/2,y-cardHeight/2),warp(x+cardWidth/2,y-cardHeight/2),warp(x-cardWidth/2,y+cardHeight/2),warp(x+cardWidth/2,y+cardHeight/2)];
   if(entrance&&progress<1){
    const from=entrance.boxes?.get(tile.card.getAttribute('href'));
    if(from&&from.bottom>0&&from.top<height){
     const start=[{x:from.left,y:from.top},{x:from.right,y:from.top},{x:from.left,y:from.bottom},{x:from.right,y:from.bottom}];
     corners=corners.map((p,i)=>({x:mix(start[i].x,p.x,progress),y:mix(start[i].y,p.y,progress)}));
    }
   }
   const matrix=projectRectangle(corners,cardWidth,cardHeight);
   if(matrix)tile.card.style.transform=matrix;
   tile.corners=corners;
   const driftX=clamp((mouse.x-x)/pitchX,-1,1)*8*hover;
   const driftY=clamp((mouse.y-y)/pitchY,-1,1)*8*hover;
   tile.image.style.transform=`translate3d(${driftX}px,${driftY}px,0)`;
  }
  if(elapsed===1)entrance=null;
 }
 function tick(now){
  frame=0;if(!running||document.hidden)return;
  const dt=Math.min(48,lastTime?now-lastTime:16.67);lastTime=now;
  const follow=reducedMotion.matches?1:1-Math.exp(-dt/145);
  position.x=mix(position.x,target.x,follow);position.y=mix(position.y,target.y,follow);
  mouse.x=mix(mouse.x,mouseTarget.x,1-Math.exp(-dt/125));mouse.y=mix(mouse.y,mouseTarget.y,1-Math.exp(-dt/125));
  const calm=1/(1+(Math.abs(target.x-position.x)+Math.abs(target.y-position.y))/40);
  const desired=reducedMotion.matches?0:hoverTarget*calm;
  hover=mix(hover,desired,1-Math.exp(-dt/190));
  paint(now);
  const unsettled=Math.abs(target.x-position.x)+Math.abs(target.y-position.y)>.05||Math.abs(mouse.x-mouseTarget.x)+Math.abs(mouse.y-mouseTarget.y)>.05||Math.abs(hover-desired)>.001;
  if(pointer||entrance||unsettled)wake();
 }
 function wake(){if(running&&!frame&&!document.hidden)frame=requestAnimationFrame(tick);}
 function finishPointer(event){
  if(!pointer||event.pointerId!==pointer.id)return;
  gestureConsumed=pointer.moved;
  const id=pointer.id;pointer=null;stage.classList.remove('is-dragging');
  if(surface.hasPointerCapture(id))surface.releasePointerCapture(id);
  wake();
 }
 surface.addEventListener('pointerdown',event=>{
  if(!running||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  pointer={id:event.pointerId,x:event.clientX,y:event.clientY,tx:target.x,ty:target.y,moved:false};gestureConsumed=false;
 });
 surface.addEventListener('pointermove',event=>{
  if(!running)return;
  const box=stage.getBoundingClientRect();
  if(event.pointerType==='mouse'){
   mouseTarget={x:event.clientX-box.left-width/2,y:event.clientY-box.top-height/2};hoverTarget=1;
  }
  if(pointer&&event.pointerId===pointer.id){
   const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;
   if(!pointer.moved&&Math.hypot(dx,dy)>7){pointer.moved=true;surface.setPointerCapture(pointer.id);stage.classList.add('is-dragging');stage.focus({preventScroll:true});}
   if(pointer.moved){event.preventDefault();const multiplier=event.pointerType==='touch'?2.2:1.5;target={x:pointer.tx+dx*multiplier,y:pointer.ty+dy*multiplier};}
  }
  wake();
 });
 surface.addEventListener('pointerup',finishPointer);
 surface.addEventListener('pointercancel',event=>{gestureConsumed=true;finishPointer(event);});
 surface.addEventListener('lostpointercapture',event=>{if(pointer?.id===event.pointerId)finishPointer(event);});
 surface.addEventListener('pointerleave',()=>{hoverTarget=0;wake();});
 surface.addEventListener('dragstart',event=>event.preventDefault());
 surface.addEventListener('click',event=>{if(gestureConsumed){event.preventDefault();event.stopPropagation();gestureConsumed=false;}},true);
 stage.addEventListener('wheel',event=>{
  if(!running||event.ctrlKey)return;
  event.preventDefault();const unit=event.deltaMode===1?16:event.deltaMode===2?height:1;
  target.x-=event.deltaX*unit;target.y-=event.deltaY*unit;wake();
 },{passive:false});
 stage.addEventListener('keydown',event=>{
  if(!running||event.target.closest('button'))return;
  const offsets={ArrowLeft:[pitchX*.7,0],ArrowRight:[-pitchX*.7,0],ArrowUp:[0,pitchY*.7],ArrowDown:[0,-pitchY*.7],PageUp:[0,height*.8],PageDown:[0,-height*.8]};
  if(offsets[event.key]){event.preventDefault();target.x+=offsets[event.key][0];target.y+=offsets[event.key][1];wake();}
  if(event.key==='Home'){event.preventDefault();target={x:0,y:0};wake();}
 });
 new ResizeObserver(()=>{if(running){measure();wake();}}).observe(stage);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;lastTime=0;}else wake();});
 reducedMotion.addEventListener('change',()=>{hoverTarget=0;wake();});
 return {
  start(boxes){
   running=true;lastTime=0;stage.scrollTo(0,0);surface.hidden=false;surface.inert=false;surface.setAttribute('aria-hidden','false');
   measure();entrance=!reducedMotion.matches&&boxes?{boxes,time:performance.now()}:null;
   paint(performance.now());wake();
  },
  stop(){
   running=false;cancelAnimationFrame(frame);frame=0;pointer=null;hoverTarget=0;entrance=null;surface.inert=true;surface.hidden=true;surface.setAttribute('aria-hidden','true');stage.classList.remove('is-dragging');
  },
  snapshot(){
   const bounds=stage.getBoundingClientRect();const result=new Map();
   for(const tile of tiles){if(!tile.visible)continue;const href=tile.card.getAttribute('href');const box=tile.card.getBoundingClientRect();
    const score=Math.hypot(box.left+box.width/2-width/2,box.top+box.height/2-height/2);
    if(result.has(href)&&result.get(href).score<score)continue;
    result.set(href,{left:box.left-bounds.left,top:box.top-bounds.top,width:box.width,height:box.height,score});
   }
   return result;
  }
 };
}
