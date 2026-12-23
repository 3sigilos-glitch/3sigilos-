import { verificarConcerto } from '@/lib/concerto';
import type { Evento } from '@/lib/tipos';

// O que ja esta tratado e o que falta num concerto. O que falta vem primeiro.
export default function Verificacoes({ evento }: { evento: Evento }) {
  const itens = verificarConcerto(evento).sort((a, b) => Number(a.ok) - Number(b.ok));
  return (
    <ul className="verificacoes">
      {itens.map((v) => (
        <li key={v.rotulo} style={{ color: v.ok ? 'var(--texto-suave)' : 'var(--acento-forte)', fontWeight: v.ok ? 400 : 600 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={v.ok ? 'var(--estado-confirmado)' : 'currentColor'} strokeWidth="3" strokeLinecap="round" aria-hidden>
            {v.ok ? <path d="M20 6L9 17l-5-5" /> : <path d="M12 6v7M12 18v.01" />}
          </svg>
          {v.ok ? v.rotulo : v.falta}
        </li>
      ))}
    </ul>
  );
}
