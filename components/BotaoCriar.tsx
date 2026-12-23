'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Botao de criar, no centro da barra de baixo. Cria a accao principal da seccao onde
// estamos (nos Recibos cria recibo, nas Setlists cria setlist...), em vez de
// criar sempre um evento. Nos formularios fica apagado, para nao se perder o que
// se esta a escrever.
const ACCOES: { prefixo: string; href: string; etiqueta: string }[] = [
  { prefixo: '/recibos', href: '/recibos/novo', etiqueta: 'Criar recibo' },
  { prefixo: '/setlists', href: '/setlists/nova', etiqueta: 'Criar setlist' },
  { prefixo: '/repertorio', href: '/repertorio/novo', etiqueta: 'Criar música' },
  { prefixo: '/contactos', href: '/contactos/novo', etiqueta: 'Criar contacto' },
  { prefixo: '/disponibilidade', href: '/disponibilidade?marcar=1#marcar', etiqueta: 'Marcar indisponibilidade' },
  { prefixo: '/eventos', href: '/eventos/novo', etiqueta: 'Criar evento' },
];
const POR_DEFEITO = { href: '/eventos/novo', etiqueta: 'Criar evento' };

export default function BotaoCriar() {
  const caminho = usePathname();
  const inativo =
    caminho.endsWith('/novo') ||
    caminho.endsWith('/nova') ||
    caminho.endsWith('/editar');
  const icone = (
    <span>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
        <path d="M12 5v14M5 12h14" />
      </svg>
    </span>
  );
  if (inativo) return <span className="nav-criar nav-criar--fora" aria-hidden>{icone}</span>;

  const accao =
    ACCOES.find((a) => caminho === a.prefixo || caminho.startsWith(`${a.prefixo}/`)) ?? POR_DEFEITO;

  return (
    <Link href={accao.href} className="nav-criar" aria-label={accao.etiqueta} title={accao.etiqueta}>
      {icone}
    </Link>
  );
}
