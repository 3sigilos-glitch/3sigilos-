import { Suspense } from 'react';
import Link from 'next/link';
import FiltrosRepertorio from '@/components/repertorio/FiltrosRepertorio';
import ListaRepertorio from '@/components/repertorio/ListaRepertorio';
import Dica from '@/components/Dica';
import EstadoVazio from '@/components/EstadoVazio';
import { listarRepertorio } from '@/lib/consultas';

export default async function PaginaRepertorio({
  searchParams,
}: {
  searchParams: Promise<{ decada?: string; ativo?: string }>;
}) {
  const filtros = await searchParams;
  const musicas = await listarRepertorio(filtros);

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontSize: 30 }}>Repertório</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/repertorio/novo" className="botao" style={{ width: 'auto' }}>Nova</Link>
        </div>
      </div>

      <Dica id="repertorio">
        Cada música pode ter várias versões de cifra (por exemplo <strong>BAIXO</strong>, <strong>TECLAS</strong>,
        <strong> VOZ</strong>). Abre uma música e toca em <strong>Ver esta</strong> para escolheres a que queres ver.
        Define o teu instrumento em <strong>As minhas cifras</strong> (no menu) para vir logo a tua.
      </Dica>

      <Suspense>
        <FiltrosRepertorio />
      </Suspense>

      {musicas.length === 0 ? (
        <EstadoVazio
          titulo="Sem músicas"
          texto="O repertório guarda as músicas e as cifras. Cada música pode ter várias versões (BAIXO, TECLAS, VOZ) para o modo palco."
          accaoHref="/repertorio/novo"
          accaoEtiqueta="Nova música"
        />
      ) : (
        <ListaRepertorio musicas={musicas} />
      )}
    </section>
  );
}
