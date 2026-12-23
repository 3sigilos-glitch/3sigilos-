/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import Verificacoes from '@/components/eventos/Verificacoes';
import { linkMapa } from '@/lib/concerto';
import { hora, partesData, textoDias, euros } from '@/lib/formatar';
import type { Evento } from '@/lib/tipos';

// O proximo concerto, como um bilhete: a frente diz o que, quando e onde; o
// talao diz o que ainda falta tratar e leva direto ao palco e ao mapa.
export default function Bilhete({ evento }: { evento: Evento }) {
  const p = partesData(evento.data);
  const h = hora(evento.data);
  const mapa = linkMapa(evento);
  const sitio = [evento.local, evento.concelho].filter(Boolean).join(', ');

  return (
    <article className="bilhete" aria-label="Próximo concerto">
      <Link href={`/eventos/${evento.id}`} className="bilhete-corpo">
        <img src="/logo-emblema.jpg" alt="" className="bilhete-emblema" />
        <span style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 14, fontWeight: 600 }}>
          <span>{evento.estado === 'confirmado' ? 'Próximo concerto' : 'Próxima data, por confirmar'}</span>
          <span>{textoDias(evento.data)}</span>
        </span>
        <span style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', gap: 16, marginTop: 26 }}>
          {p && (
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <span className="bilhete-dia">{p.dia}</span>
              <span className="titulo" style={{ fontSize: 22, letterSpacing: '0.06em' }}>{p.mes}</span>
            </span>
          )}
          <span style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
            <h2 style={{ fontSize: evento.evento.length > 26 ? 25 : 31, lineHeight: 1.04, overflowWrap: 'anywhere' }}>{evento.evento}</h2>
            <span style={{ fontSize: 15, fontWeight: 500, lineHeight: 1.35 }}>
              {[p?.semana, h].filter(Boolean).join(', ')}
              {sitio && <><br />{sitio}</>}
            </span>
          </span>
        </span>
      </Link>
      <div className="bilhete-talao" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Verificacoes evento={evento} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {evento.setlist_id && <Link href={`/setlists/${evento.setlist_id}/palco`} className="botao" style={{ width: 'auto' }}>Modo palco</Link>}
          {mapa && <a href={mapa} target="_blank" rel="noopener noreferrer" className="botao botao-secundario" style={{ width: 'auto' }}>Mapa</a>}
          {Number(evento.valor_total) > 0 && <strong className="titulo numero" style={{ marginLeft: 'auto', fontSize: 22 }}>{euros(evento.valor_total)}</strong>}
        </div>
      </div>
    </article>
  );
}
