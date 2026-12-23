import Link from 'next/link';
import Dica from '@/components/Dica';
import { listarRecibos, resumirPorMembro, listarConcertosPorPassar } from '@/lib/consultas';
import { hojeEmPortugal } from '@/lib/calendario';
import { euros, dataExtenso } from '@/lib/formatar';

export default async function PaginaRecibos({
  searchParams,
}: {
  searchParams: Promise<{ ano?: string }>;
}) {
  const { ano: anoParam } = await searchParams;
  const ano = Number(anoParam) || Number(hojeEmPortugal().slice(0, 4));
  const [recibos, porPassar] = await Promise.all([listarRecibos(ano), listarConcertosPorPassar(ano)]);
  const passados = recibos.filter((r) => r.passado);
  const resumo = resumirPorMembro(passados);
  const comValor = resumo.filter((m) => m.passado > 0).sort((a, b) => b.passado - a.passado);
  const totalAno = passados.reduce((s, r) => s + Number(r.valor ?? 0), 0);

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontSize: 30 }}>Recibos</h1>
        <Link href="/recibos/novo" className="botao" style={{ width: 'auto' }}>Novo</Link>
      </div>

      <Dica id="recibos">
        Cada concerto <strong>realizado</strong> sem recibo aparece em <strong>Por passar</strong>. Quem for passar o
        recibo toca em <strong>Passar</strong>, escolhe o seu nome, o valor e a data. O concerto sai de Por passar e o
        recibo aparece em <strong>Passados</strong>, com o nome de quem o passou. Se um concerto não leva recibo (favor,
        troca, sem faturação), escolhe o nome <strong>Sem papel</strong>: fica registado com valor 0 e sai de Por passar.
      </Dica>

      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <p style={{ fontSize: 15, color: 'var(--texto-suave)' }}>Passado em {ano}</p>
          <strong className="titulo numero" style={{ display: 'block', fontSize: 44, marginTop: 4 }}>{euros(totalAno)}</strong>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <Link href={`/recibos?ano=${ano - 1}`} className="palco-tecla" aria-label={`Ver ${ano - 1}`}>{ano - 1}</Link>
          <Link href={`/recibos?ano=${ano + 1}`} className="palco-tecla" aria-label={`Ver ${ano + 1}`}>{ano + 1}</Link>
        </div>
      </div>

      {/* Quanto passou cada um, para se equilibrar entre todos. */}
      {comValor.length > 0 && (
        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {comValor.map((m) => (
            <li key={m.membroId ?? 'sem'} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15 }}>
                {m.nome}
                <strong className="numero">{euros(m.passado)}</strong>
              </span>
              <span aria-hidden style={{ height: 6, borderRadius: 3, background: 'var(--superficie-2)' }}>
                <span style={{ display: 'block', height: '100%', borderRadius: 3, width: `${(m.passado / comValor[0].passado) * 100}%`, background: 'var(--texto-suave)' }} />
              </span>
            </li>
          ))}
        </ul>
      )}

      {/* Recibos por passar: concertos realizados sem recibo passado */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <h2 className="rotulo-seccao">Por passar ({porPassar.length})</h2>
        {porPassar.length === 0 ? (
          <p style={{ color: 'var(--texto-suave)', fontSize: 14 }}>Tudo em dia, sem recibos por passar neste ano.</p>
        ) : (
          porPassar.map((c) => (
            <div key={c.id} className="linha">
              <Link href={`/eventos/${c.id}`} style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1, minWidth: 0 }}>
                <strong style={{ fontSize: 16 }}>{c.evento}</strong>
                <span style={{ fontSize: 14, color: 'var(--texto-suave)' }}>
                  {c.data ? dataExtenso(c.data) : 'sem data'}{Number(c.valor_total ?? 0) > 0 ? `, ${euros(c.valor_total)}` : ''}
                </span>
              </Link>
              <Link href={`/recibos/novo?evento=${c.id}`} className="botao" style={{ width: 'auto', minHeight: 40, fontSize: 13, whiteSpace: 'nowrap', flexShrink: 0 }}>Passar</Link>
            </div>
          ))
        )}
      </div>

      {/* Recibos passados */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <h2 className="rotulo-seccao">Passados ({passados.length})</h2>
        {passados.length === 0 ? (
          <p style={{ color: 'var(--texto-suave)', fontSize: 14 }}>Ainda sem recibos passados em {ano}.</p>
        ) : (
          passados.map((r) => (
            <div key={r.id} className="linha">
              <Link href={`/recibos/${r.id}/editar`} style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1, minWidth: 0 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 16 }}>{r.membro?.nome ?? 'Sem papel'}</strong>
                </span>
                <span style={{ fontSize: 14, color: 'var(--texto-suave)' }}>
                  {r.evento?.evento ?? 'Sem evento'}{r.data ? `, ${dataExtenso(r.data)}` : ''}
                </span>
              </Link>
              {Number(r.valor) > 0 && <strong className="titulo numero" style={{ fontSize: 17, fontWeight: 600 }}>{euros(r.valor)}</strong>}
            </div>
          ))
        )}
      </div>

    </section>
  );
}
