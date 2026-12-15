const events=[...document.querySelectorAll('.events article')];
const year=document.querySelector('.years strong'),label=document.querySelector('.years b');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let current=0,frame=0;
function sync(){
 frame=0;
 const next=Math.max(0,events.findLastIndex(el=>el.getBoundingClientRect().top<=innerHeight*.5));
 if(next===current)return;
 const dir=next>current?1:-1;
 document.querySelector('.year-out')?.remove();
 year.getAnimations().forEach(animation=>animation.cancel());
 const outgoing=year.cloneNode(true);
 current=next;
 year.textContent=events[next].dataset.year;
 label.textContent=events[next].dataset.label;
 if(reduced.matches)return;
 outgoing.className='year-out';
 year.after(outgoing);
 const tilt=angle=>'perspective(520px) rotateX('+angle+'deg)';
 const exit=outgoing.animate([{transform:tilt(0)},{transform:tilt(dir*90)}],
   {duration:150,easing:'ease-in',fill:'forwards'});
 exit.onfinish=()=>outgoing.remove();
 year.animate([{transform:tilt(-dir*90)},{transform:tilt(0)}],
   {delay:150,duration:230,easing:'ease-out',fill:'backwards'});
}
function schedule(){if(!frame)frame=requestAnimationFrame(sync)}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);sync();
