import Link from 'next/link';
import { obterResumoCalendario, sincronizarComCalendario } from '@/lib/calendarioDados';

// Resumo do calendario Google no Painel: aplica logo o que o calendario diz
// (estados) e mostra, numa linha cada, o que precisa de atencao. Toca para ir a
// Agenda. Sem calendario ligado, ou sem nada a dizer, nao aparece.
export default async function AvisoCalendarioPainel() {
  let linhas: { texto: string; cor: string }[] = [];
  try {
    const sinc = await sincronizarComCalendario();
    const resumo = await obterResumoCalendario();
    if (resumo.estado !== 'ligado') return null;

    const porImportar =
      resumo.cruzamento.novos.filter((c) => c.provavel).length + resumo.cruzamento.mesmoDia.length;
    const avisos = sinc.mudouDia.length + sinc.mudouHora.length + sinc.trocados.length + sinc.desapareceu.length;
    const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

    if (sinc.alterados.length > 0)
      linhas.push({ texto: `${plural(sinc.alterados.length, 'estado atualizado', 'estados atualizados')} pelo calendário`, cor: 'var(--estado-pre-reserva)' });
    if (resumo.conflitos.length > 0)
      linhas.push({ texto: `${plural(resumo.conflitos.length, 'concerto', 'concertos')} com alguém indisponível`, cor: 'var(--estado-recusado)' });
    if (avisos > 0)
      linhas.push({ texto: `${plural(avisos, 'evento', 'eventos')} a verificar com o calendário`, cor: 'var(--estado-orcamentado)' });
    if (porImportar > 0)
      linhas.push({ texto: `${plural(porImportar, 'concerto novo', 'concertos novos')} por importar`, cor: 'var(--acento-forte)' });
  } catch {
    return null;
  }
  if (linhas.length === 0) return null;

  return (
    <>
      {linhas.map((l) => (
        <Link key={l.texto} href="/eventos" className="linha">
          <span style={{ display: 'flex', alignItems: 'baseline', gap: 10, fontSize: 15 }}>
            <strong className="titulo numero" style={{ fontSize: 22, minWidth: 22, color: l.cor }}>{l.texto.split(' ')[0]}</strong>
            {l.texto.split(' ').slice(1).join(' ')}
          </span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--texto-fraco)" strokeWidth="2" aria-hidden><path d="M9 18l6-6-6-6" /></svg>
        </Link>
      ))}
    </>
  );
}
