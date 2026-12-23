import { Suspense } from 'react';
import Link from 'next/link';
import AvisoCalendarioPainel from '@/components/eventos/AvisoCalendarioPainel';
import Bilhete from '@/components/eventos/Bilhete';
import CartaoEvento from '@/components/eventos/CartaoEvento';
import Dica from '@/components/Dica';
import { carregarPainel } from '@/lib/consultas';
import { obterSessao } from '@/lib/sessao';
import { euros } from '@/lib/formatar';
import { ESTADO_EVENTO, type EstadoEvento } from '@/lib/tipos';

// Painel: visao rapida do estado da banda. Tudo tocavel para abrir o detalhe.
export default async function PaginaPainel() {
  const [dados, sessao] = await Promise.all([carregarPainel(), obterSessao()]);
  const agora = new Date().toISOString();

  const estados = Object.keys(ESTADO_EVENTO) as EstadoEvento[];
  const totalPipeline = estados.reduce((soma, e) => soma + (dados.pipeline[e] ?? 0), 0);

  const proximo = dados.proximos[0];
  const restantes = dados.proximos.slice(1);

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
      <h1 className="so-leitor">Painel</h1>

      {proximo && <Bilhete evento={proximo} />}

      <Dica id="painel">
        Este é o ponto de partida: próximo concerto, agenda, propostas e contas num relance. Navega pela barra de
        baixo (Painel, Agenda, Setlists, Recibos). Cada cartão abre com um toque.
      </Dica>

      {/* Primeiros passos: so aparece enquanto a app estiver vazia (sem eventos). */}
      {totalPipeline === 0 && (
        <div className="cartao" style={{ display: 'flex', flexDirection: 'column', gap: 14, background: 'linear-gradient(135deg, var(--superficie-quente), var(--superficie) 70%)', borderColor: 'var(--linha-quente)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="rotulo-seccao">Primeiros passos</span>
            <span style={{ fontSize: 13, color: 'var(--texto-suave)', lineHeight: 1.5 }}>Põe a app a andar em três passos. Podes fazer por qualquer ordem.</span>
          </div>
          <PassoInicial numero={1} href="/eventos/novo" titulo="Marcar o primeiro evento" texto="Data, local, contratante e valor." />
          <PassoInicial numero={2} href="/equipa" titulo="Adicionar a equipa" texto="Os músicos e os técnicos de som." />
          <PassoInicial numero={3} href="/repertorio" titulo="Meter o repertório" texto="As músicas e as cifras para o palco." />
        </div>
      )}

      {/* O que precisa de alguem. O calendario carrega a parte e nunca atrasa nem
          deita o painel abaixo. */}
      <div className="linhas" style={{ borderTop: 'none', gap: 0 }}>
        <Suspense fallback={null}>
          <AvisoCalendarioPainel />
        </Suspense>
        {dados.recibosPorPassar > 0 && (
          <LinhaTratar href="/recibos" n={dados.recibosPorPassar} texto={dados.recibosPorPassar === 1 ? 'recibo por passar' : 'recibos por passar'} />
        )}
        {dados.indicadores.propostasEmAberto > 0 && (
          <LinhaTratar href="/eventos?estado=orcamentado" n={dados.indicadores.propostasEmAberto} texto={dados.indicadores.propostasEmAberto === 1 ? 'proposta à espera de resposta' : 'propostas à espera de resposta'} />
        )}
      </div>

      {/* Proximos concertos (a seguir ao destaque) */}
      {restantes.length > 0 && (
        <div>
          <div className="mes-titulo">
            <h2 className="rotulo-seccao">A seguir</h2>
            <Link href="/eventos" style={{ fontSize: 14, color: 'var(--acento-forte)' }}>Ver a agenda</Link>
          </div>
          <div className="datas">
            {restantes.map((ev) => <CartaoEvento key={ev.id} evento={ev} mostrarMes />)}
          </div>
        </div>
      )}

      {!proximo && totalPipeline > 0 && (
        <div className="cartao" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center' }}>
          <p style={{ color: 'var(--texto-suave)' }}>Nada agendado para os próximos dias.</p>
          <Link href="/eventos/novo" className="botao" style={{ width: 'auto' }}>Marcar evento</Link>
        </div>
      )}

      {totalPipeline > 0 && <AnoEmPalco {...dados.ano} mesAtual={new Date(agora).getUTCMonth()} />}

      {/* Atalhos para o resto (fora da barra inferior) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 className="rotulo-seccao">Mais</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          <Atalho href="/repertorio" etiqueta="Repertório" icone={<IconeNota />} />
          <Atalho href="/contactos" etiqueta="Contactos" icone={<IconePessoa />} />
          <Atalho href="/equipa" etiqueta="Equipa" icone={<IconePessoas />} />
          <Atalho href="/automacoes" etiqueta="Automações" icone={<IconeRaio />} />
          <Atalho href="/guia" etiqueta="Guia da app" icone={<IconeGuia />} />
          {sessao.ehAdmin && <Atalho href="/definicoes" etiqueta="Definições" icone={<IconeRoda />} />}
        </div>
      </div>

      {!sessao.ehAdmin && (
        <p style={{ fontSize: 12, color: 'var(--texto-fraco)', textAlign: 'center' }}>
          Sessão de membro: podes criar e editar, mas não apagar nem alterar a configuração.
        </p>
      )}
    </section>
  );
}

function PassoInicial({ numero, href, titulo, texto }: { numero: number; href: string; titulo: string; texto: string }) {
  return (
    <Link href={href} style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'var(--texto)' }}>
      <span
        aria-hidden
        style={{
          flexShrink: 0,
          width: 30,
          height: 30,
          borderRadius: 999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--acento-suave)',
          border: '1px solid var(--acento)',
          color: 'var(--acento-forte)',
          fontWeight: 700,
          fontSize: 14,
        }}
      >
        {numero}
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 1, flex: 1, minWidth: 0 }}>
        <strong style={{ fontSize: 15 }}>{titulo}</strong>
        <span style={{ fontSize: 12, color: 'var(--texto-suave)' }}>{texto}</span>
      </span>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--texto-fraco)" strokeWidth="1.8"><path d="M9 18l6-6-6-6" /></svg>
    </Link>
  );
}

function Atalho({ href, etiqueta, icone }: { href: string; etiqueta: string; icone: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="cartao"
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 84, color: 'var(--texto)', textAlign: 'center' }}
    >
      <span style={{ color: 'var(--texto-suave)' }}>{icone}</span>
      <span style={{ fontSize: 12, letterSpacing: '0.02em' }}>{etiqueta}</span>
    </Link>
  );
}

function IconeGuia() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="9" /><path d="M10 8.5l5 3.5-5 3.5z" /></svg>;
}
function IconeNota() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></svg>;
}
function IconePessoa() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M20 21a8 8 0 1 0-16 0" /><circle cx="12" cy="8" r="4" /></svg>;
}
function IconePessoas() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="9" cy="8" r="3.5" /><path d="M2 21a7 7 0 0 1 14 0" /><path d="M17 5.5a3.5 3.5 0 0 1 0 6.5M22 21a7 7 0 0 0-5-6.7" /></svg>;
}
function IconeRaio() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" /></svg>;
}
function IconeRoda() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.3 1a7 7 0 0 0-1.7-1L16.5 3h-4l-.4 2.6a7 7 0 0 0-1.7 1l-2.3-1-2 3.4L4.1 11a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7 7 0 0 0 1.7-1l2.3 1 2-3.4-2-1.5a7 7 0 0 0 .1-1z" /></svg>;
}

// Uma linha do que ha para tratar: quantidade em grande e para onde ir.
function LinhaTratar({ href, n, texto }: { href: string; n: number; texto: string }) {
  return (
    <Link href={href} className="linha">
      <span style={{ display: 'flex', alignItems: 'baseline', gap: 10, fontSize: 15 }}>
        <strong className="titulo numero" style={{ fontSize: 22, minWidth: 22 }}>{n}</strong>
        {texto}
      </span>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--texto-fraco)" strokeWidth="2" aria-hidden><path d="M9 18l6-6-6-6" /></svg>
    </Link>
  );
}

const LETRAS_MES = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const NOMES_MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

// Concertos por mes no ano corrente (realizados e confirmados).
function AnoEmPalco({ ano, porMes, concertos, valor, mesAtual }: { ano: number; porMes: number[]; concertos: number; valor: number; mesAtual: number }) {
  const maximo = Math.max(1, ...porMes);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <h2 className="rotulo-seccao">{ano} em palco</h2>
        <p style={{ fontSize: 14, color: 'var(--texto-suave)', marginTop: 4 }}>
          {concertos} {concertos === 1 ? 'concerto' : 'concertos'}, {euros(valor)}
        </p>
      </div>
      <div className="ano-barras">
        {porMes.map((n, i) => (
          <Link
            key={i}
            href={`/eventos?mes=${ano}-${String(i + 1).padStart(2, '0')}`}
            className={`ano-mes ${n ? 'ano-mes--com' : ''} ${i === mesAtual ? 'ano-mes--agora' : ''}`}
            aria-label={`${NOMES_MES[i]}: ${n} ${n === 1 ? 'concerto' : 'concertos'}`}
          >
            {n > 0 && <span className="numero">{n}</span>}
            <span className="ano-barra" style={{ height: `${(n / maximo) * 52}px` }} />
            <span>{LETRAS_MES[i]}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
