// Datos del responsable que aparecen en Términos, Privacidad y el pie de la portada.
// ANTES DE PUBLICAR: rellena el nombre, el país y un correo que leas de verdad.
// Mientras `ready` sea false, las páginas legales muestran un aviso de borrador.
export const LEGAL = {
  ready: false,
  /** Persona o empresa responsable del servicio y del tratamiento de datos. */
  operator: '[Nombre completo o razón social]',
  /** Documento de identidad o NIT, si se quiere mostrar. Opcional. */
  operatorId: '',
  /** País cuya ley rige los términos y ante cuyos jueces se resuelven los conflictos. */
  country: { es: 'Colombia', en: 'Colombia', pt: 'Colômbia' },
  /** Correo para privacidad, denuncias de contenido y contacto general. */
  email: 'contacto@ejemplo.com',
  /** Fecha de la versión vigente (AAAA-MM-DD). */
  updated: '2026-12-14'
} as const;
