import { criarClienteServidor } from '@/lib/supabase/server';
import type {
  Evento, Contacto, Equipa, Escalao, Repertorio, Recibo, Definicoes,
  Cifra, Setlist, SetlistMusica,
} from '@/lib/tipos';
import { hojeEmPortugal } from '@/lib/calendario';

// Preferencias de cifra do login atual (privadas). Resiliente: se a migracao
// 0006 ainda nao tiver corrido, devolve os valores por defeito sem rebentar.
export interface PreferenciasCifra {
  tag: string | null;
  esconderAcordes: boolean;
  soTonica: boolean;
  tamanho: number;
}

const PREFERENCIAS_DEFEITO: PreferenciasCifra = {
  tag: null,
  esconderAcordes: false,
  soTonica: false,
  tamanho: 18,
};

// Escolhe, de entre as versoes de uma musica, a que um membro deve ver:
//   1. a escolha manual desta musica (escolhidaId), se existir
//   2. a versao com a etiqueta do seu instrumento (por exemplo "BAIXO")
//   3. a versao base (por_defeito)
//   4. a primeira que houver
// Usada no palco e na ficha da musica, para nao haver duas regras diferentes.
export function escolherCifraPreferida<T extends { id: string; nome_versao: string | null; por_defeito: boolean }>(
  cifras: T[],
  tag: string | null | undefined,
  escolhidaId?: string | null
): T | null {
  if (cifras.length === 0) return null;
  if (escolhidaId) {
    const manual = cifras.find((c) => c.id === escolhidaId);
    if (manual) return manual;
  }
  const t = (tag ?? '').trim().toLowerCase();
  const porTag = t
    ? cifras.find((c) => (c.nome_versao ?? '').trim().toLowerCase().includes(t))
    : undefined;
  return porTag ?? cifras.find((c) => c.por_defeito) ?? cifras[0];
}

// Escolhas manuais de versao do login atual, por musica: { musica_id: cifra_id }.
// Resiliente: se a tabela ainda nao existir (migracao 0007), devolve vazio.
export async function obterEscolhasCifra(musicaIds: string[]): Promise<Record<string, string>> {
  if (musicaIds.length === 0) return {};
  try {
    const supabase = await criarClienteServidor();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return {};

    const { data, error } = await supabase
      .from('cifras_escolhidas')
      .select('musica_id, cifra_id')
      .eq('user_id', user.id)
      .in('musica_id', musicaIds);
    if (error || !data) return {};

    const mapa: Record<string, string> = {};
    for (const linha of data as { musica_id: string; cifra_id: string }[]) mapa[linha.musica_id] = linha.cifra_id;
    return mapa;
  } catch {
    return {};
  }
}

export async function obterPreferenciasCifra(): Promise<PreferenciasCifra> {
  try {
    const supabase = await criarClienteServidor();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return PREFERENCIAS_DEFEITO;

    const { data, error } = await supabase
      .from('perfis')
      .select('cifra_tag, cifra_esconder_acordes, cifra_so_tonica, cifra_tamanho')
      .eq('id', user.id)
      .single();

    if (error || !data) return PREFERENCIAS_DEFEITO;
    return {
      tag: (data as any).cifra_tag ?? null,
      esconderAcordes: !!(data as any).cifra_esconder_acordes,
      soTonica: !!(data as any).cifra_so_tonica,
      tamanho: (data as any).cifra_tamanho ?? 18,
    };
  } catch {
    return PREFERENCIAS_DEFEITO;
  }
}

// Definicoes da app (linha unica). Devolve null se ainda nao houver ligacao.
export async function obterDefinicoes(): Promise<Definicoes | null> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from('definicoes').select('*').eq('id', 1).single();
  return (data as Definicoes) ?? null;
}

// Consultas do lado do servidor. Todas toleram falhas de ligacao,
// devolvendo listas vazias, para a interface renderizar sem rebentar.

export interface OpcoesEvento {
  contactos: Pick<Contacto, 'id' | 'nome' | 'entidade'>[];
  membros: Pick<Equipa, 'id' | 'nome'>[];
  tecnicos: Pick<Equipa, 'id' | 'nome'>[];
  escaloes: Pick<Escalao, 'id' | 'nome' | 'valor_base'>[];
  setlists: Pick<Setlist, 'id' | 'nome' | 'por_defeito'>[];
  setlistPorDefeitoId: string | null;
}

