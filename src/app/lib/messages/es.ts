// Idioma fuente. Cada idioma nuevo copia este archivo y traduce los textos.
// Los plurales usan Intl.PluralRules a través de `p(n, formas)`.
import type { Plural } from '../plural';

export default (p: Plural) => ({
  langName: 'Español',
  appName: 'Ronda',
  skipToBoard: 'Saltar al tablero',

  // Portada
  homeTitle: 'Piensa en grupo sin crear cuentas.',
  homeLead: 'Crea un tablero, comparte el enlace y escribid desde el móvil. Gratis, privado y sin registro.',
  boardNameLabel: 'Nombre del tablero',
  defaultBoardName: (template: string, date: string) =>
    ({ proscons: `Decisión del ${date}`, blank: `Lluvia de ideas del ${date}` } as Record<string, string>)[template] ??
    `Retro del ${date}`,
  templateHelp: {
    retro: 'Qué fue bien, qué mejorar, ideas y acciones.',
    starfish: 'Empezar, dejar, seguir, más y menos de algo.',
    ssc: 'Qué empezar, qué dejar y qué seguir haciendo.',
    proscons: 'Ventajas, inconvenientes y dudas de una decisión.',
    fourL: 'Repasa lo vivido con cuatro preguntas.',
    blank: 'Una columna para recoger ideas o respuestas.'
  } as Record<string, string>,
  boardMeta: (when: string, notes: number) => `${when} · ${p(notes, { one: '1 nota', other: `${notes} notas` })}`,
  matches: (n: number) => p(n, { one: '1 nota coincide.', other: `${n} notas coinciden.` }),
  present: 'Modo presentación',
  exitPresent: 'Salir del modo presentación',
  presentHint: 'Pantalla completa con letra grande y el QR para entrar.',
  scanToJoin: 'Escanea para participar',
  shareSystem: 'Enviar por…',
  saveFacTitle: 'Guarda tu enlace de facilitador',
  saveFacHint: 'Solo este navegador recuerda que facilitas tú. Si borras sus datos o cambias de dispositivo, necesitarás este enlace para recuperar el control.',
  downloadLink: 'Descargar enlace',
  facFileText: (title: string, url: string) => `Ronda: ${title}\n\nEnlace de facilitador (no lo compartas):\n${url}\n`,

  templateLegend: 'Plantilla',
  templates: {
    retro: 'Retro clásica',
    starfish: 'Estrella de mar',
    ssc: 'Empezar, parar, seguir',
    proscons: 'Pros y contras',
    fourL: '4L: gustó, aprendí, faltó, deseé',
    blank: 'En blanco'
  } as Record<string, string>,
  columnsLegend: 'Columnas',
  columnsHint: 'Cámbiales el nombre, añade o quita las que quieras. Podrás editarlas después.',
  removeColumn: (title: string) => `Quitar la columna ${title || 'sin nombre'}`,
  columnPlaceholder: 'Nombre de la columna',
  actionsColumnHint: 'Columna de acciones (con responsable)',
  newBoard: 'Crear otro tablero',
  createBoard: 'Crear tablero',
  creating: 'Creando tablero…',
  createError: 'No se pudo crear el tablero. Revisa la conexión y prueba otra vez.',
  createErrorBot: 'No se pudo crear el tablero porque falló la verificación anti-bots. Prueba otra vez en unos segundos.',
  myBoards: 'Mis tableros',
  myBoardsHint: 'Se guardan solo en este navegador.',
  myBoardsEmpty: 'Aún no has abierto ningún tablero en este navegador.',
  forgetBoard: (title: string) => `Quitar ${title} de Mis tableros`,
  facilitatorBadge: 'Facilitas tú',
  navHow: 'Cómo funciona',
  navPrivacy: 'Privacidad',
  navFaq: 'Preguntas',
  heroKicker: 'Gratis · Sin registro · Sin anuncios',
  promise1: 'Sin cuentas ni anuncios',
  promise2: 'Notas ocultas y votos limitados',
  promise3: 'Pensado para el móvil',
  legalConsent: (terms: string, privacy: string) => [`Al crear un tablero aceptas los `, terms, ` y la `, privacy, `.`],
  termsLink: 'Términos de uso',
  privacyLink: 'Política de privacidad',
  howTitle: 'Cómo funciona',
  howLead: 'De la idea a las acciones en una sola reunión, sin que nadie tenga que registrarse.',
  how: [
    { t: 'Crea el tablero', d: 'Elige una plantilla o empieza en blanco. Cambia las columnas a tu gusto en segundos.' },
    { t: 'Comparte el enlace', d: 'Envíalo por chat o muestra el código QR en pantalla. Cada persona escribe desde su móvil o su ordenador.' },
    { t: 'Revela, vota y decide', d: 'Las notas se mantienen ocultas hasta que las revelas todas a la vez. Luego se vota y se convierten en acciones con responsable.' }
  ],
  usesTitle: 'Para qué sirve',
  uses: [
    { t: 'Retrospectivas', d: 'Qué fue bien, qué mejorar y qué haremos distinto, con votos para priorizar.' },
    { t: 'Lluvias de ideas', d: 'Todas las voces cuentan igual: nadie ve las ideas de los demás hasta revelar.' },
    { t: 'Clases y talleres', d: 'El alumnado participa desde el móvil con un QR, sin instalar nada ni dar su correo.' },
    { t: 'Decisiones en equipo', d: 'Pros, contras y dudas en un mismo sitio, y una lista de acciones al terminar.' }
  ],
  privacyTitle: 'Privacidad sin letra pequeña',
  privacyLead: 'Ronda guarda lo mínimo para funcionar. Esto es lo que hace, sin promesas que no podamos cumplir.',
  privacyPoints: [
    { t: 'Sin cuentas', d: 'No pedimos correo, teléfono ni contraseña. Tu nombre en el tablero puede ser un apodo.' },
    { t: 'El enlace es la llave', d: 'Solo entra quien tiene el enlace. Si se filtra, quien facilita puede cambiarlo y el anterior deja de funcionar.' },
    { t: 'Sin cookies ni rastreadores', d: 'No hay analítica, publicidad ni rastreadores de terceros. Tus notas no se venden ni se usan para entrenar IA.' },
    { t: 'Se borra solo', d: 'Los tableros sin actividad durante 6 meses se eliminan. Lo borrado pasa 30 días en la papelera.' }
  ],
  privacyMore: 'Lee la política de privacidad',
  faqTitle: 'Preguntas frecuentes',
  faq: [
    { q: '¿Es gratis de verdad?', a: 'Sí. Ronda es gratuita, no muestra anuncios y no tiene planes de pago. Si eso cambiara algún día, lo anunciaríamos aquí con antelación.' },
    { q: '¿Necesito crear una cuenta?', a: 'No. Ni tú ni quienes participan. Quien crea el tablero queda como facilitador en ese navegador; guarda su enlace de facilitador para recuperarlo en otro dispositivo.' },
    { q: '¿Quién puede ver mi tablero?', a: 'Solo quien tenga el enlace. Puedes compartir un enlace de edición o uno de solo lectura. Los tableros no aparecen en buscadores.' },
    { q: '¿Cuánta gente puede participar?', a: 'Está pensado para equipos y clases. Cada tablero admite hasta 500 notas y 8 columnas.' },
    { q: '¿Cuánto duran los tableros?', a: 'Mientras se usen. Se borran tras 6 meses sin actividad, o antes si quien facilita los elimina. Puedes exportarlos a Excel, Markdown, CSV o PDF cuando quieras.' },
    { q: '¿Qué no debo escribir?', a: 'Evita datos sensibles como contraseñas, datos de salud o bancarios, y datos personales de otras personas sin su permiso. Ronda no es un sitio para guardar información confidencial.' },
    { q: '¿Cómo denuncio contenido o pido que se borre algo?', a: 'Escríbenos con el enlace del tablero (sirve el de solo lectura) y te responderemos. La dirección está al pie de esta página.' }
  ],
  footerContact: 'Contacto y denuncias',
  footerLegal: 'Legal',
  footerMade: 'Hecho con cuidado para pensar en grupo.',
  languageLabel: 'Idioma',

  // Unirse
  joinTitle: '¿Cómo te verán los demás?',
  joinNameLabel: 'Tu nombre en este tablero',
  joinEnter: 'Entrar al tablero',
  joinAnonymous: 'Participar en anónimo',
  animals: ['Nutria', 'Zorro', 'Búho', 'Lince', 'Garza', 'Tortuga', 'Ardilla', 'Delfín', 'Colibrí', 'Mapache'],
  colors: ['azul', 'gris', 'verde', 'violeta', 'naranja', 'turquesa', 'añil', 'ocre'],

  // Tablero
  boardLoading: 'Abriendo tablero…',
  online: (n: number) => p(n, { one: '1 conectado', other: `${n} conectados` }),
  votesLeft: (n: number) => p(n, { one: 'Te queda 1 voto', other: `Te quedan ${n} votos` }),
  votesExhausted: (n: number) => `Has usado tus ${n} votos. Quita uno para votar otra nota.`,
  votingOff: 'Votación cerrada',
  revealNotes: 'Revelar notas',
  hideNotes: 'Ocultar notas',
  notesRevealed: 'Notas reveladas. Todos ven ahora todas las notas.',
  notesHiddenToast: 'Notas ocultas. Cada persona solo ve las suyas.',
  share: 'Compartir',
  boardMenu: 'Menú del tablero',
  viewLabel: 'Ver',
  viewGroup: 'Ver columnas',
  all: 'Todas',
  filterLabel: 'Filtrar notas',
  filterPlaceholder: 'p. ej. revisiones',
  clearFilter: 'Borrar filtro',
  showingOnly: (col: string, n: number) =>
    p(n, { one: `Mostrando solo ${col}, 1 nota.`, other: `Mostrando solo ${col}, ${n} notas.` }),
  hiddenCount: (n: number) =>
    p(n, {
      one: '1 nota oculta. Se verá cuando el facilitador la revele.',
      other: `${n} notas ocultas. Se verán cuando el facilitador las revele.`
    }),
  hiddenCountFacilitator: (n: number) =>
    p(n, {
      one: 'Facilitas tú. 1 nota sigue oculta hasta que la reveles.',
      other: `Facilitas tú. ${n} notas siguen ocultas hasta que las reveles.`
    }),
  ofTotal: (shown: number, total: number) => `${shown} de ${total}`,
  columnLabel: (title: string, n: number) => p(n, { one: `${title}, 1 nota`, other: `${title}, ${n} notas` }),
  emptyColumn: 'Nadie ha escrito aquí todavía.',
  noMatches: (col: string, q: string) => `Ninguna nota de ${col} contiene “${q}”.`,
  noMatchesShort: 'Sin coincidencias.',
  writeIdea: 'Escribe una idea',
  showQr: 'Mostrar QR',
  hideQr: 'Ocultar QR',
  addNote: 'Añadir nota',
  addNoteTo: (column: string) => `Añadir nota en ${column}`,
  columnOptions: (title: string) => `Opciones de la columna ${title}`,
  readOnlyNotice: 'Estás viendo el tablero en solo lectura.',
  lockedNotice: 'El facilitador ha bloqueado el tablero. Puedes leerlo y exportarlo.',
  lockedNoticeFacilitator: 'Has bloqueado el tablero. Solo tú puedes cambiarlo.',

  // Nota
  hiddenNote: 'Nota oculta',
  yourHiddenNote: 'Tu nota. Los demás la verán al revelar.',
  vote: (n: number) => p(n, { one: 'Votar. 1 voto', other: `Votar. ${n} votos` }),
  unvote: (n: number) => p(n, { one: 'Quitar voto. 1 voto', other: `Quitar voto. ${n} votos` }),
  noteOptions: 'Opciones de la nota',
  edit: 'Editar',
  moveTo: 'Mover a…',
  moveToColumn: (title: string) => `Mover a ${title}`,
  delete: 'Borrar',
  save: 'Guardar',
  cancel: 'Cancelar',
  close: 'Cerrar',
  anonymous: 'Anónimo',
  owner: 'Responsable',
  ownerLabel: 'Responsable (opcional)',
  ownerPrefix: (name: string) => `Responsable: ${name}`,
  pending: 'Pendiente de enviar',
  noteBy: (author: string) => `de ${author}`,
  noteAria: (text: string, votes: number, author: string | null, column: string) =>
    `${text}. ${p(votes, { one: '1 voto', other: `${votes} votos` })}.${author ? ` De ${author}.` : ''} Columna ${column}.`,
  dragHint: 'Mantén pulsada una nota para arrastrarla, o usa Mover a.',
  moved: (title: string) => `Nota movida a ${title}.`,
  noteDeleted: 'Nota borrada.',
  undo: 'Deshacer',
  restored: 'Nota recuperada.',

  createAction: 'Crear acción',
  actionCreated: (col: string) => `Acción creada en ${col}.`,
  sortByVotes: 'Ordenar por votos',
  participation: 'Tu participación',
  nameSaved: 'Nombre guardado.',
  editName: 'Cambiar nombre',

  // Compositor
  yourIdea: 'Tu idea',
  ideaPlaceholder: (col: string) => `Escribe una idea para ${col}`,
  add: 'Añadir',
  composerColumn: 'Columna',
  composerDisabledLocked: 'El tablero está bloqueado.',
  composerDisabledRead: 'Solo lectura: no puedes añadir notas.',
  newNotes: (n: number, col: string) => p(n, { one: `1 nota nueva en ${col}`, other: `${n} notas nuevas en ${col}` }),

  // Temporizador
  timerLabel: 'Tiempo para escribir',
  timerAria: (m: number, s: number) => `Quedan ${m} minutos ${s} segundos`,
  timerLastMinute: 'Queda un minuto.',
  timerEnded: 'Se acabó el tiempo.',
  timer: 'Temporizador',
  timerStart: (m: number) => `${m} min`,
  timerCustom: 'Minutos',
  timerStartCustom: 'Iniciar',
  timerStop: 'Parar temporizador',

  // Compartir
  shareTitle: 'Invita a tu equipo',
  editLink: 'Enlace de edición',
  readLink: 'Enlace de solo lectura',
  facilitatorLink: 'Enlace de facilitador',
  facilitatorLinkHint: 'Da control total del tablero. Compártelo solo con quien vaya a facilitar.',
  readOnlySwitch: 'Solo lectura',
  copyLink: 'Copiar enlace',
  copied: 'Enlace copiado.',
  copyFailed: 'No se pudo copiar. Selecciona el enlace y cópialo a mano.',
  qrAlt: 'Código QR con el enlace del tablero',
  changeLink: 'Cambiar enlace',
  changeLinkHint: 'Quien tenga el enlace anterior perderá el acceso al momento.',
  linkChanged: 'Enlace cambiado. Comparte el nuevo.',
  noReadKey: 'Solo el facilitador tiene el enlace de solo lectura.',

  // Facilitador
  facilitatorMenu: 'Facilitar',
  facilitation: 'Facilitación',
  votesPerPerson: 'Votos por persona',
  votesPerPersonHint: '0 cierra la votación.',
  resetVotes: 'Borrar todos los votos',
  votesReset: 'Votos borrados.',
  lockBoard: 'Bloquear tablero',
  unlockBoard: 'Desbloquear tablero',
  boardLocked: 'Tablero bloqueado.',
  boardUnlocked: 'Tablero desbloqueado.',
  boardTitleLabel: 'Nombre del tablero',
  columns: 'Columnas',
  columnName: (i: number) => `Nombre de la columna ${i}`,
  columnColor: (title: string) => `Color de ${title}`,
  moveColumnLeft: (title: string) => `Mover ${title} a la izquierda`,
  moveColumnRight: (title: string) => `Mover ${title} a la derecha`,
  deleteColumn: (title: string) => `Borrar la columna ${title}`,
  columnDeleted: (title: string) => `Columna ${title} borrada. Sus notas están en la papelera.`,
  addColumn: 'Añadir columna',
  newColumn: 'Nueva columna',
  paper: {
    yellow: 'Amarillo',
    pink: 'Rosa',
    sky: 'Celeste',
    mint: 'Menta',
    peach: 'Melocotón',
    lavender: 'Lavanda'
  } as Record<string, string>,
  trash: 'Papelera',
  trashHint: 'Las notas borradas se guardan 30 días.',
  trashEmpty: 'La papelera está vacía.',
  restore: 'Recuperar',
  dangerZone: 'Borrar tablero',
  deleteBoardHint: (n: number) =>
    p(n, {
      one: 'Borrarás el tablero y su nota. Podrás recuperarlo con tu enlace de facilitador durante 30 días. Escribe el nombre del tablero para confirmar.',
      other: `Borrarás el tablero y sus ${n} notas. Podrás recuperarlo con tu enlace de facilitador durante 30 días. Escribe el nombre del tablero para confirmar.`
    }),
  deleteBoardConfirmLabel: 'Nombre del tablero',
  deleteBoard: 'Borrar tablero',
  boardDeletedFacilitator: 'Este tablero está en la papelera. Se borrará para siempre 30 días después de borrarlo.',
  restoreBoard: 'Recuperar tablero',
  shortcutsToggle: 'Atajos de teclado (N nueva nota, 0 a 6 columnas)',

  // Exportar
  export: 'Exportar',
  exportMarkdown: 'Markdown',
  exportExcel: 'Excel',
  exportCsv: 'CSV',
  exportPrint: 'PDF (imprimir)',
  exportOnlyColumn: 'Solo esta columna',
  exportVotes: (n: number) => p(n, { one: '1 voto', other: `${n} votos` }),
  csvHeader: ['Columna', 'Nota', 'Votos', 'Autor', 'Responsable'],

  // Conexión y errores
  reconnecting: 'Reconectando…',
  offline: (n: number) =>
    p(n, {
      one: 'Sin conexión. Tu cambio se enviará al volver la red.',
      other: `Sin conexión. Tus ${n} cambios se enviarán al volver la red.`
    }),
  errorBadKey: 'Este enlace no abre ningún tablero. Pide a quien lo creó un enlace nuevo.',
  errorNotFound: 'Este tablero no existe o se borró.',
  errorLinkChanged: 'El facilitador ha cambiado el enlace. Pídele el nuevo para seguir.',
  errorBoardDeleted: 'El facilitador ha borrado este tablero.',
  errorRateLimited: 'Vas muy rápido. Espera un momento y vuelve a intentarlo.',
  errorLocked: 'El tablero está bloqueado. No se guardó el cambio.',
  errorForbidden: 'No tienes permiso para hacer eso en este tablero.',
  errorTooManyNotes: 'El tablero ha llegado al máximo de 500 notas.',
  errorInvalid: 'No se pudo guardar el cambio. Prueba otra vez.',
  errorMissingKey: 'A este enlace le falta la clave. Pide a quien creó el tablero el enlace completo.',
  goHome: 'Ir a la portada',
  retry: 'Reintentar',

  // Pie
  footerPrivacy: 'Sin cookies de rastreo. Tus notas no se venden ni se usan para anuncios.'
});
