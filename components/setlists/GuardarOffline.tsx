'use client';

import { useEffect, useState } from 'react';

// Guarda o modo palco desta setlist no aparelho, para abrir mesmo sem rede (o
// service worker serve-o a partir daqui, ver public/sw.js). Acontece sozinho ao
// abrir a setlist, por isso fica sempre a ultima versao vista.
export default function GuardarOffline({ setlistId, nome }: { setlistId: string; nome: string }) {
  const [estado, setEstado] = useState<'a_guardar' | 'guardada' | 'sem_rede' | 'nao_da'>('a_guardar');

  useEffect(() => {
    let vivo = true;
    (async () => {
      if (!('caches' in window) || !('serviceWorker' in navigator)) return setEstado('nao_da');
      const caminho = `/setlists/${setlistId}/palco`;
      const palco = await caches.open('nasa-palco-v1');
      try {
        const r = await fetch(caminho, { cache: 'no-store' });
        if (!r.ok || r.redirected) throw new Error('sem pagina');
        const html = await r.clone().text();
        // A pagina so funciona sem rede se os ficheiros dela tambem ca estiverem.
        const ficheiros = Array.from(new Set(html.match(/static\/(?:chunks|css|media)\/[\w./%()[\]-]+\.(?:js|css|woff2)/g) ?? [])).map((f) => `/_next/${f}`);
        const estaticos = await caches.open('nasa-cache-v2');
        await Promise.all(ficheiros.map(async (f) => (await estaticos.match(f)) || estaticos.add(f)));
        await palco.put(caminho, r);
        await palco.put(`/__palco/${setlistId}`, new Response(JSON.stringify({ nome, caminho })));
        if (vivo) setEstado('guardada');
      } catch {
        if (vivo) setEstado((await palco.match(caminho)) ? 'guardada' : 'sem_rede');
      }
    })().catch(() => vivo && setEstado('nao_da'));
    return () => {
      vivo = false;
    };
  }, [setlistId, nome]);

  if (estado === 'nao_da') return null;
  return (
    <p role="status" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: 'var(--texto-suave)' }}>
      <span aria-hidden style={{ width: 8, height: 8, borderRadius: '50%', background: estado === 'guardada' ? 'var(--estado-confirmado)' : 'var(--texto-fraco)' }} />
      {estado === 'guardada' ? 'Guardada neste aparelho. Abre mesmo sem rede.' : estado === 'a_guardar' ? 'A guardar para tocar sem rede...' : 'Ainda não está guardada. Abre esta página com rede antes do concerto.'}
    </p>
  );
}
