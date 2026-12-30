// Textos de la guía interactiva. La página es src/guide/page.html y el inglés, src/en/guide.mjs: mismos pasos y opciones.
// Cada situación es una conversación. En un paso: text y rows, lo que muestra el agente; ask, lo que pregunta; options, lo que puede responder la persona.
//   next  la respuesta avanza (lead: lo primero que dice el agente en el paso siguiente)
//   set   la respuesta pide un cambio: prende una marca "s.<nombre>" que usan este paso y los que siguen
// Las preguntas son las que hace el coordinador (qa-orchestrate/references/pipeline.md §3). {{SITE}} es la dirección del sitio.
const cp02 = (s) => (s.aviso ? 'Un cupón vencido avisa y no cambia el total' : 'Un cupón vencido no cambia el total');

export default {
  title: 'Guía interactiva · Agentic Testing',
  description: 'Practica cómo se usa el flujo de testing agéntico: cinco conversaciones de ejemplo en las que tú respondes.',
  noscript: 'Esta guía necesita JavaScript. La misma información está en GUIA-DE-USO.md y en el sitio.',
  home: '{{SITE}}',
  other: ['English', '{{SITE}}interactive-guide.html', 'en'],
  h1: 'Practica cómo se usa',
  lede: [
    'Tú pides algo con una frase, el agente trabaja y te muestra qué hizo, y no sigue hasta que lo apruebas. Elige una situación y responde como lo harías en tu proyecto: es una simulación, no se ejecuta nada.',
  ],
  ui: {
    nav: 'Sitio', menu: '¿Qué quieres hacer?', chat: 'Conversación de ejemplo', agent: 'Agente', you: 'Tú', send: 'Enviar',
    tip: 'Ten en cuenta:', reply: 'Elige qué le respondes', kept: 'Qué quedó en tu repo', real: 'Para hacerlo en tu proyecto, escribe',
    next: 'Seguir', again: 'Repetir esta', copy: 'Copiar', copied: 'Copiado', cant: 'Selecciónalo',
    step: (a, b) => `Paso ${a} de ${b}`,
  },
  shot: { app: 'Checkout', pay: 'Pagar' },

  lessons: [
    {
      id: 'preparar', name: 'Preparar el proyecto', when: 'Una sola vez, al empezar',
      steps: [
        {
          tab: 'Detectar', title: 'Empieza con esta frase', say: 'Configura el proyecto para testing agéntico.',
          where: 'Con el plugin ya [instalado]({{SITE}}guide/install), abre Claude Code o Cursor en el repo de tus tests y escribe:',
          text: 'Miré tu repo. Todavía no escribí nada. Esto es lo que encontré:',
          rows: (s) => [
            ['Tests', 'Playwright, en `tests/e2e`'],
            ['Tickets', s.azure ? 'Azure DevOps, con prefijo PROJ' : 'Jira, con prefijo PROJ', '', '', s.azure],
            ['Navegador', 'Playwright MCP, conectado'],
          ],
          ask: '¿Está bien, o corriges algo?',
          tip: 'corrige ahora lo que esté mal. Todo lo demás parte de estos datos.',
          options: [
            { say: 'Está bien, sigamos.', next: true },
            { say: 'Los tickets están en Azure DevOps, no en Jira.', set: 'azure', answer: 'Corregido. El resto queda igual:' },
          ],
        },
        {
          tab: 'Decidir',
          text: 'Te voy a preguntar por temas, uno por mensaje. Son ocho; este es sobre cómo escriben los tests. Vi que tus selectores usan `data-testid`.',
          ask: '¿Lo dejo como regla para los tests nuevos?',
          tip: 'si todavía no lo sabes, «después» es una respuesta válida. Queda pendiente y te lo pregunta cuando haga falta.',
          options: [
            { say: 'Sí, y que sea obligatorio.', next: true, lead: 'Anotado, con tu nombre como responsable de la decisión.' },
            { say: 'Después.', next: true, lead: 'Queda pendiente.' },
          ],
        },
        {
          tab: 'Conectar',
          text: 'Lo que no convenga automatizar lo puedo probar yo en la app real, como una persona. Para eso necesito manejar un navegador o un emulador.',
          ask: '¿Uso Playwright MCP, en el ambiente de pruebas?',
          tip: 'dile en qué ambiente puede entrar y con qué cuentas de prueba. En producción no prueba nunca.',
          options: [
            { say: 'Sí, en el ambiente de pruebas.', next: true, lead: 'Abrí la app, leí un texto y guardé una captura: funciona.' },
            { say: 'Por ahora con ninguno.', next: true, lead: 'Entonces, lo que no se automatice te va a llegar como una lista de pasos para que lo pruebes tú. Se puede conectar más adelante.' },
          ],
        },
        {
          tab: 'Generar',
          text: 'Esto es lo que voy a crear:',
          rows: (s) => [
            ['`.qa/`', 'La configuración, las decisiones que tomaste y los índices que voy a leer'],
            ['`CLAUDE.md`', 'Un bloque de reglas al final. Lo que ya tenías no cambia', '', '', s.diff],
          ],
          code: (s) => s.diff && [['', '  …lo que ya tenías…'], ['add', '+ <!-- agentic-testing:start -->'], ['add', '+ Reglas del flujo de testing'], ['add', '+ <!-- agentic-testing:end -->']],
          ask: '¿Lo genero?',
          tip: 'antes de tocar un archivo que ya existe, te muestra qué cambia y espera tu OK.',
          options: [
            { say: 'Sí, adelante.', next: true },
            { say: 'Muéstrame qué cambia en CLAUDE.md.', set: 'diff', answer: 'Solo se agrega el bloque que va entre las dos marcas:' },
          ],
        },
      ],
      end: {
        title: 'Tu proyecto está listo',
        rows: [['Configuración y decisiones', '`.qa/`'], ['Reglas para el agente', '`CLAUDE.md`, o `.cursor/rules/` en Cursor']],
        note: 'Súbelo al repo. El resto del equipo solo tiene que instalar el plugin: no repite estas preguntas.',
      },
    },

    {
      id: 'ticket', name: 'Probar un ticket', when: 'Lo más común: del ticket a los tests',
      steps: [
        {
          tab: 'Análisis', title: 'Pásale el ticket', say: 'Analiza PROJ-123 y sigue el flujo de testing agéntico.',
          where: 'Alcanza con el número. Si no usas un tracker, pega el texto del requerimiento.',
          text: 'Leí el ticket «Cupones en el checkout». Separé lo que dice de lo que supuse:',
          rows: (s) => [
            ['Dice el ticket', '4 criterios de aceptación'],
            ['Supongo', s.aviso ? 'Un cupón vencido muestra un aviso y no cambia el total' : 'Un cupón vencido no cambia el total', '', '', s.aviso],
            ['No lo sé', '¿El cupón se combina con una promoción?', '', '', s.duda],
          ],
          ask: '¿Apruebas el análisis y seguimos al plan? ¿O respondes las preguntas primero?',
          tip: 'lee primero lo que supuso y lo que no sabe. Ahí aparecen los malentendidos, y ahora cuesta poco corregirlos.',
          options: [
            { say: 'No se combinan. Lo demás está bien, aprobado.', next: true },
            { say: 'Un cupón vencido también muestra un aviso.', set: 'aviso', answer: 'Lo corregí en el análisis. Falta tu respuesta sobre las promociones:' },
            { say: 'No lo sé, tengo que preguntarlo.', set: 'duda', answer: 'Te espero. No voy a completar esa respuesta por mi cuenta:' },
          ],
        },
        {
          tab: 'Plan', ids: true,
          text: 'Escribí los escenarios, cada uno con la forma en que propongo probarlo:',
          rows: (s) => [
            ['CP-01', 'Un cupón vigente baja el total', 'automatizar', 'auto'],
            ['CP-02', cp02(s), s.m2 ? 'manual-agente' : 'automatizar', s.m2 ? 'agent-way' : 'auto', s.m2],
            ['CP-03', 'El cupón se abre desde la notificación', 'manual-agente', 'agent-way'],
            ['CP-04', 'El pago se confirma con huella', 'manual-persona', 'me'],
            s.usado && ['CP-05', 'Un cupón ya usado no se aplica', 'automatizar', 'auto', true],
          ],
          ask: '¿Apruebas el plan y las vías? ¿Cambia algún tag, escenario o vía?',
          tip: 'la «vía» es cómo se prueba cada escenario: con un test automático, el agente a mano en la app, o tú. La decides tú.',
          options: [
            { say: 'Aprobado.', next: true },
            { say: 'CP-02 pruébalo a mano, no lo automatices.', set: 'm2', answer: 'Listo. CP-02 lo pruebo yo en la app:' },
            { say: 'Falta uno: un cupón ya usado.', set: 'usado', answer: 'Agregué CP-05:' },
          ],
        },
        {
          tab: 'Enfoque',
          text: 'Antes de escribir código, así pienso hacerlo:',
          rows: (s) => [
            ['Automatizo', ['CP-01', !s.m2 && 'CP-02', s.usado && 'CP-05'].filter(Boolean).join(', ')],
            ['Archivo nuevo', s.pagos ? '`tests/e2e/pagos/cupones.spec.ts`' : '`tests/e2e/checkout/cupones.spec.ts`', '', '', s.pagos],
            ['Reutilizo', 'El carrito de prueba que ya está en tu repo'],
          ],
          ask: '¿Seguimos con esta implementación?',
          tip: 'todavía no hay código. Es el momento de decir dónde va cada cosa o qué usar.',
          options: [
            { say: 'Sí, seguimos.', next: true },
            { say: 'Ponlo en la carpeta de pagos.', set: 'pagos', answer: 'Cambiado. Si en tu equipo siempre es así, dímelo y queda como regla:' },
          ],
        },
        {
          tab: 'Código', ids: true,
          text: 'Escribí los tests y corrí solo esos:',
          rows: (s) => [
            ['CP-01', 'Un cupón vigente baja el total', 'verde', 'ok'],
            !s.m2 && ['CP-02', cp02(s), 'verde', 'ok'],
            s.usado && ['CP-05', 'Un cupón ya usado no se aplica', 'verde', 'ok'],
          ],
          ask: '¿Apruebas el diff y lo paso al reviewer?',
          tip: 'abre los cambios en tu editor y léelos como si los hubiera escrito un compañero.',
          options: [
            { say: 'Aprobado.', next: true },
            { say: 'Sobra un comentario, sácalo.', set: 'coment', answer: 'Quitado. Los volví a correr y siguen en verde:' },
          ],
        },
        {
          tab: 'Review',
          text: 'Lo revisó otro agente, que no escribió ese código:',
          rows: (s) => {
            const n = 2 - (s.m2 ? 1 : 0) + (s.usado ? 1 : 0);
            return [
              ['Cobertura', `${n} de ${n} escenarios`],
              ['Problemas graves', 'Ninguno'],
              ['Detalle menor', s.nombre ? 'Ninguno: el nombre ya está corregido' : 'El nombre del test de CP-01 no dice qué cupón usa', '', '', s.nombre],
            ];
          },
          ask: '¿Aceptas el informe? ¿Re-implementamos algo?',
          tip: 'si dice «no-corrido», no es un verde: el agente no pudo correr los tests en su entorno.',
          options: [
            { say: 'Acepto el informe.', next: true },
            { say: 'Corrige el nombre.', set: 'nombre', answer: 'Corregido, y revisado de nuevo:' },
          ],
        },
        {
          tab: 'A mano', ids: true,
          text: (s) => (s.m2 ? 'Probé en el emulador lo que quedó para mí. CP-04 necesita una huella, así que te toca a ti:' : 'Probé CP-03 en el emulador. CP-04 necesita una huella, así que te toca a ti:'),
          rows: (s) => [
            s.m2 && ['CP-02', 'El total no cambió', 'pasa', 'ok'],
            ['CP-03', s.rep ? 'Se abrió con el cupón aplicado, dos veces' : 'Se abrió con el cupón aplicado', 'pasa', 'ok', s.rep],
            ['CP-04', 'Te dejé los pasos y qué mirar', 'no-ejecutado', 'me'],
          ],
          shots: [['CP-03-02-cupon-abierto.png', [['Subtotal', '$5.000'], ['Cupón VERANO10', '−$500', 'ok'], ['Total', '$4.500', 't']]]],
          ask: '¿Apruebas los resultados? ¿Repetimos alguno? ¿Qué hacemos con cada falla?',
          tip: 'mira la captura, no solo el resultado. Es la prueba de lo que el agente vio: sin captura no hay «pasa».',
          options: [
            { say: 'Aprobado. CP-04 lo probé yo y pasó.', next: true },
            { say: 'Repite CP-03.', set: 'rep', answer: 'Lo repetí desde cero y volvió a pasar:' },
          ],
        },
      ],
      end: {
        title: 'El ticket quedó probado',
        rows: [['Los escenarios y cómo se prueba cada uno', '`cupones.feature` y su plan en `.qa/checkout/`'], ['Los tests automáticos', 'En tu suite, con las convenciones del repo'], ['El informe de lo que se probó a mano', '`.qa/checkout/executions/`']],
        note: 'Puedes cortar en cualquier momento con «Paramos acá».',
      },
    },

    {
      id: 'manual', name: 'Probar a mano en la app', when: 'El agente usa la app como una persona',
      steps: [
        {
          tab: 'Resultados', ids: true, title: 'Pídele que lo recorra', say: 'Corre la regresión manual de cupones.',
          where: 'Prueba todos los escenarios manuales de ese plan. Para uno solo: «Ejecuta CP-03 a mano».',
          text: 'Recorrí los escenarios en el emulador, en el ambiente de pruebas. CP-06 falló; lo repetí desde cero y falló igual:',
          rows: (s) => [
            ['CP-03', 'El cupón se abre desde la notificación', 'pasa', 'ok'],
            ['CP-06', s.esp ? 'Con 2 productos esperaba $9.000 y la app muestra $10.000' : 'El descuento sigue al cambiar la cantidad', 'falla', 'bad', s.esp],
          ],
          shots: [['CP-06-03-total.png', [['2 productos', '$10.000'], ['Cupón', '—', 'bad'], ['Total', '$10.000', 't bad']]]],
          ask: '¿Apruebas los resultados? ¿Repetimos alguno? ¿Qué hacemos con cada falla?',
          tip: 'abre las capturas antes de aprobar. Y cada falla la decides tú: es un bug, o el escenario está mal.',
          options: [
            { say: 'Aprobado. CP-06 es un bug.', next: true, lead: 'Anoté CP-06 como bug en el informe.' },
            { say: '¿Qué esperabas ver en CP-06?', set: 'esp', answer: 'El escenario dice que el descuento se mantiene al cambiar la cantidad. En la captura, el cupón desapareció:' },
          ],
        },
        {
          tab: 'Guion',
          text: 'CP-03 se puede repetir sin mí. Si guardo un guion, la próxima vez se corre con un comando: tarda menos y gasta menos tokens.',
          ask: '¿Guardo el guion de CP-03?',
          tip: 'conviene para lo que vas a repetir seguido. No reemplaza a un test automático: no entra a tu suite.',
          options: [
            { say: 'Sí, guárdalo.', next: true, lead: 'Guardado. Antes lo corrí, y comprobé que da rojo si el resultado cambia.' },
            { say: '¿Y el de CP-06?', set: 'q6', answer: 'Todavía no: solo se guarda el guion de algo que pasa. Cuando esté corregido, lo vemos. ¿Y el de CP-03?' },
          ],
        },
        {
          tab: 'Otro día', ids: true, title: 'Una semana después, pides lo mismo', say: 'Corre la regresión manual de cupones.',
          where: 'No tienes que recordar qué tiene guion y qué no.',
          text: 'CP-03 lo resolvió el guion, sin que yo recorriera la app. CP-06 lo recorrí a mano: el bug está corregido.',
          rows: (s) => [
            ['CP-03', s.sin ? 'Recorrido a mano' : 'Con el guion', 'pasa', 'ok', s.sin],
            ['CP-06', 'Recorrido a mano', 'pasa', 'ok'],
          ],
          ask: '¿Apruebas los resultados? ¿Guardo también el guion de CP-06?',
          tip: 'si un guion da rojo, el agente recorre ese escenario a mano y te dice si falló la app o el guion.',
          options: [
            { say: 'Aprobado. Guarda también el de CP-06.', next: true },
            { say: 'CP-03 pruébalo a mano, sin guion.', set: 'sin', answer: 'Lo recorrí yo, y también pasa:' },
          ],
        },
      ],
      end: {
        title: 'Probado, y listo para repetir',
        rows: [['Los informes, con fecha y versión de la app', '`.qa/checkout/executions/`'], ['Los guiones', '`.qa/checkout/replays/`']],
        note: 'Los guiones también los puedes correr tú, sin gastar tokens. El comando está en `.qa/integrations/device.md`.',
      },
    },

    {
      id: 'rojo', name: 'Entender un test en rojo', when: 'Saber si falla la app o falla el test',
      steps: [
        {
          tab: 'Un bug', title: 'Pide un diagnóstico, no un arreglo', say: 'Se rompió el test de CP-01. Diagnostica el rojo.',
          where: 'Primero hay que saber qué falló. Si pides que lo ponga en verde, se puede esconder un bug.',
          text: 'Corrí únicamente ese test y volvió a fallar. El test está bien: la que no cumple es la app.',
          rows: [
            ['Esperaba', 'Total $4.500, con el cupón aplicado'],
            ['Se ve', 'Total $5.000'],
            ['Qué falla', 'La app (`defecto-sistema`)'],
            ['Propongo', 'Abrir un bug y dejar el test en rojo'],
          ],
          shots: [['CP-01-fallo.png', [['Subtotal', '$5.000'], ['Cupón VERANO10', '$0', 'bad'], ['Total', '$5.000', 't bad']]]],
          ask: '¿Confirmas la clase y la acción? Sin esto no se toca código ni Gherkin.',
          tip: 'compara lo que esperaba con lo que se ve. Con eso decides tú quién tiene razón.',
          options: [
            { say: 'Confirmo, es un bug.', next: true, lead: 'El test queda en rojo hasta que la app se corrija.' },
            { say: 'Cambia el test para que pase.', set: 'no', answer: 'Eso escondería el bug, así que no lo hago. Si lo que cambió es el requerimiento, dímelo y corregimos el escenario.' },
          ],
        },
        {
          tab: 'Un test viejo', title: 'Ahora, un rojo distinto', say: 'También falló CP-02. Diagnostica.',
          where: 'La misma frase sirve para cualquier rojo.',
          text: 'Esta vez la app funciona. El botón «Aplicar» ahora se llama «Usar cupón», y el test busca el nombre viejo.',
          rows: [['Qué falla', 'El test (`defecto-test`)'], ['Propongo', 'Cambiar una línea:']],
          code: [['del', "- getByRole('button', { name: 'Aplicar' })"], ['add', "+ getByRole('button', { name: 'Usar cupón' })"]],
          ask: '¿Confirmas la clase y la acción? Sin esto no se toca código ni Gherkin.',
          tip: 'el arreglo tiene que ser chico y no cambiar lo que el test comprueba.',
          options: [
            { say: 'Confirmo, arréglalo.', next: true },
            { say: '¿Seguro que la app funciona?', set: 'seg', answer: 'Recorrí el escenario a mano en la app y funciona: el cupón vencido no cambia el total. Lo único viejo es el nombre del botón en el test.' },
          ],
        },
        {
          tab: 'Arreglo',
          text: 'Cambié esa línea y CP-02 está en verde. El `.feature` no se tocó.',
          ask: '¿Apruebas el heal? ¿Quieres review del parche?',
          tip: '«heal» es ese arreglo mínimo. Si alguna vez cambió lo que el test espera, recházalo.',
          options: [
            { say: 'Aprobado, sin review.', next: true },
            { say: 'Quiero review.', set: 'rev', answer: 'Lo revisó otro agente: sin observaciones. El `.feature` no se tocó.' },
          ],
        },
      ],
      end: {
        title: 'Cada rojo, con su causa', head: 'Qué te puede proponer',
        rows: [['Falla la app', 'Abrir un bug. El test queda en rojo'], ['Falla el test', 'Un arreglo mínimo en el test'], ['El escenario está mal', 'Corregirlo en el plan'], ['Falló el entorno', 'Arreglarlo y repetir'], ['No está claro', 'Nada: te muestra la evidencia y decides tú']],
        note: '¿Fallaron muchos juntos? Pide: «Agrupa por causa las fallas de esta corrida». Decides una vez por grupo.',
      },
    },

    {
      id: 'reportar', name: 'Reportar los resultados', when: 'En tu test manager, en Jira o en un archivo',
      steps: [
        {
          tab: 'Conectar', title: 'Pídelo cuando lo necesites', say: 'Reporta la ejecución de cupones en el test manager.',
          where: 'Sirve cualquier test manager. Es opcional: si no usas ninguno, los informes quedan en tu repo.',
          text: 'Todavía no hay un test manager conectado en este proyecto.',
          ask: '¿Cuál usa tu equipo, y cómo accedo?',
          tip: 'no pegues contraseñas en el chat. Alcanza con el nombre de la variable donde está guardada la clave.',
          options: [
            { say: 'Tiene una API. Te paso la documentación.', next: true, set: 'api', lead: 'Conectado. Lo comprobé leyendo la lista de casos, sin escribir nada.' },
            { say: 'Solo permite importar archivos.', next: true, set: 'csv', lead: 'Entonces preparo el archivo con las columnas que pide, y lo importas tú.' },
          ],
        },
        {
          tab: 'Vista previa',
          text: 'Empiezo con un solo caso, para que veas cómo queda. Esto es exactamente lo que voy a escribir:',
          rows: (s) => [
            ['Caso', s.tit ? '[Checkout] CP-03 · El cupón se abre desde la notificación' : 'CP-03 · El cupón se abre desde la notificación', '', '', s.tit],
            ['Resultado', 'Pasa'],
            ['Versión', '2.8.1, en el ambiente de pruebas'],
          ],
          ask: '¿Lo escribo? (sí / no / cambia X)',
          tip: 'todavía no salió nada de tu máquina. Tu OK vale solo para el texto que estás viendo.',
          options: [
            { say: 'Sí.', next: true },
            { say: 'Agrega «Checkout» al título.', set: 'tit', answer: 'Así quedaría:' },
          ],
        },
        {
          tab: 'Publicar',
          text: (s) => (s.api ? 'Listo, es el caso C-1042. Míralo en la herramienta.' : 'Generé el archivo con ese caso. Impórtalo y dime cómo quedó.'),
          ask: '¿Quedó bien? ¿Preparo los demás?',
          tip: 'este primer caso es la prueba. Si algo quedó fuera de lugar, se corrige antes de cargar el resto.',
          options: [
            { say: 'Quedó bien. Sigue con los demás.', next: true },
            { say: 'La versión va en otro campo.', set: 'campo', answer: 'Corregido en ese caso, y anotado para los próximos.' },
          ],
        },
      ],
      end: {
        title: 'Reportado, con tu aprobación',
        rows: [['Cómo se usa tu test manager', '`.qa/integrations/test-manager.md`'], ['La clave de cada caso', 'En el plan, para no duplicarlo la próxima vez']],
        note: 'También puede comentar un ticket o crear un bug: «Documenta esto en Jira». Siempre te muestra antes el texto.',
      },
    },
  ],

  say: {
    title: 'Frases para tener a mano',
    lede: 'Son ejemplos: puedes decirlo con tus palabras.',
    list: [
      ['Preparar el proyecto', 'Configura el proyecto para testing agéntico.'],
      ['Probar un ticket', 'Analiza PROJ-123 y sigue el flujo de testing agéntico.'],
      ['Probar a mano', 'Ejecuta CP-03 a mano.'],
      ['Repetir sin el agente', 'Guarda el guion de CP-03.'],
      ['Entender un rojo', 'Se rompió este test. Diagnostica el rojo.'],
      ['Ordenar muchas fallas', 'Agrupa por causa las fallas de esta corrida.'],
      ['Reportar', 'Documenta esto en <destino>.'],
      ['Cambiar una regla', 'Cambiemos la decisión de <tema>.'],
      ['Cortar', 'Paramos acá.'],
    ],
  },
  docs: {
    title: 'Si necesitas el detalle',
    lede: 'Está en la guía del sitio.',
    list: [
      ['{{SITE}}guide/what-if', 'Qué hacer si…', 'Algo no salió como esperabas'],
      ['{{SITE}}guide/steps', 'Paso por paso', 'Qué revisa y qué produce cada fase'],
      ['{{SITE}}guide/defects', 'Clases de defecto', 'Cómo se decide qué falló'],
      ['{{SITE}}guide/glossary', 'Glosario', 'Qué significa cada término'],
    ],
  },
  foot: 'Agentic Testing, de Tomas Sueldo. [Licencia](https://github.com/{{ORIGIN}}/blob/main/LICENSE)',
};
