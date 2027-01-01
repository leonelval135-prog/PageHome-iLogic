addEventListener('scroll',()=>document.getElementById('xp').style.width=100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+'%',{passive:true});
