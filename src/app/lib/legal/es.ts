// Textos legales en español (versión de referencia). Marcadores: {operator}, {country}, {email}.
// Escritos para el funcionamiento real de Ronda: si cambia lo que hace el servicio, cambia esto también.
import type { LegalSet } from './types';

const es: LegalSet = {
  draft: 'Borrador: faltan los datos del responsable. No publicar todavía.',
  updated: 'Última actualización',
  back: 'Volver a la portada',
  other: { terms: 'Términos de uso', privacy: 'Política de privacidad' },
  terms: {
    title: 'Términos de uso',
    intro:
      'Estos términos explican las reglas para usar Ronda, un servicio gratuito de tableros colaborativos. Al crear un tablero o escribir en uno, los aceptas. Si no estás de acuerdo, no uses el servicio.',
    sections: [
      {
        h: 'Quién presta el servicio',
        body: ['Ronda lo presta {operator} (en adelante, "nosotros"). Puedes escribirnos a {email}.']
      },
      {
        h: 'Qué es Ronda',
        body: [
          'Ronda permite crear tableros de notas en tiempo real sin crear una cuenta. Cada tablero se abre con un enlace secreto. Quien tiene el enlace puede entrar con el permiso que ese enlace da (editar o solo leer), así que trátalo como una contraseña.',
          'El servicio es gratuito y no muestra anuncios. Podemos cambiar, limitar o dejar de ofrecer funciones, o el servicio entero. Si decidimos cerrarlo, lo avisaremos en esta web con al menos 30 días de antelación siempre que sea posible, para que puedas exportar tus tableros.'
        ]
      },
      {
        h: 'Edad mínima',
        body: [
          'Debes tener al menos 14 años, o la edad mínima que exija la ley de tu país si es mayor, o usar Ronda con permiso y supervisión de tu madre, padre o tutor.',
          'Si usas Ronda con menores (por ejemplo, en una clase), eres responsable de que el uso sea adecuado y de no pedirles datos personales innecesarios, como nombres completos, datos de contacto o información sensible.'
        ]
      },
      {
        h: 'Tu contenido',
        body: [
          'Lo que escribes en Ronda es tuyo. Nos das solo el permiso necesario para guardarlo, copiarlo técnicamente y mostrarlo a las personas que tengan el enlace del tablero, mientras el tablero exista. No usamos tu contenido para publicidad, no lo vendemos y no lo usamos para entrenar modelos de inteligencia artificial.',
          'Eres responsable de lo que publicas y de tener derecho a publicarlo. Te recomendamos no escribir datos sensibles (salud, datos bancarios, contraseñas, documentos de identidad) ni datos personales de otras personas sin su permiso.'
        ]
      },
      {
        h: 'Usos no permitidos',
        body: [
          'No puedes usar Ronda para:',
          [
            'publicar contenido ilegal, incluido material de abuso sexual infantil, amenazas, acoso, incitación al odio o a la violencia;',
            'infringir derechos de autor, marcas, privacidad o cualquier otro derecho de terceros;',
            'difundir programas maliciosos, suplantación de identidad (phishing), estafas o spam;',
            'atacar, sobrecargar, automatizar de forma abusiva o intentar saltarse los límites y la seguridad del servicio;',
            'acceder a tableros cuyo enlace no te han dado.'
          ],
          'Podemos borrar tableros o notas, o bloquear el acceso, cuando recibamos un aviso fundado o detectemos un uso contrario a estos términos o a la ley. No revisamos los tableros de forma general, porque son privados.'
        ]
      },
      {
        h: 'Denunciar contenido',
        body: [
          'Si ves en Ronda contenido ilegal o que infringe tus derechos, escríbenos a {email} con el enlace del tablero (puede ser el de solo lectura) y una explicación. Lo revisaremos lo antes posible y te contaremos qué decidimos.'
        ]
      },
      {
        h: 'Conservación y borrado',
        body: [
          'Quien crea un tablero puede borrarlo cuando quiera. Las notas y tableros borrados pasan 30 días en la papelera y después se eliminan. Los tableros sin actividad durante 6 meses se borran solos. Exporta lo que quieras conservar: no garantizamos poder recuperar un tablero borrado.'
        ]
      },
      {
        h: 'Sin garantías',
        body: [
          'Ronda se ofrece gratis "tal cual" y "según disponibilidad". Hacemos lo posible para que funcione bien y de forma segura, pero no garantizamos que esté siempre disponible, libre de errores o que no se pierda contenido. No uses Ronda como único lugar donde guardar información importante.'
        ]
      },
      {
        h: 'Responsabilidad',
        body: [
          'En la medida en que la ley lo permita, no respondemos de daños indirectos, lucro cesante ni pérdida de datos derivados del uso del servicio, ni del contenido que publiquen otras personas. Nada en estos términos limita los derechos que te reconoce la ley como consumidor ni nuestra responsabilidad cuando la ley no permite limitarla.'
        ]
      },
      {
        h: 'Marca y código',
        body: [
          'El nombre Ronda, su logotipo y el diseño del servicio nos pertenecen. Estos términos no te dan derecho a usarlos fuera del uso normal del servicio. Las plantillas de retrospectiva son técnicas de uso común y no pertenecen a nadie en exclusiva.'
        ]
      },
      {
        h: 'Cambios y ley aplicable',
        body: [
          'Podemos actualizar estos términos. Publicaremos aquí la nueva versión con su fecha y, si el cambio es importante, lo avisaremos en la portada. Seguir usando Ronda después significa que aceptas la nueva versión.',
          'Estos términos se rigen por las leyes de {country}. Si vives en otro país, también te protegen las normas de consumo imperativas de tu país de residencia.'
        ]
      }
    ]
  },
  privacy: {
    title: 'Política de privacidad',
    intro:
      'Ronda está hecha para necesitar muy pocos datos: no hay cuentas, ni cookies, ni analítica, ni anuncios. Aquí explicamos qué datos se tratan, para qué, durante cuánto tiempo y qué derechos tienes. Esta política es también nuestra política de tratamiento de datos personales.',
    sections: [
      {
        h: 'Responsable',
        body: ['El responsable del tratamiento es {operator}, con domicilio en {address} y teléfono {phone}. Para cualquier asunto de privacidad, escribe a {email}.']
      },
      {
        h: 'Qué datos tratamos',
        body: [
          [
            'Contenido de los tableros: título, columnas, notas, votos, acciones y responsables, y el nombre que elijas mostrar (puede ser un apodo; Ronda te propone uno al azar). Solo lo ven las personas con el enlace del tablero.',
            'Datos técnicos de conexión: tu dirección IP y datos del navegador llegan a nuestro proveedor de infraestructura al cargar la web. Nosotros no guardamos tu IP en los tableros. Los registros técnicos del proveedor se conservan unos días, como máximo 7, para resolver errores y frenar abusos.',
            'Datos guardados en tu navegador (almacenamiento local, no cookies): la lista de "Mis tableros" con sus enlaces, tu nombre en cada tablero y el idioma. Se quedan en tu dispositivo y puedes borrarlos desde Ronda o desde los ajustes del navegador.',
            'Verificación anti-bots: si está activada, al crear un tablero se usa Cloudflare Turnstile, que analiza señales técnicas del navegador para distinguir personas de programas automáticos.'
          ],
          'No pedimos correo, teléfono ni contraseña, y no usamos cookies, píxeles, analítica ni herramientas publicitarias.',
          'Contador público de la portada: sumamos cuántos tableros, notas y votos se crean y cuántos participantes distintos entran, sin guardar texto, IP ni nada que identifique un tablero o a una persona. Solo se conservan los totales.'
        ]
      },
      {
        h: 'Para qué y con qué base',
        body: [
          [
            'Prestar el servicio que pides (guardar y sincronizar tu tablero): es necesario para ejecutar el servicio.',
            'Mantener la seguridad, evitar abusos y resolver errores: interés legítimo en que el servicio funcione y no se use de forma ilícita.',
            'Atender tus solicitudes, denuncias y obligaciones legales: obligación legal e interés legítimo.'
          ],
          'No vendemos ni compartimos tus datos con fines publicitarios, no hacemos perfiles y no tomamos decisiones automatizadas sobre ti.'
        ]
      },
      {
        h: 'Quién más trata los datos',
        body: [
          'Usamos Cloudflare, Inc. como encargado del tratamiento para alojar la web y los tableros (Workers y Durable Objects) y, si está activada, para la verificación Turnstile. Cloudflare puede tratar datos fuera de tu país, incluido Estados Unidos, con garantías como el Marco de Privacidad de Datos UE-EE. UU. y las cláusulas contractuales tipo. Puedes leer su política en cloudflare.com/privacypolicy.',
          'Solo entregaremos datos a autoridades cuando una ley o una orden válida nos obligue.'
        ]
      },
      {
        h: 'Cuánto tiempo',
        body: [
          [
            'Tableros: hasta que quien los creó los borre, más 30 días en la papelera; o 6 meses después de su última actividad.',
            'Notas borradas: 30 días en la papelera.',
            'Registros técnicos del proveedor: como máximo 7 días.',
            'Datos en tu navegador: hasta que los borres.',
            'Correos que nos envíes: el tiempo necesario para atenderlos y, como máximo, 2 años.'
          ]
        ]
      },
      {
        h: 'Tus derechos',
        body: [
          'Puedes conocer, acceder, actualizar, rectificar y suprimir tus datos, oponerte a su tratamiento, limitarlo, pedir su portabilidad y revocar la autorización cuando proceda.',
          'Como no hay cuentas, no podemos saber qué notas son tuyas sin que nos des el enlace del tablero. La forma más rápida es actuar tú: puedes editar o borrar tus notas, quien facilita puede borrar el tablero entero y cualquiera puede exportarlo. Si necesitas ayuda, escríbenos a {email} con el enlace del tablero y lo que quieres hacer.',
          'Respondemos las consultas en un máximo de 10 días hábiles y los reclamos en un máximo de 15 días hábiles. Si no estás conforme, puedes reclamar ante la autoridad de protección de datos de tu país: en Colombia, la Superintendencia de Industria y Comercio; en la Unión Europea, la autoridad de tu país (en España, la AEPD); en Brasil, la ANPD.'
        ]
      },
      {
        h: 'Menores',
        body: [
          'Ronda no está dirigida a menores de 14 años y no pedimos datos que permitan identificarlos. Si crees que un menor nos ha dado datos personales, escríbenos y los borraremos.'
        ]
      },
      {
        h: 'Seguridad',
        body: [
          'Todo viaja cifrado con HTTPS. Los enlaces usan claves aleatorias de 128 bits que se quedan en la parte de la dirección que no llega al servidor en las peticiones normales. Mientras las notas están ocultas, el servidor no envía su texto a las demás personas. Aun así, ningún sistema es infalible: no escribas información que no quieras que vea alguien con el enlace.'
        ]
      },
      {
        h: 'Residentes en California',
        body: [
          'No vendemos ni compartimos información personal según la definición de la CCPA, ni la usamos para publicidad dirigida. Puedes ejercer tus derechos de acceso y borrado como se explica arriba.'
        ]
      },
      {
        h: 'Cambios',
        body: [
          'Si cambiamos esta política, publicaremos aquí la nueva versión con su fecha. Si el cambio amplía los datos que tratamos, lo avisaremos en la portada antes de aplicarlo.'
        ]
      }
    ]
  }
};

export default es;
