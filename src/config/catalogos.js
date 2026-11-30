// Valores fijos (enums) del backend y su texto en pantalla.
// El backend guarda los códigos en MAYÚSCULAS; las páginas muestran las etiquetas.

export const CARGOS = {
  TORNERO: 'Tornero',
  CORTADORLAMINAS: 'Cortador de láminas',
};

export const ESTADOS_CAJA = {
  EN_FABRICACION: 'En producción',
  DISPONIBLE: 'Disponible',
  VENDIDA: 'Vendida',
  DEFECTUOSA: 'Defectuosa',
};

export const TIPOS_ARTICULO = {
  MATERIAL: 'Material',
  HERRAMIENTA: 'Herramienta',
};

export const TIPOS_MATERIAL = {
  ACERO: 'Acero',
  CERRADURA: 'Cerradura',
  PINTURA: 'Pintura',
  OTRO: 'Otro',
};

export const TIPOS_HERRAMIENTA = {
  MANUAL: 'Manual',
  ELECTRICA: 'Eléctrica',
  MEDICION: 'Medición',
  OTRA: 'Otra',
};

// Convierte un catálogo en opciones para <Select>.
export const toOptions = (catalogo) => Object.entries(catalogo).map(([value, label]) => ({ value, label }));

// Código -> etiqueta. Si el valor no está en el catálogo, se devuelve tal cual.
export const labelOf = (catalogo, code) => (code == null ? null : catalogo[code] ?? code);

// Etiqueta -> código. Acepta también el código directamente.
export const codeOf = (catalogo, value) => {
  if (value == null || value === '') return undefined;
  if (value in catalogo) return value;
  return Object.keys(catalogo).find((k) => catalogo[k] === value) ?? value;
};
