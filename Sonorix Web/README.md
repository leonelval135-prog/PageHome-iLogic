# Sonorix Web

Versión web de la app Sonorix, hecha con **HTML + CSS + JavaScript puro** (sin frameworks ni paso de compilación), en archivos y carpetas separadas.

## Cómo abrirla

Necesita servirse por HTTP (no abrir con doble clic), por ejemplo:

```bash
cd Sonorix-Web
python3 -m http.server 8080      # o:  npx serve .
# abre http://localhost:8080
```

Para publicarla basta subir la carpeta tal cual a cualquier hosting estático (Netlify, Vercel, GitHub Pages, Cloudflare Pages, Nginx…). Con HTTPS se puede instalar como app (PWA).

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub (por ejemplo `sonorix`) y sube **el contenido de esta carpeta** a la raíz (`index.html` debe quedar en la raíz del repo).
2. En el repo: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
3. En 1–2 minutos estará en `https://TU-USUARIO.github.io/sonorix/`.
4. En Supabase → **Authentication → URL Configuration** pon esa URL como *Site URL* y añádela a *Redirect URLs* (para los correos de confirmar cuenta y restablecer contraseña).
5. Si usas Escuchar juntos, añade `https://TU-USUARIO.github.io` a `JAM_ALLOWED_ORIGINS` del servidor.

Todas las rutas son relativas y la navegación usa `#/`, así que funciona en subcarpetas sin configuración extra.

## Estructura

```
index.html                 punto de entrada (carga todo en orden)
manifest.webmanifest, sw.js   PWA / caché de la interfaz
assets/                    logo e iconos (sacados de tu Logo.png)
css/   base · layout · screens · player
js/
  config.js                Supabase, versión, presets de EQ, acentos, moods, géneros
  core/      utils · store (ajustes + IndexedDB) · i18n · icons · ui · router
  services/  http · supabase · plans · catalog · resolver · library · stats · downloads · lyrics · scrobble
  audio/     dsp (grafo Web Audio) · engine (cola, crossfade, gapless, automix, YouTube)
  ui/        components · player (mini, completo, letras, cola) · shell
  screens/   auth · browse · library · audio · ai · replay · social · party · settings
  i18n/      android-strings.js (los strings.xml de tu app en 19 variantes de idioma)
  vendor/    qrcode-generator, jsmediatags (incluidos, sin CDN)
```

## Qué incluye (equivalente a la app)

- **Cuenta**: registro/inicio con tu Supabase (usuario, foto, términos 2026-11-01, contraseña segura + comprobación de filtraciones), recuperación, perfiles locales (hasta 4), planes (`get_my_plan`, prueba gratis), modo invitado.
- **Música**: Inicio, Explorar, Buscar con sugerencias, Tops por país, 27 estados de ánimo, géneros, álbum / artista / playlist, radio y mixes.
- **Biblioteca** sincronizada con tus tablas (`liked_tracks`, `playlists`, `playlist_tracks`, `saved_albums`, `followed_artists`), importar/exportar playlists, archivos locales con etiquetas ID3, descargas sin conexión con animación, historial.
- **Reproductor**: cola con arrastrar y deshacer, aleatorio/repetir, autoplay, crossfade, gapless, Automix, saltar silencios, normalización, velocidad, temporizador, salida de audio, Cast, Media Session, atajos de teclado, estadísticas para nerds.
- **Letras** sincronizadas por palabra (LRCLIB, BetterLyrics, Binimum, lyrics.ovh), 7 animaciones, traducción, romanización, ajuste de sincronía, compartir como imagen.
- **Audio**: ecualizador de 7 bandas con curva en vivo, 26 presets, presets propios, perfiles por salida, código de EQ; **Sono 3D** (HRTF/altavoces, reverb, graves), **Sono Motion** (órbita, fijo, puntero, giroscopio), estudio (compresor, calidez, crossfeed, voz, mono, modo nocturno, limitador), visualizador.
- **Karaoke**: quitar voz, micrófono con eco, medidor de nota, puntuación y grabaciones.
- **SonoAI** (función `sonoai` de tu Supabase + intérprete local), voz, reconocedor de canciones (`sonoai-recognize`).
- **Replay**: estadísticas, historias, personalidad musical, póster para compartir, copia de seguridad.
- **Social**: publicaciones con fragmento de 30 s y reacciones, notas, perfiles, seguidores/amigos, chats (con canciones compartidas), notificaciones.
- **Escuchar juntos** con el servidor Go del repo (código, QR, reloj sincronizado).
- **Personalizar**: 5 temas + navideño, 27 colores + personalizado, cristal, fondo, tipografía, esquinas, animaciones, Inicio configurable.
- Scrobbling a **ListenBrainz** y **Last.fm**. 19 idiomas para los textos de la app Android y es/en/pt completos en la interfaz web.

## Cosas que debes saber (límites reales de un navegador)

1. **El audio completo**. Un navegador no puede leer YouTube directamente (CORS). La web prueba, en orden: descargas → tus **addons** (mismo protocolo `/manifest.json`, `/search`, `/stream` de la app) → YouTube vía instancias **Piped/Invidious** (flujo directo, con EQ/3D) → **reproductor de YouTube integrado** (sin efectos) → vista previa de 30 s del catálogo. Las instancias públicas caen y cambian a menudo: en *Ajustes → Fuentes* puedes añadir las tuyas o instalar un addon. Si nada responde, suena la vista previa de 30 s.
2. **Escuchar juntos**: el servidor debe tener tu dominio en `JAM_ALLOWED_ORIGINS`, y el reproductor de YouTube integrado no funciona abriendo `file://`.
3. **Catálogo y Tops**: usan Deezer, iTunes y las listas de Apple Music (la app usa otras fuentes). Los IDs de canciones son distintos a los de la app Android, así que la biblioteca de la nube se mezcla pero las canciones guardadas en un lado no siempre se reconocen en el otro.
4. **No portado por ser exclusivo de Android/dispositivo**: widgets, Wear OS, Android Auto/TV, SMB, SonParty por Bluetooth/Wi-Fi local, Discord RPC, Shizuku, ajustes del sistema.
5. En `js/config.js` está la URL y la clave *anon* de tu Supabase (es la clave pública de la app; la seguridad la dan las políticas RLS).
