'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { abrirGuia } from '@/components/guia/GuiaAutomatico';

// Menu de acesso rapido no cabecalho: chega a qualquer seccao a partir de
// qualquer sitio, mais As minhas cifras, a sessao e o terminar sessao. Fecha ao
// tocar fora, ao navegar ou com a tecla Escape.
const LINKS = [
  { href: '/painel', etiqueta: 'Painel' },
  { href: '/eventos', etiqueta: 'Agenda' },
  { href: '/disponibilidade', etiqueta: 'Disponibilidade' },
  { href: '/setlists', etiqueta: 'Setlists' },
  { href: '/recibos', etiqueta: 'Recibos' },
  { href: '/repertorio', etiqueta: 'Repertório' },
  { href: '/contactos', etiqueta: 'Contactos' },
  { href: '/equipa', etiqueta: 'Equipa' },
  { href: '/automacoes', etiqueta: 'Automações' },
  { href: '/preferencias', etiqueta: 'As minhas cifras' },
];

export default function MenuRapido({ email, ehAdmin }: { email?: string; ehAdmin?: boolean }) {
  const [aberto, setAberto] = useState(false);
  const caminho = usePathname();

  const items = ehAdmin ? [...LINKS, { href: '/definicoes', etiqueta: 'Definições' }] : LINKS;

  // Fecha com Escape.
  useEffect(() => {
    if (!aberto) return;
    const aoTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(false);
    };
    window.addEventListener('keydown', aoTecla);
    return () => window.removeEventListener('keydown', aoTecla);
  }, [aberto]);

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-label="Menu"
        aria-expanded={aberto}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, background: 'transparent', border: 'none', color: 'var(--texto)' }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          {aberto ? <path d="M6 18L18 6M6 6l12 12" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
        </svg>
      </button>

      {aberto && (
        <>
          {/* Zona clicavel para fechar ao tocar fora. */}
          <div onClick={() => setAberto(false)} style={{ position: 'fixed', inset: 0, zIndex: 45 }} />

          <div
            role="menu"
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              right: 0,
              zIndex: 46,
              minWidth: 220,
              background: 'var(--superficie)',
              border: '1px solid var(--linha)',
              borderRadius: 'var(--raio)',
              boxShadow: 'var(--sombra-2)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {email && (
              <span style={{ padding: '10px 14px', fontSize: 12, color: 'var(--texto-fraco)', borderBottom: '1px solid var(--linha)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {email}
              </span>
            )}

            {/* O guia vem primeiro e em destaque, para ninguem o perder. */}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setAberto(false);
                abrirGuia();
              }}
              style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 10, minHeight: 52, padding: '0 14px', fontSize: 15, fontWeight: 700, background: 'var(--acento-suave)', border: 'none', borderBottom: '1px solid var(--linha-quente)', color: 'var(--acento-forte)' }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <circle cx="12" cy="12" r="9" />
                <path d="M10 8.5l5 3.5-5 3.5z" fill="currentColor" stroke="none" />
              </svg>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                Guia da app
                <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--texto-suave)' }}>Tudo explicado em 2 minutos</span>
              </span>
            </button>

            {items.map((l) => {
              const ativo = caminho === l.href || caminho.startsWith(`${l.href}/`);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  role="menuitem"
                  onClick={() => setAberto(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    minHeight: 46,
                    padding: '0 14px',
                    fontSize: 15,
                    color: ativo ? 'var(--acento)' : 'var(--texto)',
                    fontWeight: ativo ? 700 : 400,
                    borderBottom: '1px solid var(--linha)',
                  }}
                >
                  {l.etiqueta}
                </Link>
              );
            })}

            <form
              action="/auth/sair"
              method="post"
              onSubmit={() => {
                // Quem sai nao deixa as cifras guardadas neste aparelho.
                caches?.delete('nasa-palco-v1').catch(() => {});
              }}
            >
              <button
                type="submit"
                style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 8, minHeight: 46, padding: '0 14px', fontSize: 15, background: 'transparent', border: 'none', color: 'var(--texto-suave)' }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <path d="M16 17l5-5-5-5M21 12H9" />
                </svg>
                Terminar sessão
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
