import Link from 'next/link';
import Avatar from '@/components/Avatar';
import EstadoVazio from '@/components/EstadoVazio';
import { linkTelefone } from '@/lib/concerto';
import { listarEquipa } from '@/lib/consultas';
import { obterSessao } from '@/lib/sessao';
import type { Equipa } from '@/lib/tipos';

export default async function PaginaEquipa() {
  const [equipa, sessao] = await Promise.all([listarEquipa(), obterSessao()]);
  const membros = equipa.filter((e) => e.papel === 'membro');
  const tecnicos = equipa.filter((e) => e.papel === 'tecnico');

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontSize: 30 }}>Equipa</h1>
        {sessao.ehAdmin && <Link href="/equipa/novo" className="botao" style={{ width: 'auto' }}>Novo</Link>}
      </div>

      {equipa.length === 0 && (
        <EstadoVazio
          titulo="Sem elementos"
          texto="A equipa junta os músicos e os dois técnicos de som. Serve para atribuir quem tratou de cada evento e quem passou recibo."
          accaoHref={sessao.ehAdmin ? '/equipa/novo' : undefined}
          accaoEtiqueta={sessao.ehAdmin ? 'Adicionar elemento' : undefined}
        />
      )}

      {membros.length > 0 && <Grupo titulo="Banda" elementos={membros} podeEditar={sessao.ehAdmin} />}
      {tecnicos.length > 0 && <Grupo titulo="Técnicos de som" elementos={tecnicos} podeEditar={sessao.ehAdmin} />}
    </section>
  );
}

function Grupo({ titulo, elementos, podeEditar }: { titulo: string; elementos: Equipa[]; podeEditar: boolean }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <h2 className="rotulo-seccao">{titulo}</h2>
      <div className="linhas">
      {elementos.map((e) => {
        const conteudo = (
          <>
            <Avatar nome={e.nome} fotoUrl={e.foto_url} />
            <span style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1 }}>
              <strong style={{ fontSize: 16 }}>{e.nome}{!e.ativo && <span style={{ color: 'var(--texto-fraco)', fontWeight: 400 }}> (inativo)</span>}</strong>
              <span style={{ fontSize: 13, color: 'var(--texto-suave)' }}>
                {[e.funcao_instrumento, e.telefone].filter(Boolean).join(', ')}
              </span>
            </span>
          </>
        );
        const estilo = { display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 0 } as const;
        const tel = linkTelefone(e.telefone);
        const ligar = tel && (
          <a href={tel} className="palco-tecla" aria-label={`Ligar a ${e.nome}`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>
          </a>
        );
        return podeEditar ? (
          <div key={e.id} className="linha"><Link href={`/equipa/${e.id}/editar`} style={estilo}>{conteudo}</Link>{ligar}</div>
        ) : (
          <div key={e.id} className="linha"><span style={estilo}>{conteudo}</span>{ligar}</div>
        );
      })}
      </div>
    </div>
  );
}
