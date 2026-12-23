// Service worker dos N'ASA.
//  - Paginas e dados: sempre a rede primeiro, para nunca mostrar dados velhos.
//  - Modo palco: rede primeiro, mas se nao houver (ou demorar), abre a copia
//    guardada no aparelho. Num recinto sem rede, a cifra tem de abrir.
//  - Recursos estaticos: em cache.

const CACHE = 'nasa-cache-v2';
const PALCO = 'nasa-palco-v1';
const RE_PALCO = /^\/setlists\/[^/]+\/palco$/;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    (async () => {
      const chaves = await caches.keys();
      await Promise.all(chaves.filter((c) => c !== CACHE && c !== PALCO).map((c) => caches.delete(c)));
      await self.clients.claim();
    })()
  );
});

const escapar = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Pagina para quando nao ha rede: lista as setlists guardadas.
async function semRede() {
  const cache = await caches.open(PALCO);
  const guardadas = [];
  for (const p of await cache.keys()) {
    if (new URL(p.url).pathname.startsWith('/__palco/')) guardadas.push(await (await cache.match(p)).json());
  }
  const lista = guardadas
    .map((g) => `<a href="${escapar(g.caminho)}">${escapar(g.nome)}</a>`)
    .join('');
  return new Response(
    `<!doctype html><html lang="pt-PT"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sem rede</title>
<style>body{margin:0;padding:48px 20px;background:#0a0a0b;color:#f2f0ea;font:16px/1.6 system-ui,sans-serif}h1{font-size:28px;margin:0 0 8px}p{color:#b3b1aa;margin:0 0 24px}a{display:block;padding:18px;margin-bottom:10px;border-radius:10px;background:#f5811e;color:#160b02;font-weight:700;font-size:18px;text-decoration:none}a.b{background:#1d1d20;color:#f2f0ea}</style>
<h1>Sem rede</h1><p>${lista ? 'Estas setlists estão guardadas neste aparelho e abrem na mesma:' : 'Ainda não há setlists guardadas neste aparelho. Abre uma setlist com rede para a teres sempre contigo.'}</p>${lista}<a class="b" href="/painel">Tentar outra vez</a></html>`,
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

async function abrirPalco(pedido, caminho) {
  const cache = await caches.open(PALCO);
  const guardada = await cache.match(caminho);
  const daRede = fetch(pedido).then((r) => {
    if (r.ok && !r.redirected) cache.put(caminho, r.clone());
    return r;
  });
  if (!guardada) return daRede.catch(semRede);
  // Com copia guardada, nao espera mais de 3 segundos por uma rede fraca.
  const espera = new Promise((ok) => setTimeout(() => ok(guardada), 3000));
  return Promise.race([daRede.then((r) => (r.status >= 500 ? guardada : r)).catch(() => guardada), espera]);
}

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  if (pedido.method !== 'GET') return;
  const url = new URL(pedido.url);
  if (url.origin !== self.location.origin) return;

  if (pedido.mode === 'navigate') {
    // A app do Ponto Riscado e independente: nao se mexe.
    if (url.pathname.startsWith('/assistente-ponto-riscado')) return;
    evento.respondWith(RE_PALCO.test(url.pathname) ? abrirPalco(pedido, url.pathname) : fetch(pedido).catch(semRede));
    return;
  }

  // Os ficheiros de /_next/static tem o conteudo no nome: nunca mudam.
  if (url.pathname.startsWith('/_next/static') || url.pathname.startsWith('/icons')) {
    evento.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const emCache = await cache.match(pedido, { ignoreVary: true });
        if (emCache) return emCache;
        const resposta = await fetch(pedido);
        if (resposta.ok) cache.put(pedido, resposta.clone());
        return resposta;
      })
    );
  }
});
