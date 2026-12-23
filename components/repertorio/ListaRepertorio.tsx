'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Repertorio } from '@/lib/tipos';

const simples = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Lista de musicas com pesquisa imediata por nome ou artista (sem acentos).
export default function ListaRepertorio({ musicas }: { musicas: Repertorio[] }) {
  const [procura, setProcura] = useState('');
  const p = simples(procura.trim());
  const visiveis = p ? musicas.filter((m) => simples(`${m.musica} ${m.artista_original ?? ''}`).includes(p)) : musicas;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <input
        type="search"
        className="campo"
        placeholder="Procurar música ou artista"
        aria-label="Procurar música ou artista"
        value={procura}
        onChange={(e) => setProcura(e.target.value)}
      />
      <p role="status" style={{ fontSize: 14, color: 'var(--texto-suave)' }}>
        {visiveis.length === 0 ? `Nenhuma música com «${procura.trim()}».` : visiveis.length === 1 ? '1 música' : `${visiveis.length} músicas`}
      </p>
      {visiveis.length > 0 && (
        <div className="linhas">
          {visiveis.map((m) => (
            <Link key={m.id} href={`/repertorio/${m.id}`} className="linha" style={{ opacity: m.ativo ? 1 : 0.6 }}>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                <strong style={{ fontSize: 16, fontWeight: 600 }}>{m.musica}</strong>
                <span style={{ fontSize: 14, color: 'var(--texto-suave)' }}>
                  {[m.artista_original ?? 'Sem artista', m.duracao, !m.ativo && 'inativa'].filter(Boolean).join(', ')}
                </span>
              </span>
              {m.tom && <span className="titulo" style={{ fontSize: 18, fontWeight: 600, textTransform: 'none', color: 'var(--texto-suave)' }} aria-label={`Tom ${m.tom}`}>{m.tom}</span>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
