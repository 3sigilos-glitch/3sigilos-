import BotaoVoltar from '@/components/BotaoVoltar';
import FormularioEvento from '@/components/eventos/FormularioEvento';
import { carregarOpcoesEvento } from '@/lib/consultas';
import { criarEvento } from '../acoes';

export default async function PaginaNovoEvento({ searchParams }: { searchParams: Promise<{ data?: string }> }) {
  const { data } = await searchParams;
  // Vindo da vista de mes: o dia ja vem escolhido.
  const dataInicial = /^\d{4}-\d{2}-\d{2}$/.test(data ?? '') ? `${data}T21:30` : undefined;
  const opcoes = await carregarOpcoesEvento();

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <BotaoVoltar href="/eventos" />
      </div>
      <h1 style={{ fontSize: 30 }}>Novo evento</h1>
      <FormularioEvento acao={criarEvento} dataInicial={dataInicial} {...opcoes} />
    </section>
  );
}
