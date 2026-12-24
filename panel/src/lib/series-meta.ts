/** Categorías de Meta en el gráfico y la tabla: orden fijo del color (validado para daltonismo, claro y oscuro) */
export const SERIES_META = [
  { key: 'SERVICE', label: 'Servicio (respuestas)', color: 'var(--chart-1)' },
  { key: 'MARKETING', label: 'Marketing', color: 'var(--chart-3)' },
  { key: 'UTILITY', label: 'Utilidad', color: 'var(--chart-2)' },
  { key: 'AUTHENTICATION', label: 'Autenticación', color: 'var(--chart-4)' },
] as const;
