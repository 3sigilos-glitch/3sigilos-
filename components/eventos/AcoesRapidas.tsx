import BotaoPartilhar from '@/components/eventos/BotaoPartilhar';
import { linkMapa, linkTelefone, linkWhatsApp } from '@/lib/concerto';
import { dataExtenso, hora } from '@/lib/formatar';
import type { EventoDetalhado } from '@/lib/consultas';

const icone = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

// O que se quer fazer com um concerto na mao: ligar a quem contratou, mandar
// mensagem, abrir o mapa e partilhar com a banda. So mostra o que da para usar.
export default function AcoesRapidas({ evento }: { evento: EventoDetalhado }) {
  const telefone = evento.contratante?.telefone;
  const tel = linkTelefone(telefone);
  const wa = linkWhatsApp(telefone);
  const mapa = linkMapa(evento);
  const h = hora(evento.data);
  // Sem valores: este texto vai muitas vezes parar a grupos com mais gente.
  const texto = [
    evento.evento,
    `${dataExtenso(evento.data)}${h ? `, ${h}` : ''}`,
    [evento.local, evento.concelho].filter(Boolean).join(', '),
    evento.tecnico?.nome && `Som: ${evento.tecnico.nome}`,
    evento.setlist && `Setlist: ${evento.setlist.nome}`,
    mapa,
  ].filter(Boolean).join('\n');

  return (
    <div className="acoes-rapidas">
      {tel && (
        <a href={tel} className="acao-rapida">
          <svg {...icone}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>
          Ligar
        </a>
      )}
      {wa && (
        <a href={wa} target="_blank" rel="noopener noreferrer" className="acao-rapida">
          <svg {...icone}><path d="M4 20l1.3-4A8 8 0 1 1 8.4 19z" /></svg>
          WhatsApp
        </a>
      )}
      {mapa && (
        <a href={mapa} target="_blank" rel="noopener noreferrer" className="acao-rapida">
          <svg {...icone}><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
          Mapa
        </a>
      )}
      <BotaoPartilhar titulo={evento.evento} texto={texto} />
    </div>
  );
}
