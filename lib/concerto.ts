import { hora } from '@/lib/formatar';
import type { Evento } from '@/lib/tipos';

// O que um concerto precisa de ter tratado antes do dia.
export interface Verificacao {
  rotulo: string;
  falta: string;
  ok: boolean;
}

export function verificarConcerto(e: Evento): Verificacao[] {
  return [
    { rotulo: 'Técnico', falta: e.tecnico_id ? 'Confirmar técnico' : 'Falta técnico', ok: !!e.tecnico_id && e.disponibilidade_tecnico === 'sim' },
    { rotulo: 'Setlist', falta: 'Falta setlist', ok: !!e.setlist_id },
    { rotulo: 'Hora', falta: 'Falta hora', ok: hora(e.data) !== '' },
    { rotulo: 'Local', falta: 'Falta local', ok: !!(e.local || e.concelho) },
    { rotulo: 'Contacto', falta: 'Falta contacto', ok: !!e.contratante_id },
  ];
}

export function linkMapa(e: Pick<Evento, 'local' | 'concelho'>): string | null {
  const sitio = [e.local, e.concelho].filter(Boolean).join(', ');
  return sitio ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sitio)}` : null;
}

// Numero pronto para wa.me: um numero portugues de 9 digitos leva o 351.
export function linkWhatsApp(telefone: string | null | undefined): string | null {
  const n = (telefone ?? '').replace(/\D/g, '').replace(/^00/, '');
  if (n.length < 9) return null;
  return `https://wa.me/${n.length === 9 ? `351${n}` : n}`;
}

export function linkTelefone(telefone: string | null | undefined): string | null {
  const n = (telefone ?? '').replace(/[^\d+]/g, '');
  return n.length >= 9 ? `tel:${n}` : null;
}

// "4:10" -> 250 segundos. 0 se nao der para ler.
export function segundos(duracao: string | null | undefined): number {
  const m = (duracao ?? '').trim().match(/^(\d{1,3})[:.'](\d{1,2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
}

// 5400 -> "1 h 30 min"; 1520 -> "25 min".
export function duracaoTotal(s: number): string {
  const min = Math.round(s / 60);
  if (min < 60) return `${min} min`;
  return min % 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min / 60} h`;
}
