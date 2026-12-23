import { Suspense } from 'react';
import Link from 'next/link';
import FiltrosEventos from '@/components/eventos/FiltrosEventos';
import CartaoEvento from '@/components/eventos/CartaoEvento';
import SeccaoCalendario from '@/components/eventos/SeccaoCalendario';
import Dica from '@/components/Dica';
import EstadoVazio from '@/components/EstadoVazio';
import MesCalendario from '@/components/eventos/MesCalendario';
import { listarEventos, listarParaMes } from '@/lib/consultas';
import { obterIndisponibilidades } from '@/lib/calendarioDados';
import { hojeEmPortugal } from '@/lib/calendario';
import { hora, mesAno } from '@/lib/formatar';
import { ESTADO_EVENTO, type EstadoEvento, type Evento } from '@/lib/tipos';

// Agrupa os eventos por mes, para uma vista de agenda legivel no telemovel.
function agruparPorMes(eventos: Evento[]) {
  const grupos = new Map<string, Evento[]>();
  for (const ev of eventos) {
    const chave = ev.data ? mesAno(ev.data) : 'Sem data';
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave)!.push(ev);
  }
  return Array.from(grupos.entries());
}

export default async function PaginaEventos({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string; mes?: string; vista?: string }>;
}) {
  const filtros = await searchParams;
  const comMes = Boolean(filtros.mes);
  const arquivo = filtros.vista === 'arquivo' && !comMes;
  const mensal = filtros.vista === 'mes' && !comMes;
  if (mensal) return <VistaMes />;
  const eventos = await listarEventos(filtros);
  const grupos = agruparPorMes(eventos);

  // Ligacao para a outra vista, mantendo o filtro de estado.
  const ligacao = (vista: 'proximos' | 'arquivo') => {
    const p = new URLSearchParams();
    if (filtros.estado) p.set('estado', filtros.estado);
    if (vista === 'arquivo') p.set('vista', 'arquivo');
    const q = p.toString();
    return q ? `/eventos?${q}` : '/eventos';
  };
  const estadoRotulo = filtros.estado ? ESTADO_EVENTO[filtros.estado as EstadoEvento]?.rotulo : undefined;

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="t-titulo" style={{ fontSize: 30 }}>Agenda</h1>
        <Link href="/eventos/novo" className="botao" style={{ width: 'auto' }}>
          Novo
        </Link>
      </div>

      <Dica id="eventos">
        Toca em <strong>Novo</strong> para marcar um evento. Vai mudando o estado: <strong>orçamentado</strong> quando
        envias a proposta, <strong>confirmado</strong> quando fecha a data, e <strong>realizado</strong> depois do
        concerto (fica logo um lembrete de recibo). Se marcares dois eventos no mesmo dia, a app avisa. O que
        escreverem no <strong>calendário Google</strong> aparece aqui: concertos novos para importar com um toque e as
        indisponibilidades de cada um (escrevam o nome e <strong>indisponível</strong> no título). Os eventos que já
        passaram vão sozinhos para o <strong>Arquivo</strong>.
      </Dica>

      {/* Com um mes escolhido, mostra esse mes inteiro. */}
      {comMes ? (
        <Link href="/eventos" style={{ fontSize: 14, color: 'var(--acento-forte)' }}>Voltar à agenda completa</Link>
      ) : (
        <Separadores ativo={arquivo ? 'arquivo' : 'proximos'} proximos={ligacao('proximos')} arquivo={ligacao('arquivo')} />
      )}

      {/* Calendario Google: so nos proximos. Carrega a parte, sem atrasar a
          agenda. Se nao estiver ligado ou falhar, nao aparece nada. */}
      {!arquivo && !comMes && (
        <Suspense fallback={null}>
          <SeccaoCalendario />
        </Suspense>
      )}

      <Suspense>
        <FiltrosEventos comMes={arquivo || comMes} />
      </Suspense>

      {eventos.length === 0 ? (
        arquivo ? (
          <EstadoVazio
            titulo="Arquivo vazio"
            texto={estadoRotulo ? `Sem eventos passados com o estado ${estadoRotulo}.` : 'Ainda não há eventos passados. Depois de cada concerto, ele passa para aqui sozinho.'}
          />
        ) : comMes ? (
          <EstadoVazio titulo="Sem eventos neste mês" texto="Escolhe outro mês ou limpa o filtro do mês." />
        ) : estadoRotulo ? (
          <EstadoVazio
            titulo="Nada nos próximos"
            texto={`Não há eventos ${estadoRotulo.toLowerCase()} daqui para a frente. Os que já passaram estão no Arquivo.`}
            accaoHref={ligacao('arquivo')}
            accaoEtiqueta="Ver no Arquivo"
          />
        ) : (
          <EstadoVazio
            titulo="Sem eventos marcados"
            texto="A agenda guarda concertos e propostas: data, local, contratante, valor e avisos de conflito de datas. Os eventos que já passaram estão no Arquivo."
            accaoHref="/eventos/novo"
            accaoEtiqueta="Marcar evento"
          />
        )
      ) : (
        grupos.map(([mes, lista]) => (
          <div key={mes}>
            <div className="mes-titulo">
              <h2 className="rotulo-seccao">{mes}</h2>
              <span style={{ fontSize: 14, color: 'var(--texto-fraco)' }}>{lista.length === 1 ? '1 data' : `${lista.length} datas`}</span>
            </div>
            <div className="datas">
              {lista.map((ev) => (
                <CartaoEvento key={ev.id} evento={ev} />
              ))}
            </div>
          </div>
        ))
      )}
    </section>
  );
}

function Separadores({ ativo, proximos, arquivo }: { ativo: 'proximos' | 'mes' | 'arquivo'; proximos: string; arquivo: string }) {
  const itens = [
    { id: 'proximos', href: proximos, etiqueta: 'Próximos' },
    { id: 'mes', href: '/eventos?vista=mes', etiqueta: 'Mês' },
    { id: 'arquivo', href: arquivo, etiqueta: 'Arquivo' },
  ];
  return (
    <nav aria-label="Vista da agenda" className="separadores">
      {itens.map((i) => (
        <Link key={i.id} href={i.href} className="separador" aria-current={ativo === i.id ? 'page' : undefined}>{i.etiqueta}</Link>
      ))}
    </nav>
  );
}

// Vista de mes: concertos e indisponibilidades no mesmo calendario, e as sextas
// e sabados livres, para responder na hora a quem liga a pedir uma data.
async function VistaMes() {
  const [eventos, indisponibilidades] = await Promise.all([
    listarParaMes(),
    obterIndisponibilidades().catch(() => ({ estado: 'erro' as const, lista: [] })),
  ]);
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="t-titulo" style={{ fontSize: 30 }}>Agenda</h1>
        <Link href="/eventos/novo" className="botao" style={{ width: 'auto' }}>Novo</Link>
      </div>
      <Separadores ativo="mes" proximos="/eventos" arquivo="/eventos?vista=arquivo" />
      <MesCalendario
        hoje={hojeEmPortugal()}
        calendarioLigado={indisponibilidades.estado === 'ligado'}
        eventos={eventos.map((e) => ({ id: e.id, evento: e.evento, estado: e.estado, local: e.local, dia: e.data!.slice(0, 10), hora: hora(e.data) }))}
        indisponiveis={indisponibilidades.lista.map((i) => ({ de: i.de, ate: i.ate, nome: i.membros.map((m) => m.nome.split(' ')[0]).join(' e ') || i.titulo }))}
      />
    </section>
  );
}
