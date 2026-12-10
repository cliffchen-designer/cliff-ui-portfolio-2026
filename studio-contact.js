document.querySelectorAll('[data-studio-copy]').forEach(button=>{
 const status=button.closest('.studio-contact-panel').querySelector('.studio-contact-status');
 button.addEventListener('click',async()=>{
  try{
   await navigator.clipboard.writeText(button.dataset.studioCopy);
   status.textContent='微信号已复制';
  }catch{
   status.textContent='微信号：'+button.dataset.studioCopy;
  }
 });
});
