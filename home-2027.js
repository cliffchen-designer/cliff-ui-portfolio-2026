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
