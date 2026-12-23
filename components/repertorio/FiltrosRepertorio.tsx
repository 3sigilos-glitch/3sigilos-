'use client';

import { useRouter, useSearchParams } from 'next/navigation';

// Filtros do repertorio: por decada e por estado (ativa ou nao).
// Tocar outra vez numa etiqueta acesa desliga-a.
const ESTADOS = [{ valor: 'sim', rotulo: 'Ativas' }, { valor: 'nao', rotulo: 'Inativas' }];
const DECADAS = ['60', '70', '80', '90', '2000'];

export default function FiltrosRepertorio() {
  const router = useRouter();
  const params = useSearchParams();
  const decada = params.get('decada') ?? '';
  const ativo = params.get('ativo') ?? '';

  function navegar(novos: Record<string, string>) {
    const p = new URLSearchParams(params.toString());
    for (const [chave, valor] of Object.entries(novos)) {
      if (valor) p.set(chave, valor);
      else p.delete(chave);
    }
    router.push(`/repertorio?${p.toString()}`);
  }

  return (
    <div className="chips">
      {ESTADOS.map((e) => (
        <button key={e.valor} type="button" className="chip" aria-pressed={ativo === e.valor} onClick={() => navegar({ ativo: ativo === e.valor ? '' : e.valor })}>{e.rotulo}</button>
      ))}
      {DECADAS.map((d) => (
        <button key={d} type="button" className="chip" aria-pressed={decada === d} onClick={() => navegar({ decada: decada === d ? '' : d })}>Anos {d}</button>
      ))}
    </div>
  );
}