export async function carregarOpcoesEvento(): Promise<OpcoesEvento> {
  const supabase = await criarClienteServidor();
  const [contactos, equipa, escaloes, setlistsRes] = await Promise.all([
    supabase.from('contactos').select('id, nome, entidade').order('nome'),
    supabase.from('equipa').select('id, nome, papel').eq('ativo', true).order('nome'),
    supabase.from('escaloes').select('id, nome, valor_base').order('nome'),
    supabase.from('setlists').select('id, nome, por_defeito').order('por_defeito', { ascending: false }).order('nome'),
  ]);

  const elementos = equipa.data ?? [];
  const setlists = (setlistsRes.data as any[]) ?? [];
  return {
    contactos: contactos.data ?? [],
    membros: elementos.filter((e: any) => e.papel === 'membro'),
    tecnicos: elementos.filter((e: any) => e.papel === 'tecnico'),
    escaloes: escaloes.data ?? [],
    setlists,
    setlistPorDefeitoId: setlists.find((s) => s.por_defeito)?.id ?? null,
  };
}

// Evento com os nomes das entidades relacionadas, para a ficha.
export interface EventoDetalhado extends Evento {
  contratante: { nome: string; telefone: string | null; email: string | null } | null;
  quem_tratou: { nome: string } | null;
  tecnico: { nome: string } | null;
  escalao: { nome: string; condicoes: string | null } | null;
  setlist: { id: string; nome: string } | null;
}

export async function obterEvento(id: string): Promise<EventoDetalhado | null> {
  const supabase = await criarClienteServidor();
  await promoverConcertosRealizados();

  const base = `*,
       contratante:contactos!eventos_contratante_id_fkey (nome, telefone, email),
       quem_tratou:equipa!eventos_quem_tratou_id_fkey (nome),
       tecnico:equipa!eventos_tecnico_id_fkey (nome),
       escalao:escaloes!eventos_escalao_id_fkey (nome, condicoes)`;

  // Tenta com a setlist. Se a tabela ainda nao existir (migracao 0005 por
  // aplicar), volta a consultar sem a setlist, para o evento abrir na mesma.
  const comSetlist = await supabase
    .from('eventos')
    .select(`${base},\n       setlist:setlists!eventos_setlist_id_fkey (id, nome)`)
    .eq('id', id)
    .single();

  if (!comSetlist.error && comSetlist.data) {
    return comSetlist.data as unknown as EventoDetalhado;
  }

  const semSetlist = await supabase.from('eventos').select(base).eq('id', id).single();
  if (semSetlist.error || !semSetlist.data) return null;
  return { ...(semSetlist.data as any), setlist: null } as EventoDetalhado;
}

export interface FiltrosEventos {
  estado?: string;
  mes?: string; // formato AAAA-MM
  vista?: string; // 'arquivo' para os eventos ja passados; senao, os proximos
}

// Inicio do dia de hoje, no formato em que a app guarda as datas (a hora do
// relogio, sem fuso). O que comeca antes disto ja passou e vai para o arquivo.
function inicioDeHoje(): string {
  return `${hojeEmPortugal()}T00:00:00.000Z`;
}

// Passa a "realizado" os concertos confirmados cuja data ja passou (o dia do
// evento terminou). Automatico: e chamado ao carregar a agenda e o painel, para
// nao ser preciso mudar o estado a mao depois de cada concerto.
export async function promoverConcertosRealizados(): Promise<void> {
  try {
    const supabase = await criarClienteServidor();
    const hoje = new Date().toISOString().slice(0, 10); // meia-noite de hoje (UTC)
    await supabase
      .from('eventos')
      .update({ estado: 'realizado' })
      .eq('estado', 'confirmado')
      .lt('data', hoje);
  } catch {
    // Silencioso: se falhar, o estado fica como esta ate a proxima vez.
  }
}

