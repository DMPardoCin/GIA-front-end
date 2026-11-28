// Etiqueta de color para estados (Disponible, Vendida, Pendiente…).
// El color se elige automáticamente según el texto del estado.

// Color de cada estado conocido.
const TONES = {
  'Disponible': 'ok',
  'En producción': 'info',
  'Vendida': 'neutral',
  'Defectuosa': 'danger',
  'Activo': 'warn',
  'Devuelto': 'neutral',
  'Pendiente': 'warn',
  'Comprada': 'ok',
};

export default function Badge({ children, tone }) {
  const t = tone || TONES[children] || 'neutral';
  return <span className={`badge badge--${t}`}>{children}</span>;
}
