'use strict';

// Measure the fixed layout box so the animated image never feeds back into progress.
const showcase = document.querySelector('.hp-caoe-showcase');
if (showcase) {
 const image = showcase.querySelector('img');
 const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
 let frame = 0;
 function updateShowcase() {
  frame = 0;
  if (reducedMotion.matches) {
   image.style.setProperty('--scroll-scale', '1');
   return;
  }
  const bounds = showcase.getBoundingClientRect();
  const viewportCenter = innerHeight / 2;
  const distance = Math.abs(bounds.top + bounds.height / 2 - viewportCenter);
  const travel = (innerHeight + bounds.height) / 2;
  const progress = Math.max(0, Math.min(1, 1 - distance / travel));
  const eased = progress * progress * (3 - 2 * progress);
  image.style.setProperty('--scroll-scale', String(0.6 + 0.4 * eased));
 }
 function scheduleShowcase() {
  if (!frame) frame = requestAnimationFrame(updateShowcase);
 }
 addEventListener('scroll', scheduleShowcase, { passive: true });
 addEventListener('resize', scheduleShowcase);
 reducedMotion.addEventListener('change', scheduleShowcase);
 if ('ResizeObserver' in window) new ResizeObserver(scheduleShowcase).observe(showcase);
 updateShowcase();
}

const carousel=document.querySelector('.hp-carousel');
if(carousel){
 const slides=[...carousel.querySelectorAll('.hp-slide')];
 const dots=[...carousel.querySelectorAll('[data-slide]')];
 const status=carousel.querySelector('.hp-slide-status');
 let current=0;
 function show(index){
  current=(index+slides.length)%slides.length;
  slides.forEach((slide,i)=>slide.hidden=i!==current);
  dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===current)));
  const title=slides[current].querySelector('h3').textContent;
  status.textContent=`${current+1} / ${slides.length} · ${title}`;
 }
 carousel.querySelectorAll('[data-direction]').forEach(button=>button.addEventListener('click',()=>show(current+Number(button.dataset.direction))));
 dots.forEach(button=>button.addEventListener('click',()=>show(Number(button.dataset.slide))));
 carousel.addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
   event.preventDefault();show(current+(event.key==='ArrowRight'?1:-1));
  }
 });
}
for(const button of document.querySelectorAll('[data-copy]')){
 button.addEventListener('click',async()=>{
  const status=document.querySelector('.hp-copy-status');
  try{await navigator.clipboard.writeText(button.dataset.copy);status.textContent='微信号已复制';}
  catch{status.textContent=`微信号：${button.dataset.copy}，可选中文字复制`;}
 });
}