// Lista da agenda. Por defeito so os proximos (de hoje em diante, mais os que
// ainda nao tem data, para alguem os completar), do mais proximo ao mais longe.
// Na vista "arquivo", os que ja passaram, do mais recente para tras. Com um mes
// escolhido mostra esse mes inteiro, seja passado ou futuro.
export async function listarEventos(filtros: FiltrosEventos = {}): Promise<Evento[]> {
  const supabase = await criarClienteServidor();
  await promoverConcertosRealizados();
  const arquivo = filtros.vista === 'arquivo' && !filtros.mes;
  let consulta = supabase
    .from('eventos')
    .select('*')
    .order('data', { ascending: !arquivo, nullsFirst: false });

  if (filtros.estado && filtros.estado !== 'todos') {
    consulta = consulta.eq('estado', filtros.estado);
  }
  if (filtros.mes) {
    const [ano, mes] = filtros.mes.split('-').map(Number);
    if (ano && mes) {
      const inicio = new Date(Date.UTC(ano, mes - 1, 1)).toISOString();
      const fim = new Date(Date.UTC(ano, mes, 1)).toISOString();
      consulta = consulta.gte('data', inicio).lt('data', fim);
    }
  } else if (arquivo) {
    consulta = consulta.lt('data', inicioDeHoje());
  } else {
    consulta = consulta.or(`data.gte.${inicioDeHoje()},data.is.null`);
  }

  const { data } = await consulta;
  return (data as Evento[]) ?? [];
}

// Todos os eventos com data que ocupam um dia, para a vista de mes.
export async function listarParaMes(): Promise<Pick<Evento, 'id' | 'evento' | 'estado' | 'data' | 'local'>[]> {
  const supabase = await criarClienteServidor();
  await promoverConcertosRealizados();
  const { data } = await supabase
    .from('eventos')
    .select('id, evento, estado, data, local')
    .in('estado', ['orcamentado', 'pre_reserva', 'confirmado', 'realizado'])
    .order('data', { ascending: true });
  return ((data as Pick<Evento, 'id' | 'evento' | 'estado' | 'data' | 'local'>[]) ?? []).filter((e) => e.data);
}

// -----------------------------------------------------------------------------
// Escaloes.
// -----------------------------------------------------------------------------

export async function listarEscaloes(): Promise<Escalao[]> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from('escaloes').select('*').order('nome');
  return (data as Escalao[]) ?? [];
}

export async function obterEscalao(id: string): Promise<Escalao | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from('escaloes').select('*').eq('id', id).single();
  if (error || !data) return null;
  return data as Escalao;
}

// -----------------------------------------------------------------------------
// Contactos.
// -----------------------------------------------------------------------------

export async function listarContactos(): Promise<Contacto[]> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from('contactos').select('*').order('nome');
  return (data as Contacto[]) ?? [];
}

export interface ContactoComHistorico extends Contacto {
  eventos: Pick<Evento, 'id' | 'evento' | 'estado' | 'data' | 'local' | 'valor_total'>[];
}

export async function obterContacto(id: string): Promise<ContactoComHistorico | null> {
  const supabase = await criarClienteServidor();
  const [contacto, eventos] = await Promise.all([
    supabase.from('contactos').select('*').eq('id', id).single(),
    supabase
      .from('eventos')
      .select('id, evento, estado, data, local, valor_total')
      .eq('contratante_id', id)
      .order('data', { ascending: false }),
  ]);
  if (contacto.error || !contacto.data) return null;
  return { ...(contacto.data as Contacto), eventos: (eventos.data as any) ?? [] };
}

// -----------------------------------------------------------------------------
// Equipa.
// -----------------------------------------------------------------------------

export async function listarEquipa(): Promise<Equipa[]> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from('equipa').select('*').order('papel').order('nome');
  return (data as Equipa[]) ?? [];
}

export async function obterMembro(id: string): Promise<Equipa | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from('equipa').select('*').eq('id', id).single();
  if (error || !data) return null;
  return data as Equipa;
}

// -----------------------------------------------------------------------------
// Repertorio.
// -----------------------------------------------------------------------------

