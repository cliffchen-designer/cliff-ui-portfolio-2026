'use strict';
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
