import Link from 'next/link';
import BotaoVoltar from '@/components/BotaoVoltar';
import { notFound } from 'next/navigation';
import GuardarOffline from '@/components/setlists/GuardarOffline';
import { duracaoTotal, segundos } from '@/lib/concerto';
import GestorMusicas from '@/components/setlists/GestorMusicas';
import { obterSetlist, listarRepertorio, cifrasPorMusicas } from '@/lib/consultas';

export default async function PaginaSetlist({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const setlist = await obterSetlist(id);
  if (!setlist) notFound();

  const idsMusicas = setlist.itens.map((i) => i.musica?.id).filter(Boolean) as string[];
  const [cifras, repertorio] = await Promise.all([
    cifrasPorMusicas(idsMusicas),
    listarRepertorio({ ativo: 'sim' }),
  ]);
  const musicasDisponiveis = repertorio.map((m) => ({ id: m.id, musica: m.musica, artista_original: m.artista_original }));

  const tempos = setlist.itens.map((i) => segundos(i.musica?.duracao));
  const tempo = tempos.reduce((a, b) => a + b, 0);
  const semDuracao = tempos.filter((t) => t === 0).length;

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <BotaoVoltar href="/setlists" />
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href={`/setlists/${id}/editar`} className="botao botao-secundario" style={{ width: 'auto' }}>Editar</Link>
        </div>
      </div>

      <div>
        <h1 style={{ fontSize: 28 }}>
          {setlist.nome}
        </h1>
        <p style={{ fontSize: 15, color: 'var(--texto-suave)', marginTop: 6 }}>
          {[
            setlist.itens.length === 1 ? '1 música' : `${setlist.itens.length} músicas`,
            tempo > 0 && `${duracaoTotal(tempo)}${semDuracao ? ` (faltam ${semDuracao} durações)` : ''}`,
            setlist.descricao,
            setlist.por_defeito && 'usada por defeito',
          ].filter(Boolean).join(', ')}
        </p>
      </div>

      {setlist.itens.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Link href={`/setlists/${id}/palco`} className="botao" style={{ minHeight: 56, fontSize: 17 }}>Abrir modo palco</Link>
          <GuardarOffline setlistId={id} nome={setlist.nome} />
        </div>
      )}

      <p style={{ fontSize: 14, lineHeight: 1.5, color: 'var(--texto-suave)' }}>
        Arrasta pela pega para reordenar, ou usa as setas. Toca numa música para a nota rápida e a versão da cifra.
      </p>

      <GestorMusicas
        setlistId={id}
        itens={setlist.itens}
        cifrasPorMusica={cifras}
        musicasDisponiveis={musicasDisponiveis}
      />
    </section>
  );
}