export async function listarRepertorio(filtros: { decada?: string; ativo?: string } = {}): Promise<Repertorio[]> {
  const supabase = await criarClienteServidor();
  let consulta = supabase.from('repertorio').select('*').order('artista_original').order('musica');
  if (filtros.decada) consulta = consulta.eq('decada', filtros.decada);
  if (filtros.ativo === 'sim') consulta = consulta.eq('ativo', true);
  if (filtros.ativo === 'nao') consulta = consulta.eq('ativo', false);
  const { data } = await consulta;
  return (data as Repertorio[]) ?? [];
}

export async function obterMusica(id: string): Promise<Repertorio | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from('repertorio').select('*').eq('id', id).single();
  if (error || !data) return null;
  return data as Repertorio;
}

// -----------------------------------------------------------------------------
// Cifras.
// -----------------------------------------------------------------------------

export async function listarCifras(musicaId: string): Promise<Cifra[]> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase
    .from('cifras')
    .select('*')
    .eq('musica_id', musicaId)
    .order('por_defeito', { ascending: false })
    .order('nome_versao');
  return (data as Cifra[]) ?? [];
}

export async function obterCifra(id: string): Promise<Cifra | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from('cifras').select('*').eq('id', id).single();
  if (error || !data) return null;
  return data as Cifra;
}

// Cifras de varias musicas de uma vez, agrupadas por musica (para as setlists).
export async function cifrasPorMusicas(
  ids: string[]
): Promise<Record<string, Pick<Cifra, 'id' | 'nome_versao' | 'por_defeito'>[]>> {
  if (ids.length === 0) return {};
  const supabase = await criarClienteServidor();
  const { data } = await supabase
    .from('cifras')
    .select('id, musica_id, nome_versao, por_defeito')
    .in('musica_id', ids)
    .order('por_defeito', { ascending: false })
    .order('nome_versao');
  const mapa: Record<string, any[]> = {};
  for (const c of (data as any[]) ?? []) {
    (mapa[c.musica_id] ??= []).push(c);
  }
  return mapa;
}

// -----------------------------------------------------------------------------
// Setlists.
// -----------------------------------------------------------------------------

export interface SetlistComContagem extends Setlist {
  total: number;
}

export async function listarSetlists(): Promise<SetlistComContagem[]> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase
    .from('setlists')
    .select('*, setlist_musicas(count)')
    .order('por_defeito', { ascending: false })
    .order('nome');
  return ((data as any[]) ?? []).map((s) => ({
    ...s,
    total: s.setlist_musicas?.[0]?.count ?? 0,
  }));
}

export async function setlistPorDefeito(): Promise<Setlist | null> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from('setlists').select('*').eq('por_defeito', true).limit(1).maybeSingle();
  return (data as Setlist) ?? null;
}

// Item de setlist ja com a musica e a cifra escolhida (ou a por defeito).
export interface ItemSetlist extends SetlistMusica {
  musica: Pick<Repertorio, 'id' | 'musica' | 'artista_original' | 'duracao' | 'tom'> | null;
  cifra: Cifra | null;
}

export interface SetlistDetalhada extends Setlist {
  itens: ItemSetlist[];
}

export async function obterSetlist(id: string): Promise<SetlistDetalhada | null> {
  const supabase = await criarClienteServidor();
  const { data: setlist, error } = await supabase.from('setlists').select('*').eq('id', id).single();
  if (error || !setlist) return null;

  const { data: itens } = await supabase
    .from('setlist_musicas')
    .select(
      `*,
       musica:repertorio!setlist_musicas_musica_id_fkey (id, musica, artista_original, duracao, tom),
       cifra:cifras!setlist_musicas_cifra_id_fkey (*)`
    )
    .eq('setlist_id', id)
    .order('ordem', { ascending: true });

  // Para os itens sem cifra escolhida na setlist, escolhe a melhor versao para
  // quem esta a ver: primeiro a versao com a etiqueta do seu instrumento (por
  // exemplo "BAIXO"), senao a versao por defeito, senao a primeira que houver.
  const lista = (itens as any[]) ?? [];
  const semCifra = lista.filter((i) => !i.cifra && i.musica?.id).map((i) => i.musica.id);
  let escolhida: Record<string, Cifra> = {};
  if (semCifra.length > 0) {
    const [pref, escolhasManuais] = await Promise.all([
      obterPreferenciasCifra(),
      obterEscolhasCifra(semCifra),
    ]);
    const tag = (pref.tag ?? '').trim().toLowerCase();
    const { data: todas } = await supabase.from('cifras').select('*').in('musica_id', semCifra);

    const porMusica: Record<string, Cifra[]> = {};
    for (const c of (todas as Cifra[]) ?? []) (porMusica[c.musica_id] ??= []).push(c);

    for (const [mid, cifras] of Object.entries(porMusica)) {
      const escolha = escolherCifraPreferida(cifras, tag, escolhasManuais[mid]);
      if (escolha) escolhida[mid] = escolha;
    }
  }

  const itensFinais: ItemSetlist[] = lista.map((i) => ({
    ...i,
    cifra: i.cifra ?? (i.musica?.id ? escolhida[i.musica.id] ?? null : null),
  }));

  return { ...(setlist as Setlist), itens: itensFinais };
}

