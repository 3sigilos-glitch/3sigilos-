import { ESTADO_EVENTO, type EstadoEvento } from '@/lib/tipos';

// Etiqueta de estado do evento, cada um com a sua cor propria e clara.
// Um pequeno ponto aceso reforca a leitura rapida.
export default function EtiquetaEstado({ estado }: { estado: EstadoEvento }) {
  // Um estado que o codigo ainda nao conheca aparece tal e qual, sem rebentar.
  const { rotulo, corVar } = ESTADO_EVENTO[estado] ?? { rotulo: String(estado), corVar: 'var(--texto-suave)' };
  return (
    <span className="estado" style={{ color: corVar }}>
      <span aria-hidden style={{ width: 7, height: 7, borderRadius: 999, background: 'currentColor' }} />
      {rotulo}
    </span>
  );
}
