'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import CifraFormatada from '@/components/cifras/CifraFormatada';
import { tomTransposto } from '@/lib/acordes';
import { TAGS_CIFRA } from '@/lib/tipos';
import { guardarPreferenciasRapido } from '@/app/(app)/preferencias/acoes';

// Instrumentos sugeridos para a escolha rapida no palco (sem a versao GERAL).
const INSTRUMENTOS = TAGS_CIFRA.filter((t) => t !== 'GERAL');

export interface MusicaPalco {
  titulo: string;
  artista: string | null;
  nota: string | null;
  tom: string | null;
  conteudo: string | null;
}

// Preferencias de cifra do membro, para semear os controlos e serem lembradas.
export interface PreferenciasPalco {
  tag: string | null;
  esconderAcordes: boolean;
  soTonica: boolean;
  tamanho: number;
}

// Modo palco: ecra cheio, texto grande, fundo escuro, ecra sempre aceso,
// transposicao dos acordes e navegacao entre musicas da setlist. As opcoes de
// visualizacao (tamanho, esconder acordes, so a tonica) sao por membro e ficam
// guardadas assim que se mexe nelas.
export default function ModoPalco({
  setlistId,
  nomeSetlist,
  musicas,
  inicio = 0,
  preferencias,
}: {
  setlistId: string;
  nomeSetlist: string;
  musicas: MusicaPalco[];
  inicio?: number;
  preferencias?: PreferenciasPalco;
}) {
  // O palco e desenhado por cima de tudo (portal no body), para cobrir mesmo o
  // cabecalho e a navegacao. So depois de montar no cliente e que existe body.
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  const [indice, setIndice] = useState(Math.min(Math.max(inicio, 0), Math.max(musicas.length - 1, 0)));
  // Tom por musica: o que se transpos numa musica fica lembrado neste aparelho.
  const chaveTons = `nasa-tons-${setlistId}`;
  const [tons, setTons] = useState<Record<string, number>>({});
  const [lista, setLista] = useState(false);
  const [vista, setVista] = useState(false);
  // Scroll automatico: 0 parado, 1 a 3 cada vez mais depressa.
  const [rolar, setRolar] = useState(0);
  const [tamanho, setTamanho] = useState(preferencias?.tamanho ?? 18);
  const [esconderAcordes, setEsconderAcordes] = useState(preferencias?.esconderAcordes ?? false);
  const [soTonica, setSoTonica] = useState(preferencias?.soTonica ?? false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  // Guarda o tamanho atual para o gesto de pinca o poder ler sem se re-subscrever.
  const tamanhoRef = useRef(tamanho);
  tamanhoRef.current = tamanho;
  // Instrumento do membro: pode ser escolhido aqui na primeira vez.
  const [tag, setTag] = useState<string | null>(preferencias?.tag ?? null);
  const [mostrarInstrumento, setMostrarInstrumento] = useState(false);
  const [mostrarGestos, setMostrarGestos] = useState(false);

  // Primeira vez: propoe escolher o instrumento (se ainda nao tiver) e mostra a
  // dica dos gestos. Cada uma so aparece uma vez (guardado no dispositivo).
  useEffect(() => {
    try {
      if (!tag && localStorage.getItem('nasa-palco-instrumento') !== 'adiado') setMostrarInstrumento(true);
      if (localStorage.getItem('nasa-palco-gestos') !== 'visto') setMostrarGestos(true);
    } catch {
      // Sem armazenamento: mostra na mesma, sem memoria.
    }
  }, [tag]);

  // Escolher o instrumento aqui: guarda e recarrega para abrir logo a versao
  // certa de cada musica.
  async function escolherInstrumento(valor: string) {
    setTag(valor);
    setMostrarInstrumento(false);
    try {
      await guardarPreferenciasRapido({ tag: valor, esconderAcordes, soTonica, tamanho });
      router.refresh();
    } catch {
      // Segue sem recarregar; a proxima abertura ja vem certa.
    }
  }

  function adiarInstrumento() {
    setMostrarInstrumento(false);
    try {
      localStorage.setItem('nasa-palco-instrumento', 'adiado');
    } catch {}
  }

  function fecharGestos() {
    setMostrarGestos(false);
    try {
      localStorage.setItem('nasa-palco-gestos', 'visto');
    } catch {}
  }

  const musica = musicas[indice];
  const semitons = musica ? tons[musica.titulo] ?? 0 : 0;

  function mudarTom(delta: number) {
    setTons((t) => {
      const novo = { ...t, [musica.titulo]: (((semitons + delta) % 12) + 12) % 12 };
      if (novo[musica.titulo] > 6) novo[musica.titulo] -= 12;
      try {
        localStorage.setItem(chaveTons, JSON.stringify(novo));
      } catch {}
      return novo;
    });
  }

  // Ao abrir: le os tons guardados e a musica pedida no endereco (?i=), que sem
  // rede pode nao ser a da pagina guardada.
  useEffect(() => {
    try {
      setTons(JSON.parse(localStorage.getItem(chaveTons) ?? '{}'));
    } catch {}
    const i = Number(new URLSearchParams(window.location.search).get('i'));
    if (i > 0 && i < musicas.length) setIndice(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Scroll automatico, a uma velocidade constante, ate ao fim da musica.
  useEffect(() => {
    const el = scrollRef.current;
    if (!rolar || !el) return;
    let quadro = 0;
    let antes = performance.now();
    let resto = 0;
    const passo = (agora: number) => {
      resto += ((agora - antes) / 1000) * [0, 10, 20, 34][rolar];
      antes = agora;
      const px = Math.floor(resto);
      if (px > 0) {
        el.scrollTop += px;
        resto -= px;
      }
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) setRolar(0);
      else quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [rolar, indice]);

  // Teclado e pedais Bluetooth (que enviam setas ou PageUp/PageDown): avancam
  // na pagina e, no fim, passam a musica seguinte. Espaco liga o scroll.
  const teclaRef = useRef<(e: KeyboardEvent) => void>(() => {});
  teclaRef.current = (e) => {
    const alvo = e.target as HTMLElement;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(alvo.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = scrollRef.current;
    if (!el) return;
    const salto = el.clientHeight * 0.8;
    if (e.key === 'Escape') {
      setLista(false);
      setVista(false);
    } else if (['PageDown', 'ArrowRight', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 4) irPara(indice + 1);
      else el.scrollBy({ top: salto, behavior: 'smooth' });
    } else if (['PageUp', 'ArrowLeft', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      if (el.scrollTop <= 4) irPara(indice - 1);
      else el.scrollBy({ top: -salto, behavior: 'smooth' });
    } else if (e.key === ' ' && alvo.tagName !== 'BUTTON' && alvo.tagName !== 'A') {
      e.preventDefault();
      setRolar((v) => (v ? 0 : 2));
    }
  };
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => teclaRef.current(e);
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);

  // Guarda as opcoes de visualizacao assim que mudam, para virem assim da
  // proxima vez. Espera um pouco (o tamanho muda muito depressa na pinca) e nao
  // guarda na primeira renderizacao.
  const primeiraRef = useRef(true);
  useEffect(() => {
    if (primeiraRef.current) {
      primeiraRef.current = false;
      return;
    }
    const t = setTimeout(() => {
      guardarPreferenciasRapido({ tag, esconderAcordes, soTonica, tamanho }).catch(() => {});
    }, 700);
    return () => clearTimeout(t);
  }, [esconderAcordes, soTonica, tamanho, tag]);

  // Pinca com dois dedos (pinch): aumenta ou diminui so o tamanho do texto da
  // cifra, sem mexer na pagina. Usa um ouvinte nao-passivo para poder impedir
  // o scroll enquanto se faz o gesto. Depende de "montado" para so ligar quando
  // o conteudo (e a referencia) ja existe no portal.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    let distInicial = 0;
    let tamanhoInicial = 0;
    const distancia = (toques: TouchList) =>
      Math.hypot(toques[1].clientX - toques[0].clientX, toques[1].clientY - toques[0].clientY);

    const aoIniciar = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        distInicial = distancia(e.touches);
        tamanhoInicial = tamanhoRef.current;
      }
    };
    const aoMover = (e: TouchEvent) => {
      if (e.touches.length === 2 && distInicial > 0) {
        e.preventDefault(); // nao deixa a pagina fazer scroll durante a pinca
        const razao = distancia(e.touches) / distInicial;
        const novo = Math.min(48, Math.max(12, Math.round(tamanhoInicial * razao)));
        setTamanho(novo);
      }
    };
    const aoTerminar = (e: TouchEvent) => {
      if (e.touches.length < 2) distInicial = 0;
    };

    el.addEventListener('touchstart', aoIniciar, { passive: false });
    el.addEventListener('touchmove', aoMover, { passive: false });
    el.addEventListener('touchend', aoTerminar);
    el.addEventListener('touchcancel', aoTerminar);
    return () => {
      el.removeEventListener('touchstart', aoIniciar);
      el.removeEventListener('touchmove', aoMover);
      el.removeEventListener('touchend', aoTerminar);
      el.removeEventListener('touchcancel', aoTerminar);
    };
  }, [montado]);

  // Manter o ecra aceso enquanto o modo palco esta aberto.
  useEffect(() => {
    let sentinela: any = null;
    async function pedir() {
      try {
        sentinela = await (navigator as any).wakeLock?.request('screen');
      } catch {
        // O dispositivo pode nao suportar; segue sem bloquear.
      }
    }
    pedir();
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') pedir();
    };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      document.removeEventListener('visibilitychange', aoVoltar);
      try { sentinela?.release?.(); } catch {}
    };
  }, []);

  // Ao mudar de musica, volta ao topo e para o scroll automatico.
  function irPara(novo: number) {
    if (novo < 0 || novo >= musicas.length) return;
    setIndice(novo);
    setRolar(0);
    setLista(false);
    scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }

  const seguinte = musicas[indice + 1];

  if (!montado || !musica) return null;
  const tomBase = musica.tom;
  const tomAtual = tomTransposto(tomBase, semitons) || (semitons !== 0 ? `${semitons > 0 ? '+' : ''}${semitons}` : '');

  return createPortal(
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'var(--fundo)', display: 'flex', flexDirection: 'column' }}>
      {/* Barra de topo */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: 'calc(10px + env(safe-area-inset-top)) 14px 10px', borderBottom: '1px solid var(--linha)' }}>
        <Link href={`/setlists/${setlistId}`} aria-label="Sair do modo palco" style={{ color: 'var(--texto-suave)', display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 18L18 6M6 6l12 12" /></svg>
          Sair
        </Link>
        <button type="button" className="palco-tecla" onClick={() => setLista((v) => !v)} aria-expanded={lista} aria-pressed={lista}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M4 6h16M4 12h16M4 18h10" /></svg>
          Música {indice + 1} de {musicas.length}
        </button>
      </div>

      {/* Titulo e tom */}
      <div style={{ padding: '12px 16px 6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
          <h1 className="titulo" style={{ fontSize: 24, lineHeight: 1.1 }}>{musica.titulo}</h1>
          {musica.nota && <span style={{ fontSize: 13, color: 'var(--acento)' }}>{musica.nota}</span>}
        </div>
        {tomAtual && (
          <span className="titulo" style={{ flexShrink: 0, fontSize: 24, color: semitons ? 'var(--acento-forte)' : 'var(--texto)', textTransform: 'none' }} aria-label={`Tom ${tomAtual}`}>{tomAtual}</span>
        )}
      </div>

      {/* Primeira vez: escolher o instrumento para ver a versao certa. */}
      {mostrarInstrumento && (
        <div style={{ margin: '4px 12px 0', padding: 12, borderRadius: 'var(--raio-pequeno)', background: 'var(--acento-suave)', border: '1px solid var(--acento)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ fontSize: 14, color: 'var(--texto)' }}>Que instrumento tocas? Abre logo a tua versão da cifra.</span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {INSTRUMENTOS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => escolherInstrumento(t)}
                style={{ minHeight: 36, padding: '6px 14px', borderRadius: 999, fontSize: 13, fontWeight: 600, background: 'var(--superficie-2)', border: '1px solid var(--linha)', color: 'var(--texto)' }}
              >
                {t}
              </button>
            ))}
            <button type="button" onClick={adiarInstrumento} style={{ minHeight: 36, padding: '6px 14px', borderRadius: 999, fontSize: 13, background: 'transparent', border: 'none', color: 'var(--texto-suave)' }}>
              Depois
            </button>
          </div>
        </div>
      )}

      {/* Primeira vez: dica dos gestos. */}
      {mostrarGestos && !mostrarInstrumento && (
        <div style={{ margin: '4px 12px 0', padding: '10px 12px', borderRadius: 'var(--raio-pequeno)', background: 'var(--superficie-2)', border: '1px solid var(--linha)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ flex: 1, fontSize: 12, color: 'var(--texto-suave)', lineHeight: 1.5 }}>
            Dois dedos aumentam o texto. <strong style={{ color: 'var(--texto)' }}>Rolar</strong> faz a cifra andar sozinha (toca outra vez para acelerar). Um pedal Bluetooth também passa páginas e músicas.
          </span>
          <button type="button" onClick={fecharGestos} aria-label="Percebi" style={{ flexShrink: 0, background: 'transparent', border: 'none', color: 'var(--texto-fraco)', padding: 2 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
      )}

      {/* Cifra, area grande e com scroll suave */}
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '8px 16px 40vh', touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' as any }}>
        {musica.conteudo ? (
          <CifraFormatada conteudo={musica.conteudo} semitons={semitons} tamanho={tamanho} esconderAcordes={esconderAcordes} soTonica={soTonica} />
        ) : (
          <p style={{ color: 'var(--texto-suave)', fontSize: 15 }}>Esta música ainda não tem cifra. Acrescenta uma no repertório.</p>
        )}
      </div>

      {/* Lista da setlist, por cima da cifra: saltar para qualquer musica. */}
      {lista && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 'calc(65px + env(safe-area-inset-top))', background: 'var(--fundo)', overflowY: 'auto', padding: '14px 16px calc(24px + env(safe-area-inset-bottom))' }}>
          <h2 className="rotulo-seccao" style={{ marginBottom: 10 }}>{nomeSetlist}</h2>
          <div className="linhas">
            {musicas.map((m, i) => (
              <button
                key={i}
                type="button"
                className="linha"
                aria-current={i === indice ? 'true' : undefined}
                onClick={() => irPara(i)}
                style={{ width: '100%', background: 'none', borderWidth: '0 0 1px', borderStyle: 'solid', borderColor: 'var(--linha)', color: i === indice ? 'var(--acento-forte)' : 'var(--texto)', textAlign: 'left', fontSize: 17 }}
              >
                <span style={{ display: 'flex', gap: 12, minWidth: 0 }}>
                  <span className="numero" style={{ minWidth: 22, color: 'var(--texto-fraco)' }}>{i + 1}</span>
                  <strong style={{ fontWeight: 600 }}>{m.titulo}</strong>
                </span>
                <span style={{ fontSize: 14, color: 'var(--texto-suave)' }}>{m.conteudo ? m.tom : 'sem cifra'}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Controlos: teclas grandes, para se usarem a tocar. */}
      {!lista && (
        <div style={{ borderTop: '1px solid var(--linha)', padding: '10px 12px calc(12px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {vista && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button type="button" className="palco-tecla" aria-pressed={esconderAcordes} onClick={() => setEsconderAcordes((v) => !v)}>Só letra</button>
              <button type="button" className="palco-tecla" aria-pressed={soTonica} onClick={() => setSoTonica((v) => !v)}>Só a tónica</button>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
            <Par>
              <button type="button" className="palco-tecla" onClick={() => mudarTom(-1)} aria-label="Descer meio tom">♭</button>
              <button type="button" className="palco-tecla" onClick={() => mudarTom(1)} aria-label="Subir meio tom">♯</button>
            </Par>
            <Par>
              <button type="button" className="palco-tecla" onClick={() => setTamanho((t) => Math.max(12, t - 1))} aria-label="Diminuir o texto">A−</button>
              <button type="button" className="palco-tecla" onClick={() => setTamanho((t) => Math.min(48, t + 1))} aria-label="Aumentar o texto">A+</button>
            </Par>
            <button type="button" className="palco-tecla" style={{ flex: 1 }} aria-pressed={rolar > 0} onClick={() => setRolar((v) => (v + 1) % 4)}>
              {rolar ? `Rolar ${rolar}` : 'Rolar'}
            </button>
            <button type="button" className="palco-tecla" aria-pressed={vista} aria-label="Opções de vista" onClick={() => setVista((v) => !v)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.5" /><circle cx="8" cy="17" r="2.5" /></svg>
            </button>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={() => irPara(indice - 1)} disabled={indice === 0} className="botao botao-secundario" style={{ width: 60, padding: 0, minHeight: 56, flexShrink: 0 }} aria-label="Música anterior">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <button type="button" onClick={() => irPara(indice + 1)} disabled={!seguinte} className="botao" style={{ minHeight: 56, justifyContent: 'space-between', padding: '0 16px', minWidth: 0 }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 17 }}>{seguinte ? seguinte.titulo : 'Última música'}</span>
              {seguinte && <svg style={{ flexShrink: 0 }} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><path d="M9 18l6-6-6-6" /></svg>}
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}

function Par({ children }: { children: React.ReactNode }) {
  return <span style={{ display: 'flex', gap: 4 }}>{children}</span>;
}