// -----------------------------------------------------------------------------
// Recibos e resumo fiscal.
// -----------------------------------------------------------------------------

export interface ReciboDetalhado extends Recibo {
  evento: { evento: string; data: string | null } | null;
  membro: { nome: string } | null;
}

export async function listarRecibos(ano: number): Promise<ReciboDetalhado[]> {
  const supabase = await criarClienteServidor();
  const inicio = `${ano}-01-01`;
  const fim = `${ano + 1}-01-01`;
  const { data } = await supabase
    .from('recibos')
    .select(
      `*,
       evento:eventos!recibos_evento_id_fkey (evento, data),
       membro:equipa!recibos_membro_id_fkey (nome)`
    )
    .gte('data', inicio)
    .lt('data', fim)
    .order('data', { ascending: false });
  return (data as unknown as ReciboDetalhado[]) ?? [];
}

// Concertos por passar recibo: eventos realizados de um ano que ainda nao tem
// nenhum recibo marcado como passado. Assim os concertos anteriores (mesmo os
// importados) aparecem sempre como pendentes ate alguem passar o recibo.
export interface ConcertoPorPassar {
  id: string;
  evento: string;
  data: string | null;
  valor_total: number;
}

export async function listarConcertosPorPassar(ano: number): Promise<ConcertoPorPassar[]> {
  const supabase = await criarClienteServidor();
  const inicio = `${ano}-01-01`;
  const fim = `${ano + 1}-01-01`;

  const { data: evs } = await supabase
    .from('eventos')
    .select('id, evento, data, valor_total')
    .eq('estado', 'realizado')
    .gte('data', inicio)
    .lt('data', fim)
    .order('data', { ascending: false });
  const eventos = (evs as ConcertoPorPassar[]) ?? [];
  if (eventos.length === 0) return [];

  const { data: passados } = await supabase
    .from('recibos')
    .select('evento_id')
    .eq('passado', true)
    .in('evento_id', eventos.map((e) => e.id));
  const comRecibo = new Set((passados ?? []).map((r: any) => r.evento_id));

  return eventos.filter((e) => !comRecibo.has(e.id));
}

export interface ResumoMembro {
  membroId: string | null;
  nome: string;
  total: number;
  passado: number;
  porPassar: number;
  numeroPorPassar: number;
}

// Junta os recibos de um ano por membro, para o resumo fiscal.
export function resumirPorMembro(recibos: ReciboDetalhado[]): ResumoMembro[] {
  const mapa = new Map<string, ResumoMembro>();
  for (const r of recibos) {
    const chave = r.membro_id ?? 'sem';
    if (!mapa.has(chave)) {
      mapa.set(chave, {
        membroId: r.membro_id,
        nome: r.membro?.nome ?? 'Sem papel',
        total: 0,
        passado: 0,
        porPassar: 0,
        numeroPorPassar: 0,
      });
    }
    const linha = mapa.get(chave)!;
    const valor = Number(r.valor ?? 0);
    linha.total += valor;
    if (r.passado) {
      linha.passado += valor;
    } else {
      linha.porPassar += valor;
      linha.numeroPorPassar += 1;
    }
  }
  return Array.from(mapa.values()).sort((a, b) => b.total - a.total);
}

export async function obterRecibo(id: string): Promise<Recibo | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from('recibos').select('*').eq('id', id).single();
  if (error || !data) return null;
  return data as Recibo;
}

