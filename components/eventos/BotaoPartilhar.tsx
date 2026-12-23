'use client';

import { mostrarToast } from '@/lib/toast';

// Abre a partilha do telemovel (WhatsApp, etc.). No computador, copia o texto.
export default function BotaoPartilhar({ titulo, texto }: { titulo: string; texto: string }) {
  async function partilhar() {
    try {
      if (navigator.share) await navigator.share({ title: titulo, text: texto });
      else {
        await navigator.clipboard.writeText(texto);
        mostrarToast('ok', 'Resumo copiado');
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') mostrarToast('erro', 'Não foi possível partilhar');
    }
  }
  return (
    <button type="button" className="acao-rapida" onClick={partilhar}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 15V4M8 7l4-4 4 4M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7" /></svg>
      Partilhar
    </button>
  );
}
