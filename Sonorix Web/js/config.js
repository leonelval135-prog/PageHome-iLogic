/* ============================================================
   Sonorix Web · config.js — configuración global
   La clave "anon" de Supabase es pública por diseño (la misma que lleva la app);
   los datos los protege Row Level Security. Puedes cambiarla aquí.
   ============================================================ */
window.SX = window.SX || {};
SX.config = {
  appName: 'Sonorix',
  version: '1.9.0',
  versionCode: 19,
  termsVersion: '2026-11-01',
  supabaseUrl: 'https://kbysnypehcwcusaqonnj.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtieXNueXBlaGN3Y3VzYXFvbm5qIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMyMzM4NTUsImV4cCI6MjEwODgwOTg1NX0.2dsSD0FS9Uat-RCzJTX0cfAPDQXqUw_ucVEbzJMAqyY',
  // Igual que la app "Main": por ahora ningún plan limita nada (los límites se asignan al final).
  plansUnlocked: true,
  // Servidor de "Escuchar juntos" (backend Go del repo). Se puede cambiar en Ajustes → Escuchar juntos.
  partyServer: 'https://api.bitchord.kushagrasingh.in',
  // País por defecto para las listas de éxitos (se puede cambiar en Explorar → Tops).
  defaultCountry: 'mx',
  // Instancias públicas de respaldo (se pueden editar en Ajustes → Fuentes). Pueden caer en cualquier momento.
  pipedInstances: ['https://pipedapi.kavin.rocks', 'https://pipedapi.adminforge.de', 'https://api.piped.private.coffee', 'https://pipedapi.leptons.xyz'],
  invidiousInstances: ['https://yewtu.be', 'https://inv.nadeko.net', 'https://invidious.nerdvpn.de', 'https://invidious.f5.si'],
  lyricsProviders: ['lrclib', 'betterlyrics', 'binimum', 'lyricsovh'],
  eqBands: [60, 150, 400, 1000, 2500, 6000, 14000],
  eqPresets: {
    'Flat': [0,0,0,0,0,0,0], 'Acoustic': [3,1.5,0,1.5,2.5,2,1], 'Bass Boost': [6,4,1.5,0,0,0,0], 'Bass Cut': [-6,-4,-1.5,0,0,0,0],
    'Vocal': [-3,-1.5,1,3.5,3,1,-1], 'Treble Boost': [0,0,0,0,1.5,3.5,5], 'Treble Cut': [0,0,0,0,-1.5,-3.5,-5], 'Loudness': [6,3.5,0,-1.5,-1,2,5],
    'Spoken Word': [-5,-2.5,1.5,4,3.5,1.5,-2], 'Electronic': [5,3,-1,0,1,3,4], 'Rock': [4,2.5,-1,-1.5,1,3,3.5], 'Hip-Hop': [6,4,.5,-1,.5,2,2.5],
    'Jazz': [3,1.5,0,1,1.5,2,2.5], 'Classical': [3,2,0,0,1,2.5,3], 'Small Speakers': [5,4,2,.5,0,-1,-2], 'Late Night': [3,1,0,1.5,1,-1,-3],
    'Pop': [-1,1,3,3.5,2,-.5,-1.5], 'Reggaeton': [6.5,4.5,1,-1,0,1.5,2], 'Latin': [4,3,1,0,1.5,2.5,2], 'R&B': [4.5,3.5,1,-.5,1.5,1.5,1], 'Dance': [5.5,3.5,0,0,1.5,3,3.5],
    'Metal': [4,3,-2,-1,2.5,4,3], 'Piano': [1,1,0,1.5,2,2.5,2.5], 'Podcast': [-6,-3,2,4.5,3,0,-3], 'Gaming': [4,2,-1,1,2.5,3.5,2], 'Clarity': [-2,-1,0,1.5,3,3.5,2.5]
  },
  accents: [
    ['sonorix','Sonorix',0x3E8FD8],['logo','Rojo clásico',0xfb2c4c],['amethyst','Amethyst',0x8B5CF6],['orchid','Orchid',0xD946EF],['rose','Rose',0xF43F5E],['crimson','Crimson',0xDC2626],
    ['sunset','Sunset',0xEA580C],['gold','Gold',0xCA8A04],['emerald','Emerald',0x059669],['lagoon','Lagoon',0x0D9488],['graphite','Graphite',0x8A93A3],['indigo','Indigo',0x6366F1],
    ['sky','Sky',0x0EA5E9],['pink','Bubblegum',0xEC4899],['coral','Coral',0xF0625F],['amber','Amber',0xD97706],['mocha','Mocha',0xB45309],['lime','Lime',0x65A30D],
    ['forest','Forest',0x16A34A],['plum','Plum',0xA21CAF],['ruby','Ruby',0xBE123C],['slate','Slate',0x64748B],['vaporwave','Vaporwave',0xD946EF],['borealis','Borealis',0x10B981],
    ['ember','Ember',0xEA580C],['candy','Candy',0xF43F5E],['deepsea','Deep sea',0x0EA5E9]
  ],
  moods: [
    ['energy','Energía','⚡','#ff512f','#f09819','workout energy hits'],['relax','Relax','🌿','#56ab2f','#a8e063','relax chill acoustic'],['blue','Tristeza','🌧️','#4b6cb7','#182848','sad songs'],
    ['feelgood','Buen humor','😄','#f7971e','#ffd200','feel good happy hits'],['focus','Concentración','🎯','#434343','#000000','lofi focus study'],['heartbreak','Desamor','💔','#cb2d3e','#ef473a','heartbreak songs'],
    ['love','Amor','❤️','#ee0979','#ff6a00','love songs romantic'],['afterhours','Madrugada','🌙','#141e30','#243b55','late night vibes'],['alone','Tiempo a solas','🎧','#3a1c71','#d76d77','alone indie'],
    ['chill','Chill','🧊','#00c6ff','#0072ff','chill vibes'],['commute','En el trayecto','🚌','#11998e','#38ef7d','road trip songs'],['cooking','Comer y cocinar','🍳','#f12711','#f5af19','cooking playlist'],
    ['evening','Tarde-noche','🌆','#614385','#516395','evening acoustic'],['fitness','Ejercicio','🏋️','#e52d27','#b31217','gym workout'],['gaming','Videojuegos','🎮','#7f00ff','#e100ff','gaming music'],
    ['home','En casa','🏠','#bc4e9c','#f80759','home cozy'],['morning','Mañana','☀️','#fdc830','#f37335','morning playlist'],['motivation','Motivación','🚀','#fc4a1a','#f7b733','motivation songs'],
    ['outdoors','Al aire libre','🏕️','#134e5e','#71b280','outdoors folk'],['party','Fiesta','🎉','#ff0099','#493240','party hits'],['sleep','Dormir','😴','#0f2027','#2c5364','sleep ambient'],
    ['social','Reuniones','🥂','#da22ff','#9733ee','sing along classics'],['sports','Deportes','⚽','#1d976c','#93f9b9','sports anthems'],['summer','Sonidos de verano','🌴','#ff9966','#ff5e62','summer hits'],
    ['holiday','Fiestas','🎄','#2c5364','#0f9b0f','christmas songs'],['weekend','Fin de semana','🎈','#8e2de2','#4a00e0','weekend vibes'],['wellbeing','Bienestar','🧘','#74ebd5','#9face6','yoga meditation'],['work','Trabajo','💼','#283048','#859398','instrumental work']
  ],
  genres: [
    ['pop','Pop',14],['rock','Rock',21],['hiphop','Hip-Hop / Rap',18],['latin','Música latina',12],['reggaeton','Reggaetón',12],['regional','Regional mexicano',12],['electronic','Electrónica',7],
    ['rnb','R&B / Soul',15],['indie','Indie / Alternativa',20],['jazz','Jazz',11],['classical','Clásica',5],['metal','Metal',1153],['country','Country',6],['kpop','K-Pop',51],['lofi','Lo-fi',0],['dance','Dance',17]
  ]
};
