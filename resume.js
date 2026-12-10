const events=[...document.querySelectorAll('.events article')];
const year=document.querySelector('.years strong'),label=document.querySelector('.years b');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let current=0,frame=0;
function sync(){
 frame=0;
 const next=Math.max(0,events.findLastIndex(el=>el.getBoundingClientRect().top<=innerHeight*.5));
 if(next===current)return;
 const dir=next>current?1:-1;
 current=next;
 year.textContent=events[next].dataset.year;
 label.textContent=events[next].dataset.label;
 if(!reduced.matches)year.animate([{translate:'0 '+dir*55+'px',opacity:0},{translate:'0 0',opacity:1}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'});
}
function schedule(){if(!frame)frame=requestAnimationFrame(sync)}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);sync();
