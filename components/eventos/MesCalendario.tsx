'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import EtiquetaEstado from '@/components/EtiquetaEstado';
import { mostrarToast } from '@/lib/toast';
import type { EstadoEvento } from '@/lib/tipos';

interface EventoMes { id: string; evento: string; estado: EstadoEvento; local: string | null; dia: string; hora: string }
interface Indisponivel { de: string; ate: string; nome: string }

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const SEMANA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
const SEMANA_LONGA = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];

const iso = (a: number, m: number, d: number) => new Date(Date.UTC(a, m, d)).toISOString().slice(0, 10);
// 0 = segunda, 6 = domingo.
const diaSemana = (dia: string) => (new Date(`${dia}T00:00:00Z`).getUTCDay() + 6) % 7;

export default function MesCalendario({
  hoje,
  eventos,
  indisponiveis,
  calendarioLigado,
}: {
  hoje: string;
  eventos: EventoMes[];
  indisponiveis: Indisponivel[];
  calendarioLigado: boolean;
}) {
  const [ano, setAno] = useState(Number(hoje.slice(0, 4)));
  const [mes, setMes] = useState(Number(hoje.slice(5, 7)) - 1);
  const [escolhido, setEscolhido] = useState(hoje);

  const porDia = useMemo(() => {
    const m = new Map<string, EventoMes[]>();
    for (const e of eventos) m.set(e.dia, [...(m.get(e.dia) ?? []), e]);
    return m;
  }, [eventos]);
  const quemFalta = (dia: string) => Array.from(new Set(indisponiveis.filter((i) => i.de <= dia && dia <= i.ate).map((i) => i.nome)));

  const total = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const dias = Array.from({ length: total }, (_, i) => iso(ano, mes, i + 1));
  const vazios = diaSemana(dias[0]);

  // Sextas e sabados sem nada marcado e com toda a gente disponivel.
  const livres = dias.filter((d) => d >= hoje && [4, 5].includes(diaSemana(d)) && !porDia.has(d) && quemFalta(d).length === 0);
  const textoLivres = livres.map((d) => `${SEMANA[diaSemana(d)]} ${Number(d.slice(8))}`).join(', ');

  function mudar(delta: number) {
    const d = new Date(Date.UTC(ano, mes + delta, 1));
    setAno(d.getUTCFullYear());
    setMes(d.getUTCMonth());
    const primeiro = iso(d.getUTCFullYear(), d.getUTCMonth(), 1);
    setEscolhido(primeiro.slice(0, 7) === hoje.slice(0, 7) ? hoje : primeiro);
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(`Datas livres em ${MESES[mes].toLowerCase()} de ${ano}: ${textoLivres}.`);
      mostrarToast('ok', 'Datas livres copiadas');
    } catch {
      mostrarToast('erro', 'Não foi possível copiar');
    }
  }

  const doDia = porDia.get(escolhido) ?? [];
  const faltam = quemFalta(escolhido);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button type="button" className="palco-tecla" onClick={() => mudar(-1)} aria-label="Mês anterior">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <h2 className="titulo" style={{ fontSize: 24 }} aria-live="polite">{MESES[mes]} {ano}</h2>
        <button type="button" className="palco-tecla" onClick={() => mudar(1)} aria-label="Mês seguinte">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden><path d="M9 18l6-6-6-6" /></svg>
        </button>
      </div>

      <div>
        <div className="mes-grelha" aria-hidden>
          {SEMANA.map((s) => <span key={s} className="mes-semana">{s}</span>)}
        </div>
        <div className="mes-grelha">
          {Array.from({ length: vazios }, (_, i) => <span key={`v${i}`} />)}
          {dias.map((d) => {
            const evs = porDia.get(d) ?? [];
            const falta = quemFalta(d);
            const certo = evs.some((e) => e.estado === 'confirmado' || e.estado === 'realizado');
            const classes = [
              'mes-dia',
              diaSemana(d) >= 4 ? 'mes-dia--fds' : '',
              d < hoje ? 'mes-dia--passado' : '',
              d === hoje ? 'mes-dia--hoje' : '',
              certo ? 'mes-dia--concerto' : evs.length ? 'mes-dia--pendente' : '',
            ].join(' ');
            const descricao = [
              `${SEMANA_LONGA[diaSemana(d)]}, ${Number(d.slice(8))}`,
              ...evs.map((e) => e.evento),
              falta.length ? `indisponível: ${falta.join(', ')}` : '',
            ].filter(Boolean).join('. ');
            return (
              <button key={d} type="button" className={classes} aria-pressed={d === escolhido} aria-label={descricao} onClick={() => setEscolhido(d)}>
                {Number(d.slice(8))}
                {falta.length > 0 && <span className="mes-falta" aria-hidden />}
              </button>
            );
          })}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', marginTop: 12, fontSize: 13, color: 'var(--texto-suave)' }}>
          <Legenda estilo={{ background: 'var(--acento)' }} texto="Concerto" />
          <Legenda estilo={{ border: '1.5px dashed var(--acento)' }} texto="Por confirmar" />
          <Legenda estilo={{ background: 'var(--estado-recusado)', borderRadius: '50%', width: 9, height: 9 }} texto="Alguém indisponível" />
        </div>
      </div>

      {/* O dia escolhido */}
      <div className="cartao" style={{ display: 'flex', flexDirection: 'column', gap: 12 }} aria-live="polite">
        <strong style={{ fontSize: 16 }}>
          {SEMANA_LONGA[diaSemana(escolhido)][0].toUpperCase() + SEMANA_LONGA[diaSemana(escolhido)].slice(1)}, {Number(escolhido.slice(8))} de {MESES[Number(escolhido.slice(5, 7)) - 1].toLowerCase()}
        </strong>
        {doDia.map((e) => (
          <Link key={e.id} href={`/eventos/${e.id}`} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <span className="data-nome">{e.evento}</span>
            <span style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 12px', fontSize: 14, color: 'var(--texto-suave)' }}>
              {[e.hora, e.local].filter(Boolean).join(', ')}
              <EtiquetaEstado estado={e.estado} />
            </span>
          </Link>
        ))}
        {faltam.length > 0 && <span style={{ fontSize: 14 }}><strong style={{ color: 'var(--estado-recusado)' }}>Indisponível:</strong> {faltam.join(', ')}</span>}
        {doDia.length === 0 && faltam.length === 0 && (
          <span style={{ fontSize: 14, color: 'var(--texto-suave)' }}>{escolhido < hoje ? 'Sem concertos neste dia.' : 'Dia livre, com toda a gente disponível.'}</span>
        )}
        {escolhido >= hoje && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <Link href={`/eventos/novo?data=${escolhido}`} className={doDia.length ? 'botao botao-secundario' : 'botao'} style={{ padding: '0 10px' }}>Marcar concerto</Link>
            <Link href={`/disponibilidade?marcar=1&dia=${escolhido}#marcar`} className="botao botao-secundario" style={{ padding: '0 10px' }}>Não posso</Link>
          </div>
        )}
      </div>

      {/* A resposta a "tem datas em julho?" */}
      {dias[total - 1] >= hoje && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h2 className="rotulo-seccao">Sextas e sábados livres</h2>
          {livres.length === 0 ? (
            <p style={{ fontSize: 15, color: 'var(--texto-suave)' }}>Nenhum neste mês.</p>
          ) : (
            <>
              <p style={{ fontSize: 17, lineHeight: 1.6 }}>{textoLivres}</p>
              <button type="button" className="botao botao-secundario" style={{ width: 'auto', alignSelf: 'flex-start' }} onClick={copiar}>Copiar para enviar</button>
            </>
          )}
          {!calendarioLigado && <p style={{ fontSize: 13, color: 'var(--texto-fraco)' }}>Sem ligação ao calendário Google: não conta com as indisponibilidades.</p>}
        </div>
      )}
    </div>
  );
}

function Legenda({ estilo, texto }: { estilo: React.CSSProperties; texto: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
      <span aria-hidden style={{ width: 14, height: 14, borderRadius: 4, ...estilo }} />
      {texto}
    </span>
  );
}
