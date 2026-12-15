// Datos del responsable que aparecen en Términos, Privacidad y el pie de la portada.
// ANTES DE PUBLICAR: rellena el nombre, el país y un correo que leas de verdad.
// Mientras `ready` sea false, las páginas legales muestran un aviso de borrador.
export const LEGAL = {
  ready: false,
  /** Persona o empresa responsable del servicio y del tratamiento de datos (p. ej., "Ronda Digital S.A.S."). */
  operator: '[Razón social]',
  /** NIT de la empresa (o documento de la persona). */
  operatorId: '[NIT]',
  /** Domicilio y dirección de notificaciones (la Ley 1581 los exige). Puede ser la sede de la empresa u oficina virtual. */
  address: '[Dirección, ciudad, país]',
  /** Teléfono de contacto (exigido por el Decreto 1377 de 2013, art. 13). Puede ser una línea de la empresa. */
  phone: '[Teléfono]',
  /** País cuya ley rige los términos y ante cuyos jueces se resuelven los conflictos. */
  country: { es: 'Colombia', en: 'Colombia', pt: 'Colômbia' },
  /** Correo para privacidad, denuncias de contenido y contacto general. */
  email: 'contacto@ejemplo.com',
  /** Fecha de la versión vigente (AAAA-MM-DD). */
  updated: '2026-12-14'
} as const;
