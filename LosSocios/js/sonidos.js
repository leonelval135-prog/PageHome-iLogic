(()=>{
// clic seco de botón, sintetizado
window.playClickSound=function(){try{initAudio();const t=audioCtx.currentTime,n=audioCtx.sampleRate*.045|0,b=audioCtx.createBuffer(1,n,audioCtx.sampleRate),d=b.getChannelData(0);
for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,6);
const src=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();src.buffer=b;f.type='bandpass';f.frequency.value=2200;f.Q.value=1.2;g.gain.value=.9;src.buffer=b;src.connect(f).connect(g).connect(audioCtx.destination);src.start(t)}catch(e){}};
document.addEventListener('pointerdown',e=>{if(e.target.closest('button,a,summary'))playClickSound()});
document.querySelectorAll('[onmouseenter="playClickSound()"]').forEach(e=>e.removeAttribute('onmouseenter'));
document.querySelectorAll('[onclick*="playClickSound()"]').forEach(e=>e.setAttribute('onclick',e.getAttribute('onclick').replace('playClickSound();','').replace('playClickSound()','')));
})();
