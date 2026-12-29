/* Sonorix · js/config.js
   Configuración: enlace de descarga, Supabase (URL + anon key pública) y versión de los términos. */
/* ── ENLACE DE DESCARGA ────────────────────────────────────────────
   Pega el enlace de tu APK entre las comillas: Drive, Mega, GitHub Releases,
   tu hosting o una ruta del proyecto como "assets/downloads/sonorix.apk".
   Si lo dejas vacío, el botón muestra "Descarga próximamente". */
var DOWNLOAD_URL = "https://github.com/leonelval135-prog/PageHome-iLogic/releases/download/Sonorix/Sonorix-universal-release.apk";

/* ── APK POR DISPOSITIVO (versión 2.0) ─────────────────────────────
   Un enlace por cada APK. Si dejas uno vacío, su botón
   muestra "Próximamente". */
var APK_URLS = {
  "arm64-v8a":   "https://github.com/leonelval135-prog/PageHome-iLogic/releases/download/Sonorix/Sonorix-arm64-v8a-release.apk",
  "armeabi-v7a": "https://github.com/leonelval135-prog/PageHome-iLogic/releases/download/Sonorix/Sonorix-armeabi-v7a-release.apk",
  "x86_64":      "https://github.com/leonelval135-prog/PageHome-iLogic/releases/download/Sonorix/Sonorix-x86_64-release.apk",
  "universal":   "https://github.com/leonelval135-prog/PageHome-iLogic/releases/download/Sonorix/Sonorix-universal-release.apk"
};

/* ── VERSIÓN DE ESCRITORIO ─────────────────────────────────────────
   Los nombres deben coincidir exactamente (incluidas mayúsculas) con los
   archivos subidos al release. Si dejas un enlace vacío, su botón
   muestra "Próximamente". */
var DESKTOP_URLS = {
  "linux":   "https://github.com/leonelval135-prog/PageHome-iLogic/releases/download/Sonorix/sonorix-launcher.tar.gz",
  "windows": "https://github.com/leonelval135-prog/PageHome-iLogic/releases/download/Sonorix/sonorix.exe"
};

/* ── VERSIÓN iOS ───────────────────────────────────────────────────
   Pega el enlace de App Store o TestFlight. En iPhone no se puede
   instalar un archivo suelto como el APK. Si lo dejas vacío, el botón
   muestra "iOS: próximamente". */
var IOS_URL = "";

var SB="https://kbysnypehcwcusaqonnj.supabase.co",KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtieXNueXBlaGN3Y3VzYXFvbm5qIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMyMzM4NTUsImV4cCI6MjEwODgwOTg1NX0.2dsSD0FS9Uat-RCzJTX0cfAPDQXqUw_ucVEbzJMAqyY",mode="in",S=null;
var TV='2026-11-01';
