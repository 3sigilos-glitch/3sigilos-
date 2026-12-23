'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { ESTADO_EVENTO } from '@/lib/tipos';

// Filtros rapidos da lista de eventos: por estado (chips) e por mes.
// Mantem o resto do filtro ao mudar um deles.
export default function FiltrosEventos({ comMes = false }: { comMes?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const estadoAtual = params.get('estado') ?? 'todos';
  const mesAtual = params.get('mes') ?? '';

  function navegar(novos: Record<string, string>) {
    const p = new URLSearchParams(params.toString());
    for (const [chave, valor] of Object.entries(novos)) {
      if (valor) p.set(chave, valor);
      else p.delete(chave);
    }
    router.push(`/eventos?${p.toString()}`);
  }

  const chips: { valor: string; rotulo: string }[] = [
    { valor: 'todos', rotulo: 'Todos' },
    ...Object.entries(ESTADO_EVENTO).map(([valor, { rotulo }]) => ({ valor, rotulo })),
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="chips">
        {chips.map(({ valor, rotulo }) => (
          <button
            key={valor}
            type="button"
            className="chip"
            aria-pressed={estadoAtual === valor}
            onClick={() => navegar({ estado: valor === 'todos' ? '' : valor })}
          >
            {rotulo}
          </button>
        ))}
      </div>

      {comMes && <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14, color: 'var(--texto-suave)' }}>
        Mês
        <input
          type="month"
          className="campo"
          value={mesAtual}
          onChange={(e) => navegar({ mes: e.target.value })}
          style={{ flex: 1 }}
          aria-label="Filtrar por mês"
        />
        {mesAtual && (
          <button className="botao botao-secundario" style={{ width: 'auto' }} onClick={() => navegar({ mes: '' })}>
            Limpar mês
          </button>
        )}
      </label>}
    </div>
  );
}