// Only the cover artwork is refracted. Links and semantic text stay in the DOM.
(async function coverLens(){
 const hero=document.querySelector('.hp-hero');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 if(!hero || motion.matches || location.protocol==='file:' || new URLSearchParams(location.search).get('lens')==='off')return;
 const title=hero.querySelector('.hp-hero-type');
 const bg=new Image();
 bg.src='assets/home-2027/hero.webp';
 await Promise.all([bg.decode(),document.fonts.ready]);
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false});
 if(!gl)return;
 const program=gl.createProgram();
 function shader(type,source){
  const part=gl.createShader(type);
  gl.shaderSource(part,source);gl.compileShader(part);
  if(!gl.getShaderParameter(part,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(part));
  gl.attachShader(program,part);
 }
 shader(gl.VERTEX_SHADER,`attribute vec2 pos;
 varying vec2 uv;
 void main(){uv=vec2(.5+.5*pos.x,.5-.5*pos.y);gl_Position=vec4(pos,0.,1.);}`);
 shader(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 uv;
 uniform sampler2D artwork,backdrop;
 uniform float time;
 uniform vec4 strokes[8];
 uniform vec2 focus,ratio;
 uniform float strength,hold,ring,amplitude;
 void main(){
  vec2 v=(uv-focus)*ratio;
  float d=length(v);
  float curve=strength*exp(-10.0*d*d);
  float ripple=amplitude*exp(-65.0*(d-ring)*(d-ring));
  vec2 offset=v*(curve-hold*exp(-3.0*d*d)+ripple/max(.16,d))/ratio;
  vec2 edge=min(uv,1.-uv)*ratio;
  offset*=smoothstep(0.,.094,min(edge.x,edge.y));
  vec2 q=uv-offset;
  // Only the warm upper-right pool moves at rest.
  vec2 local=(q-vec2(.815,.18))/vec2(.24,.38);
  float mask=1.-smoothstep(.18,1.,length(local));
  vec2 flow=vec2(sin(time+local.y*3.),cos(.73*time+local.x*3.5));
  vec2 bg=q+mask*flow*vec2(.017,.026);
  float trail=0.;
  for(int i=0;i<8;i++){
   vec4 stroke=strokes[i];
   vec2 delta=(uv-stroke.xy)*ratio;
   float falloff=max(0.,1.-dot(delta,delta)*32.);
   bg-=stroke.zw*falloff*falloff;
   trail+=length(stroke.zw)*falloff;
  }
  vec3 rgb=texture2D(backdrop,bg).rgb+vec3(.19,.065,.018)*min(.22,trail);
  vec4 type=texture2D(artwork,q);
  gl_FragColor=vec4(mix(rgb,type.rgb,type.a),1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
 gl.useProgram(program);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(program,'pos');
 gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 function texture(slot){
  gl.activeTexture(slot);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 }
 texture(gl.TEXTURE0);texture(gl.TEXTURE1);
 const clock=gl.getUniformLocation(program,'time'),brush=gl.getUniformLocation(program,'strokes[0]');
 gl.uniform1i(gl.getUniformLocation(program,'backdrop'),1);
 const strokes=new Float32Array(32);
 let cursor=0;
 const uniform=name=>gl.getUniformLocation(program,name);
 const focus=uniform('focus'),ratio=uniform('ratio'),strength=uniform('strength'),hold=uniform('hold'),ring=uniform('ring'),amplitude=uniform('amplitude');
 canvas.setAttribute('aria-hidden','true');
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 hero.prepend(canvas);
 let w,h,x=.5,y=.5,tx=x,ty=y,speed=0,power=0,pull=0,down=0,released=-Infinity,wave=0;
 let frame=0,last=0,moved=0,inside=false,visible=true,ready=false;
 function paint(){
  const rect=hero.getBoundingClientRect();
  w=rect.width;h=rect.height;
  const scale=Math.min(devicePixelRatio,2,gl.getParameter(gl.MAX_TEXTURE_SIZE)/Math.max(w,h),Math.sqrt(4200000/(w*h)));
  const layer=document.createElement('canvas');
  canvas.width=layer.width=Math.round(w*scale);canvas.height=layer.height=Math.round(h*scale);
  const ctx=layer.getContext('2d');
  ctx.scale(scale,scale);
  const cover=Math.max(w/bg.width,h/bg.height),mobile=matchMedia('(max-width:760px)').matches;
  ctx.drawImage(bg,(w-bg.width*cover)*(mobile?.62:.5),(h-bg.height*cover)*(mobile?0:.5),bg.width*cover,bg.height*cover);
  gl.activeTexture(gl.TEXTURE1);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer);
  gl.activeTexture(gl.TEXTURE0);
  ctx.clearRect(0,0,w,h);
  for(const line of title.children){
   const style=getComputedStyle(line),box=line.getBoundingClientRect();
   ctx.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
   ctx.fillStyle=style.color;
   const measure=ctx.measureText(line.textContent);
   const baseline=box.top-rect.top+(box.height+measure.fontBoundingBoxAscent-measure.fontBoundingBoxDescent)/2;
   const range=document.createRange();
   for(let i=0;i<line.textContent.length;i++){
    range.setStart(line.firstChild,i);range.setEnd(line.firstChild,i+1);
    ctx.fillText(line.textContent[i],range.getBoundingClientRect().left-rect.left,baseline);
   }
  }
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer);
  gl.uniform2f(ratio,w/Math.min(w,h),h/Math.min(w,h));
  ready=true;request();
 }
 function request(){
  if(!frame && ready && visible && !motion.matches)frame=requestAnimationFrame(draw);
 }
 function draw(now){
  frame=0;
  if(!inside&&now-last<32){request();return;}
  const dt=Math.min(64,now-last);last=now;
  const follow=ms=>1-Math.exp(-dt/ms);
  x+=(tx-x)*follow(105);y+=(ty-y)*follow(105);
  speed*=Math.exp(-dt/270);
  power+=((inside?.115+.255*speed:0)-power)*follow(inside?75:155);
  pull+=((down?.46:0)-pull)*follow(down?510:75);
  const phase=Math.max(0,Math.min(1,(now-released)/1700));
  gl.uniform2f(focus,x,y);gl.uniform1f(strength,power);
  gl.uniform1f(hold,pull);gl.uniform1f(ring,1.6*phase*(2-phase));
  gl.uniform1f(amplitude,wave*(1-phase)*(1-phase));
  for(let i=0;i<32;i+=4){
   strokes[i+2]*=Math.exp(-dt/540);strokes[i+3]*=Math.exp(-dt/540);
  }
  gl.uniform4fv(brush,strokes);
  gl.uniform1f(clock,now*.00038);
  gl.drawArrays(gl.TRIANGLES,0,3);
  canvas.hidden=false;title.style.opacity='0';
  request();
 }
 function move(e){
  if(!ready||motion.matches)return;
  if(e.target.closest('a,button')){leave();return;}
  const r=hero.getBoundingClientRect(),nx=(e.clientX-r.left)/w,ny=(e.clientY-r.top)/h;
  if(!inside){x=nx;y=ny;}
  else speed=Math.max(speed,Math.min(1,Math.hypot((nx-tx)*w,(ny-ty)*h)/Math.max(8,e.timeStamp-moved)/1.8));
  if(down&&inside){
   const dx=nx-tx,dy=ny-ty;
   const gain=Math.min(1.8,.027/Math.max(.001,Math.hypot(dx,dy)));
   strokes.set([nx,ny,dx*gain,dy*gain],cursor);cursor=(cursor+4)%32;
  }
  moved=e.timeStamp;tx=nx;ty=ny;inside=true;request();
 }
 function release(){
  if(!down)return;
  released=performance.now();wave=.023+.055*Math.min(1,(released-down)/1400);down=0;request();
 }
 function leave(){inside=false;speed=0;release();request();}
 hero.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'||down)move(e)});
 hero.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||e.target.closest('a,button')||!ready||motion.matches)return;
  move(e);down=performance.now();released=-Infinity;request();
 });
 hero.addEventListener('pointerleave',leave);
 addEventListener('pointerup',e=>{release();if(e.pointerType==='touch')leave()});
 addEventListener('pointercancel',leave);addEventListener('blur',leave);
 function reset(){
  strokes.fill(0);cancelAnimationFrame(frame);frame=down=power=pull=speed=0;inside=false;released=-Infinity;
  canvas.hidden=true;title.style.opacity='';
 }
 motion.addEventListener('change',()=>{reset();request()});
 canvas.addEventListener('webglcontextlost',()=>{ready=false;reset()});
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(!visible)reset();else request()}).observe(hero);
 canvas.hidden=true;
 new ResizeObserver(paint).observe(hero);
})().catch(error=>console.warn('首页保留静态封面',error));
