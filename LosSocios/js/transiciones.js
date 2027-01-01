(()=>{
const w=document.getElementById('wipe'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
for(let i=0;i<60;i++){const c=document.createElement('i');c.style.animationDelay=(i%10+Math.floor(i/10))*.025+'s';w.append(c)}
const play=(c)=>{w.className='';void w.offsetWidth;w.className=c};
if(!calm){play('out');setTimeout(()=>w.className='',900)}
let busy=false;
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const t=a.getAttribute('href').length>1&&document.querySelector(a.getAttribute('href'));if(!t||calm)return;e.preventDefault();if(busy)return;busy=true;play('in');
setTimeout(()=>{document.documentElement.style.scrollBehavior='auto';t.scrollIntoView();document.documentElement.style.scrollBehavior='';history.replaceState(null,'',a.getAttribute('href'));play('out');setTimeout(()=>{w.className='';busy=false},700)},560)}));
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)document.querySelectorAll('header a[href^="#"]').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id))}),{rootMargin:'-45% 0px -50% 0px'});
document.querySelectorAll('section[id]').forEach(x=>io.observe(x));
})();
