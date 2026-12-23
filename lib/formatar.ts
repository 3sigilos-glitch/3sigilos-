// Utilitarios de formatacao em portugues europeu.

import { hojeEmPortugal } from '@/lib/calendario';

const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

const DIAS_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

// REGRA DAS DATAS: a app guarda a hora do relogio tal como foi escrita, marcada
// como UTC (21:30 fica 21:30Z, de verao e de inverno). Por isso, aqui le-se e
// escreve-se SEMPRE com as funcoes UTC. Usar as horas locais do aparelho somava
// uma hora a cada gravacao durante a hora de verao.

// Valor em euros, ex: 1200 -> "1200 €", 12500,5 -> "12 500,50 €".
export function euros(valor: number | null | undefined): string {
  const n = Number(valor ?? 0);
  const [inteiro, casas] = (Number.isInteger(n) ? String(n) : n.toFixed(2)).split('.');
  // Espacos nao separaveis (U+00A0), que tambem existem nas fontes do PDF.
  const milhares = inteiro.length > 4 ? inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') : inteiro;
  return `${milhares}${casas ? `,${casas}` : ''}\u00a0€`;
}

// Data por extenso curta, ex: "sab, 12 julho 2026".
export function dataExtenso(iso: string | null | undefined): string {
  if (!iso) return 'Sem data';
  const d = new Date(iso);
  return `${DIAS_SEMANA[d.getUTCDay()].slice(0, 3)}, ${d.getUTCDate()} ${MESES[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

// Hora, ex: "21:30". Devolve vazio se a hora for meia-noite (sem hora definida).
export function hora(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  if (h === 0 && m === 0) return '';
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Nome do mes e ano, ex: "Julho 2026".
export function mesAno(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  const nome = MESES[d.getUTCMonth()];
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)} ${d.getUTCFullYear()}`;
}

// Contagem de dias a partir de hoje. Negativo no passado.
export function diasAte(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const alvo = Date.parse(`${new Date(iso).toISOString().slice(0, 10)}T00:00:00Z`);
  return Math.round((alvo - Date.parse(`${hojeEmPortugal()}T00:00:00Z`)) / 86400000);
}

// Texto amigavel da contagem de dias, ex: "daqui a 5 dias", "hoje", "ha 3 dias".
export function textoDias(iso: string | null | undefined): string {
  const d = diasAte(iso);
  if (d === null) return '';
  if (d === 0) return 'hoje';
  if (d === 1) return 'amanhã';
  if (d === -1) return 'ontem';
  if (d > 1) return `daqui a ${d} dias`;
  return `há ${Math.abs(d)} dias`;
}

// Converte um valor datetime-local (sem fuso) para ISO, ou null.
export function deLocalParaIso(valor: string | null | undefined): string | null {
  if (!valor) return null;
  const d = new Date(/T\d{2}:\d{2}$/.test(valor) ? `${valor}:00Z` : valor);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// Converte um ISO para o formato aceite por um input datetime-local.
export function deIsoParaLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 16);
}

// Partes de uma data para os blocos de data (dia grande, mes e dia da semana).
export function partesData(iso: string | null | undefined): { dia: string; mes: string; semana: string } | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return { dia: String(d.getUTCDate()), mes: MESES[d.getUTCMonth()].slice(0, 3), semana: DIAS_SEMANA[d.getUTCDay()].slice(0, 3) };
}
