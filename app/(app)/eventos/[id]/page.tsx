import Link from 'next/link';
import BotaoVoltar from '@/components/BotaoVoltar';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import EtiquetaEstado from '@/components/EtiquetaEstado';
import BotaoApagar from '@/components/BotaoApagar';
import { obterEvento } from '@/lib/consultas';
import { obterSessao } from '@/lib/sessao';
import { apagarEvento } from '../acoes';
import AcoesRapidas from '@/components/eventos/AcoesRapidas';
import Verificacoes from '@/components/eventos/Verificacoes';
import { verificarConcerto } from '@/lib/concerto';
import { dataExtenso, hora, textoDias, euros, partesData } from '@/lib/formatar';
import { DISPONIBILIDADE_TECNICO, ESTADO_PAGAMENTO } from '@/lib/tipos';
import { AvisoIndisponiveis } from '@/components/eventos/SeccaoCalendario';
import { diaDoEvento } from '@/lib/calendario';

export default async function PaginaFichaEvento({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [evento, sessao] = await Promise.all([obterEvento(id), obterSessao()]);
  if (!evento) notFound();

  const h = hora(evento.data);
  const dias = textoDias(evento.data);
  const partes = partesData(evento.data);
  const ativo = !['realizado', 'recusado', 'cancelado'].includes(evento.estado);
  const faltam = verificarConcerto(evento).filter((v) => !v.ok).length;
  const apagar = apagarEvento.bind(null, id);

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <BotaoVoltar href="/eventos" />
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href={`/eventos/${id}/proposta`} className="botao botao-secundario" style={{ width: 'auto' }}>Proposta</Link>
          <Link href={`/eventos/${id}/editar`} className="botao" style={{ width: 'auto' }}>Editar</Link>
        </div>
      </div>

      {/* Data em grande, como na agenda, e o essencial ao lado. */}
      <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start' }}>
        {partes && (
          <div className="data-bloco" style={{ gap: 6 }}>
            <span className={`data-dia ${evento.estado === 'orcamentado' || evento.estado === 'pre_reserva' ? 'data-dia--contorno' : ''}`} style={{ fontSize: 64 }}>{partes.dia}</span>
            <span className="titulo" style={{ fontSize: 17 }}>{partes.mes}</span>
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
          <h1 style={{ fontSize: evento.evento.length > 26 ? 25 : 30, overflowWrap: 'anywhere' }}>{evento.evento}</h1>
          <span style={{ fontSize: 15, color: 'var(--texto-suave)', lineHeight: 1.45 }}>
            {[partes?.semana, h, [evento.local, evento.concelho].filter(Boolean).join(', ')].filter(Boolean).join(', ')}
          </span>
          <span style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 12px', fontSize: 13, color: 'var(--texto-suave)' }}>
            <EtiquetaEstado estado={evento.estado} />
            {dias && <span>{dias}</span>}
          </span>
        </div>
      </div>

      <AcoesRapidas evento={evento} />

      {ativo && (
        <div className="cartao" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="rotulo-seccao">{faltam === 0 ? 'Tudo tratado' : faltam === 1 ? 'Falta uma coisa' : `Faltam ${faltam} coisas`}</h2>
          <Verificacoes evento={evento} />
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, padding: '4px 0' }}>
        <span style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 15 }}>
          Valor líquido
          {(evento.deslocacao_valor ?? 0) > 0 && (
            <span style={{ fontSize: 13, color: 'var(--texto-suave)' }}>
              {euros(evento.valor_base)} e {euros(evento.deslocacao_valor)} de deslocação
            </span>
          )}
        </span>
        <strong className="titulo numero" style={{ fontSize: 34 }}>{euros(evento.valor_total)}</strong>
      </div>

      {/* Quem escreveu no calendario Google que esta indisponivel neste dia. */}
      {ativo && (
        <Suspense fallback={null}>
          <AvisoIndisponiveis dia={diaDoEvento(evento.data)} />
        </Suspense>
      )}

      <Bloco titulo="Quando e onde">
        <Linha rotulo="Data" valor={`${dataExtenso(evento.data)}${h ? `, ${h}` : ''}`} />
        <Linha rotulo="Local" valor={evento.local} />
        <Linha rotulo="Concelho" valor={evento.concelho} />
      </Bloco>

      {(evento.contratante || evento.quem_tratou || evento.escalao || evento.deslocacao_descricao) && <Bloco titulo="Contratação">
        <Linha rotulo="Contratante" valor={evento.contratante?.nome} />
        {evento.contratante?.telefone && <Linha rotulo="Telefone" valor={evento.contratante.telefone} />}
        {evento.contratante?.email && <Linha rotulo="Email" valor={evento.contratante.email} />}
        <Linha rotulo="Quem tratou" valor={evento.quem_tratou?.nome} />
        <Linha rotulo="Escalão" valor={evento.escalao?.nome} />
        {evento.escalao?.condicoes && <Linha rotulo="Condições" valor={evento.escalao.condicoes} />}
        {evento.deslocacao_descricao && <Linha rotulo="Deslocação" valor={evento.deslocacao_descricao} />}
      </Bloco>}

      <Bloco titulo="Técnico e material">
        <Linha rotulo="Técnico" valor={evento.tecnico?.nome} />
        <Linha rotulo="Disponibilidade" valor={DISPONIBILIDADE_TECNICO[evento.disponibilidade_tecnico]} />
        {evento.material.length > 0 && <Linha rotulo="Material" valor={evento.material.join(', ')} />}
      </Bloco>

      {evento.setlist && (
        <div className="cartao" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <span className="rotulo-seccao">Setlist</span>
            <Link href={`/setlists/${evento.setlist.id}`} style={{ fontSize: 16, fontWeight: 700 }}>{evento.setlist.nome}</Link>
          </div>
          <Link href={`/setlists/${evento.setlist.id}/palco`} className="botao" style={{ width: 'auto' }}>Modo palco</Link>
        </div>
      )}

      <Bloco titulo="Estado e pagamento">
        {evento.referencia && <Linha rotulo="Referência" valor={evento.referencia} />}
        <Linha rotulo="Pagamento" valor={ESTADO_PAGAMENTO[evento.pago]} />
        {evento.data_proposta && <Linha rotulo="Data da proposta" valor={dataExtenso(evento.data_proposta)} />}
        {evento.data_aprovacao && <Linha rotulo="Data de aprovação" valor={dataExtenso(evento.data_aprovacao)} />}
      </Bloco>

      {(evento.contactos_extra || evento.notas) && (
        <Bloco titulo="Notas">
          {evento.contactos_extra && <Linha rotulo="Contactos extra" valor={evento.contactos_extra} />}
          {evento.notas && <p style={{ color: 'var(--texto-suave)', lineHeight: 1.6, fontSize: 15, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{evento.notas}</p>}
        </Bloco>
      )}

      {/* Apagar so para o admin. */}
      {sessao.ehAdmin && (
        <div style={{ marginTop: 8 }}>
          <BotaoApagar acao={apagar} confirmacao={`Apagar o evento "${evento.evento}"? Esta ação não se pode desfazer.`} etiqueta="Apagar evento" />
        </div>
      )}
    </section>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="cartao" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <h2 className="rotulo-seccao">{titulo}</h2>
      {children}
    </div>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor?: string | null }) {
  if (!valor) return null;
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, fontSize: 15 }}>
      <span style={{ color: 'var(--texto-suave)', flexShrink: 0 }}>{rotulo}</span>
      <span style={{ textAlign: 'right' }}>{valor}</span>
    </div>
  );
}
