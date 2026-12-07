/* Service worker - Mueblería Daguerr
   Sube el número de VERSION cada vez que cambies MDPRECIOS.html para que
   los teléfonos descarguen la versión nueva. */
const VERSION = "daguerr-v1";
const CACHE_APP = VERSION + "-app";
const CACHE_DATOS = VERSION + "-datos";
const CACHE_IMG = VERSION + "-img";
const MAX_IMG = 200;

const PAGINA = "./MDPRECIOS.html";
const ARCHIVOS = [
  "./",
  PAGINA,
  "./manifest.webmanifest",
  "./ITCEDSCR.TTF",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png",
];
const CDN = [
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2",
  "https://fonts.googleapis.com/css2?family=Montserrat:wght@700;800&family=Poppins:wght@300;400;500;600;700&display=swap",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_APP);
      // Uno por uno: si falta un archivo (p. ej. la fuente) no se cae toda la instalación.
      await Promise.all(
        ARCHIVOS.map((u) => cache.add(new Request(u, { cache: "reload" })).catch(() => {})),
      );
      await Promise.all(CDN.map((u) => cache.add(u).catch(() => {})));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const validos = [CACHE_APP, CACHE_DATOS, CACHE_IMG];
      const nombres = await caches.keys();
      await Promise.all(nombres.filter((n) => !validos.includes(n)).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

async function limitar(nombre, max) {
  const cache = await caches.open(nombre);
  const claves = await cache.keys();
  if (claves.length > max) await Promise.all(claves.slice(0, claves.length - max).map((k) => cache.delete(k)));
}

// Red primero; si no hay internet, lo último guardado.
async function redPrimero(req, nombreCache, opciones = {}) {
  const cache = await caches.open(nombreCache);
  try {
    const resp = await fetch(req);
    if (resp && (resp.ok || resp.type === "opaque")) cache.put(req, resp.clone());
    return resp;
  } catch (err) {
    const guardado = await cache.match(req, opciones);
    if (guardado) return guardado;
    throw err;
  }
}

// Lo guardado al instante y se actualiza en segundo plano.
async function guardadoYActualiza(req, nombreCache, max) {
  const cache = await caches.open(nombreCache);
  const guardado = await cache.match(req);
  const red = fetch(req)
    .then((resp) => {
      if (resp && (resp.ok || resp.type === "opaque")) {
        cache.put(req, resp.clone());
        if (max) limitar(nombreCache, max);
      }
      return resp;
    })
    .catch(() => null);
  return guardado || (await red) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Navegación: la página siempre intenta red; sin internet, la copia guardada.
  if (req.mode === "navigate") {
    event.respondWith(
      redPrimero(req, CACHE_APP, { ignoreSearch: true }).catch(async () => {
        const cache = await caches.open(CACHE_APP);
        return (await cache.match(PAGINA)) || Response.error();
      }),
    );
    return;
  }

  // Datos del catálogo (Supabase REST): precios actuales si hay internet.
  if (url.hostname.endsWith(".supabase.co") && url.pathname.startsWith("/rest/")) {
    event.respondWith(redPrimero(req, CACHE_DATOS, { ignoreVary: true }));
    return;
  }

  // Fotos de productos (Supabase Storage).
  if (url.hostname.endsWith(".supabase.co") && url.pathname.startsWith("/storage/")) {
    event.respondWith(guardadoYActualiza(req, CACHE_IMG, MAX_IMG));
    return;
  }

  // Archivos propios, librería y fuentes.
  if (
    url.origin === self.location.origin ||
    url.hostname === "cdn.jsdelivr.net" ||
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com"
  ) {
    event.respondWith(guardadoYActualiza(req, CACHE_APP));
  }
});

self.addEventListener("message", (event) => {
  if (event.data === "saltar-espera") self.skipWaiting();
});
