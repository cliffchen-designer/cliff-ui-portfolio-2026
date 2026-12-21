
const $=s=>document.querySelector(s),screenBox=$('.screen'),pc=$('.machine'),boards=$('.boards');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
const air=$('#air');
function staticNoise(ctx,pixels){
 const values=new Uint32Array(pixels.data.buffer);
 for(let i=0;i<values.length;i++)values[i]=0xff000000|((Math.random()*256|0)*65793);
 ctx.putImageData(pixels,0,0);
}
const snow=$('#snow').getContext('2d'),noise=snow.createImageData(480,360);
let start=performance.now(),last=-100,boot=!reduced;
function animate(now){
 if(document.hidden)return;
 if(now-last>48){
  last=now;
  if(boot){
   const age=now-start;
   staticNoise(snow,noise);
   snow.canvas.style.opacity=1-ease((age-340)/820);
   if(age>=1160)boot=false;
  }
 }
 if(boot)requestAnimationFrame(animate);
}
const ratio=Number($("#original").dataset.ratio);
let travel,end,unit,release,queued=false;
function resize(){
 const w=document.documentElement.clientWidth,h=innerHeight;
 end=w;unit=0.82*Math.min(w*.89/1728,Math.min(h*.76,Math.max(h*.42,h-(h>720?208:150)))/2014,820/1728);
 travel=Math.round(h*.86);release=travel+Math.round(h*.5);
 const style=document.documentElement.style;
 style.setProperty('--travel',release+'px');style.setProperty('--end',end+'px');style.setProperty('--stage',Math.max(h,end*ratio)+'px');style.setProperty('--gap',Math.max(0,(h-end*ratio)/2)+'px');
 const grain=$('#grain'),density=Math.min(devicePixelRatio,2);
 grain.width=Math.round(w*density);grain.height=Math.round(h*density);
 const ctx=grain.getContext('2d');staticNoise(ctx,ctx.createImageData(grain.width,grain.height));
 render();
}
function render(){
 queued=false;
 const h=innerHeight,p=clamp(scrollY/travel),m=ease(p),layout=ease((p-.36)/.54);
 const mix=(a,b,f=m)=>a+(b-a)*f;
 const w=mix(1328*unit,end),height=w*mix(.75,ratio,layout);
 const cy=Math.max(height/2,h/2-397*unit*(1-ease(p*1.4))),scale=w/1328;
 const opacity=1-ease((p-.045)/.32);
 Object.assign($(".shadow").style,{width:4140*scale+"px",top:cy+1404*scale+"px",opacity});
 Object.assign(pc.style,{top:cy+397*scale+'px',width:1728*scale+'px',left:'calc(50% - '+16*scale+'px)',opacity});
 $('.studio').classList.toggle('reading',p>.33);
 $('footer').style.opacity=opacity;
 Object.assign(screenBox.style,{top:cy+'px',width:w+'px',height:height+'px',borderRadius:6*opacity+'% / '+9*opacity+'%'});
 screenBox.style.setProperty('--crt',opacity);
 if(screenBox.querySelector('.ops-cover')){
  screenBox.style.setProperty('--compact',1-layout);
  $('#original').style.opacity=ease((layout-.45)/.55);
 }
 if(scrollY>0||reduced){boot=false;snow.canvas.style.opacity=0}
 air.style.opacity=1-m;
 air.style.display=p===1?'none':'';

 boards.style.opacity=ease((scrollY-release)/Math.min(135,h*.16));

}
addEventListener('resize',resize);
addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(render)}},{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&boot)requestAnimationFrame(animate)});
const viewer=$('dialog'),detail=viewer.querySelector('img');
boards.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(!button)return;
 const img=button.querySelector('img');
 detail.src=img.src;detail.alt=img.alt;
 viewer.showModal();viewer.scrollTo(0,0);
});
detail.onclick=()=>viewer.close();
resize();animate(performance.now());

const jump=$('.jump');
if(jump){
 const input=jump.querySelector('input');
 const pages=[...boards.children];
 const refresh=()=>{
   jump.hidden=scrollY<travel||scrollY>=boards.getBoundingClientRect().bottom+scrollY;
   if(document.activeElement!==input)input.value=2+pages.findLastIndex(el=>el.getBoundingClientRect().top<=innerHeight*.5);
 };
 jump.onsubmit=e=>{
  e.preventDefault();const n=Number(input.value);input.blur();
  if(n===1)scrollTo(0,travel);else pages[n-2].scrollIntoView({block:'start'});
 };
 addEventListener('scroll',refresh,{passive:true});refresh();
}
