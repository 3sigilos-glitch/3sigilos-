import Link from 'next/link';
import Dica from '@/components/Dica';
import EstadoVazio from '@/components/EstadoVazio';
import { listarSetlists } from '@/lib/consultas';

export default async function PaginaSetlists() {
  const setlists = await listarSetlists();

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontSize: 30 }}>Setlists</h1>
        <Link href="/setlists/nova" className="botao" style={{ width: 'auto' }}>Nova</Link>
      </div>

      <Dica id="setlists">
        Cria a setlist e arrasta as músicas para as ordenares. No concerto, abre o <strong>Modo palco</strong>: texto
        grande, tom à medida e scroll automático. Cada setlist que abres fica guardada para tocares sem rede. Podes ligar uma setlist a um evento na ficha
        do evento.
      </Dica>

      {setlists.length === 0 ? (
        <EstadoVazio
          titulo="Sem setlists"
          texto="Uma setlist é o alinhamento de músicas de um concerto. Cria uma, ordena as músicas, e abre o modo palco para tocar."
          accaoHref="/setlists/nova"
          accaoEtiqueta="Nova setlist"
        />
      ) : (
        <div className="linhas">
        {setlists.map((s) => (
          <Link key={s.id} href={`/setlists/${s.id}`} className="linha">
            <span style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <strong style={{ fontSize: 16 }}>
                {s.nome}
              </strong>
              <span style={{ fontSize: 14, color: 'var(--texto-suave)' }}>{[s.descricao, s.por_defeito && 'usada por defeito'].filter(Boolean).join(', ')}</span>
            </span>
            <span style={{ fontSize: 14, color: 'var(--texto-suave)', whiteSpace: 'nowrap' }}>{s.total === 1 ? '1 música' : `${s.total} músicas`}</span>
          </Link>
        ))}
        </div>
      )}
    </section>
  );
}
