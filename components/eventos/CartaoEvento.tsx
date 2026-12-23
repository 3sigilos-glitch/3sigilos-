import Link from 'next/link';
import EtiquetaEstado from '@/components/EtiquetaEstado';
import { hora, textoDias, euros, partesData, diasAte } from '@/lib/formatar';
import type { Evento } from '@/lib/tipos';

// Uma data de digressao: dia em grande, nome, hora e local. O desenho do numero
// diz o estado (ver .data-dia no CSS). Com mostrarMes, a legenda do dia e o mes
// (para listas que nao estao agrupadas por mes).
export default function CartaoEvento({ evento, mostrarMes = false }: { evento: Evento; mostrarMes?: boolean }) {
  const p = partesData(evento.data);
  const h = hora(evento.data);
  const dias = diasAte(evento.data);
  const riscado = evento.estado === 'cancelado' || evento.estado === 'recusado';
  const variante = riscado
    ? 'data-dia--riscado'
    : evento.estado === 'orcamentado' || evento.estado === 'pre_reserva'
      ? 'data-dia--contorno'
      : dias !== null && dias < 0
        ? 'data-dia--passado'
        : '';
  // A contagem so interessa quando esta perto.
  const perto = dias !== null && dias >= 0 && dias <= 30 ? textoDias(evento.data) : '';
  const linha = [h, evento.local ?? evento.concelho].filter(Boolean).join(', ');

  return (
    <Link href={`/eventos/${evento.id}`} className="data-linha">
      <span className="data-bloco">
        <span className={`data-dia ${variante}`}>{p?.dia ?? '?'}</span>
        <span className="data-legenda">{p ? (mostrarMes ? p.mes : p.semana) : 'sem data'}</span>
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
        <span className="data-nome">{evento.evento}</span>
        {linha && <span style={{ fontSize: 14, color: 'var(--texto-suave)' }}>{linha}</span>}
        <span style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 12px', fontSize: 13, color: 'var(--texto-suave)' }}>
          <EtiquetaEstado estado={evento.estado} />
          {perto && <span>{perto}</span>}
        </span>
      </span>
      {Number(evento.valor_total) > 0 && (
        <strong className="titulo numero" style={{ fontSize: 17, fontWeight: 600, color: riscado ? 'var(--texto-fraco)' : 'var(--texto)' }}>
          {euros(evento.valor_total)}
        </strong>
      )}
    </Link>
  );
}