// Opcoes para o formulario de recibo: eventos e membros.
export async function carregarOpcoesRecibo() {
  const supabase = await criarClienteServidor();
  const [eventos, equipa] = await Promise.all([
    supabase.from('eventos').select('id, evento, data, valor_total').order('data', { ascending: false }),
    supabase.from('equipa').select('id, nome').eq('papel', 'membro').eq('ativo', true).order('nome'),
  ]);
  return { eventos: eventos.data ?? [], membros: equipa.data ?? [] };
}

// -----------------------------------------------------------------------------
// Dados do painel: proximos concertos, pipeline, recibos e indicadores.
// -----------------------------------------------------------------------------

export interface DadosPainel {
  proximos: Evento[];
  pipeline: Record<string, number>;
  recibosPorPassar: number;
  indicadores: {
    concertosDoMes: number;
    faturacaoPrevista: number;
    propostasEmAberto: number;
  };
  // O ano em palco: concertos realizados ou confirmados, por mes.
  ano: { ano: number; porMes: number[]; concertos: number; valor: number };
}

export async function carregarPainel(): Promise<DadosPainel> {
  const supabase = await criarClienteServidor();
  await promoverConcertosRealizados();
  const agora = new Date();
  const inicioMes = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), 1)).toISOString();
  const inicioMesSeguinte = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() + 1, 1)).toISOString();

  const ano = agora.getUTCFullYear();
  const [todos, proximos, realizados, passados, doMes, doAno] = await Promise.all([
    // Todos os eventos, so o estado, para contar o pipeline.
    supabase.from('eventos').select('estado'),
    // Proximos concertos, de hoje (inclusive, mesmo ja comecado) em diante. So os
    // que ainda contam: um recusado ou cancelado nunca e o proximo concerto.
    supabase
      .from('eventos')
      .select('*')
      .gte('data', inicioDeHoje())
      .in('estado', ['orcamentado', 'pre_reserva', 'confirmado'])
      .order('data', { ascending: true })
      .limit(6),
    // Concertos realizados (para cruzar com os recibos passados).
    supabase.from('eventos').select('id').eq('estado', 'realizado'),
    // Recibos ja passados (so o evento).
    supabase.from('recibos').select('evento_id').eq('passado', true),
    // Eventos confirmados ou realizados no mes corrente, para indicadores.
    supabase
      .from('eventos')
      .select('valor_total, estado')
      .gte('data', inicioMes)
      .lt('data', inicioMesSeguinte)
      .in('estado', ['confirmado', 'realizado']),
    supabase
      .from('eventos')
      .select('data, valor_total')
      .in('estado', ['confirmado', 'realizado'])
      .gte('data', `${ano}-01-01`)
      .lt('data', `${ano + 1}-01-01`),
  ]);

  const porMes = Array<number>(12).fill(0);
  let valorAno = 0;
  for (const e of (doAno.data ?? []) as { data: string; valor_total: number | null }[]) {
    porMes[new Date(e.data).getUTCMonth()] += 1;
    valorAno += Number(e.valor_total ?? 0);
  }

  const pipeline: Record<string, number> = {
    orcamentado: 0, pre_reserva: 0, confirmado: 0, realizado: 0, recusado: 0, cancelado: 0,
  };
  for (const e of todos.data ?? []) {
    if (e.estado in pipeline) pipeline[e.estado] += 1;
  }

  const eventosMes = doMes.data ?? [];
  const faturacaoPrevista = eventosMes.reduce((soma: number, e: any) => soma + Number(e.valor_total ?? 0), 0);

  // Por passar: concertos realizados sem nenhum recibo passado.
  const comRecibo = new Set((passados.data ?? []).map((r: any) => r.evento_id));
  const recibosPorPassar = (realizados.data ?? []).filter((e: any) => !comRecibo.has(e.id)).length;

  return {
    proximos: (proximos.data as Evento[]) ?? [],
    pipeline,
    recibosPorPassar,
    indicadores: {
      concertosDoMes: eventosMes.length,
      faturacaoPrevista,
      propostasEmAberto: pipeline.orcamentado,
    },
    ano: { ano, porMes, concertos: porMes.reduce((a, b) => a + b, 0), valor: valorAno },
  };
}
