/* ===== Contexto de cada ejercicio: qué pasa, para quién y por qué se prueba ===== */
{
const CTX = {
  'Automatiza tu primer caso de prueba.': 'Tienda Andes es la tienda online donde los héroes compran su equipo antes de cada misión. Si el login falla, nadie compra nada, así que es el primer caso que se automatiza en cualquier suite.',
  'Automatiza el caso negativo.': 'Peter Parker escribió mal su clave por apurado (tenía una emergencia en Queens). El equipo de seguridad pidió asegurar que la tienda avise con un mensaje claro y no deje entrar a nadie con una clave equivocada.',
  'Valida un campo obligatorio.': 'Soporte recibió un reclamo: Homero Simpson apretó «Ingresar» sin escribir su usuario y no entendió qué pasó. Se agregó un mensaje de validación y hay que probar que aparece y que la página no avanza.',
  'Navega con un enlace y verifica la página de destino.': 'Diseño movió el enlace «Carro» a la barra superior. Antes de liberar el cambio, el equipo quiere confirmar que el enlace sigue llevando al carro y que un usuario nuevo lo ve vacío.',
  'Sesión completa de punta a punta.': 'Bruce Wayne comparte el computador de la Baticueva con Alfred. Por eso es crítico que «Cerrar sesión» de verdad cierre la sesión y que después nadie pueda entrar con una clave incorrecta.',
  'Agrega un producto específico al carro.': 'Kylian Mbappé quiere una Chaqueta polar para entrenar en invierno. El equipo de catálogo cambia el orden de los productos todas las semanas, así que el test debe encontrar la chaqueta por su nombre y no por su posición.',
  'Completa un formulario de registro sin selectores CSS.': 'Tony Stark quiere unirse al Club QA. El equipo de frontend está migrando el formulario a otro framework y los ids y clases van a cambiar, así que el test debe usar lo que ve el usuario: etiquetas y textos.',
  'Completa una tarea específica de una lista.': 'El equipo usa esta lista de tareas para preparar cada regresión. Cuando alguien termina una tarea, el contador de pendientes debe bajar, y la otra tarea no debe marcarse por error.',
  'Elimina un producto específico del carro.': 'Ippo Makunouchi agregó una Botella térmica que no necesitaba (en el gimnasio Kamogawa ya le dan agua). Al eliminarla, la tienda debe quitar solo ese producto y dejar el resto del carro intacto.',
  'Arma un carro y verifica su contenido.': 'Messi va a la Patagonia y necesita un Gorro de lana y una Botella térmica. Negocio pidió verificar que el carro muestra exactamente lo que se agregó, en el orden en que se agregó.',
  'Verifica un pago que tarda en procesarse.': 'La pasarela de pago demora unos segundos en aprobar. Un test con esperas fijas fallaría cuando el banco va lento y perdería tiempo cuando va rápido, así que Playwright debe esperar solo lo necesario.',
  'Prueba un buscador con resultados en tabla.': 'En Mega Tech, Wanda busca un teclado para su laboratorio. Marketing reportó que a veces la tabla mostraba más filas de las que debía, así que hay que contar bien los resultados.',
  'Prueba un caso negativo de formulario.': 'Kylian se registró con un correo distinto al de la confirmación y nunca recibió la bienvenida. El formulario ahora valida que ambos correos coincidan, y hay que probar que bloquea el registro.',
  'Verifica los estados intermedios de un pago.': 'Algunos usuarios hacían doble clic en «Pagar» y se les cobraba dos veces. La solución fue deshabilitar el botón y mostrar «Procesando pago…». Hay que probar cada estado, no solo el final.',
  'Una compra completa.': 'Es el flujo que más dinero mueve en la tienda: entrar, elegir, pagar. Si algo falla en cualquier punto, nadie compra. Este test se ejecuta antes de cada pase a producción.',
  'Construye un Page Object y úsalo en un beforeEach.': 'La suite crece y el login se repite en todos los tests. Si mañana cambia la pantalla de login, el equipo quiere corregirla en un solo lugar y no en veinte archivos.',
  'Escribe varios tests que comparten la preparación.': 'El buscador de Mega Tech tiene casos con y sin resultados. Ambos parten igual (abrir la página), así que esa preparación va una sola vez en el beforeEach.',
  'Crea un Page Object para el inventario.': 'Tres personas del equipo escriben tests sobre el inventario y cada una localizaba los botones a su manera. Un Page Object deja una sola forma de agregar productos.',
  'Genera varios tests desde una tabla de datos.': 'Seguridad entregó una tabla con los casos negativos del login. Copiar el mismo test tres veces es fácil, pero cuando llegue el cuarto caso nadie va a querer copiarlo otra vez.',
  'Una suite con tres Page Objects.': 'El equipo de Stark Industries va a heredar esta suite. Tiene que poder leerla y mantenerla sin preguntarte nada: cada pantalla con su clase y las verificaciones visibles en los tests.',
  'Corrige un test generado por IA.': 'Un compañero le pidió a una IA el test de «agregar tarea» y lo subió sin ejecutarlo. Ahora la suite está en rojo y te toca revisarlo con criterio de QA, no solo hacerlo pasar.',
  'Revisa y corrige otro test generado por IA.': 'Este test «pasa a veces». Un test intermitente es peor que no tener test, porque el equipo deja de creerle a la suite. Tu trabajo es dejarlo estable.',
  'Corrige un formulario automatizado por IA.': 'Ippo Makunouchi quiere unirse al Club QA desde Japón, entre entrenamiento y entrenamiento. La IA escribió el test sin ver la página, así que inventó localizadores. Hay que corregirlo contra la app real.',
  'Convierte un plan del planner en tests.': 'El agente planner exploró el buscador y dejó un plan en Markdown. Ahora alguien tiene que convertir ese plan en tests que se ejecuten, y revisar que lo esperado tenga sentido.',
  'Haz de healer en una app que cambió.': 'Diseño renovó la tienda: «Carro» ahora es «Bolsa» y varios botones cambiaron de texto. La suite quedó en rojo. Hay que repararla sin borrar verificaciones para que vuelva a pasar.',
  'Escribe el feature del login': 'Producto escribió los criterios de aceptación del login y desarrollo ya dejó listos los steps. Falta el feature: el documento que lee negocio y que, además, se ejecuta.',
  'Escribe los step definitions del carro': 'Negocio escribió el feature del carro en lenguaje natural. Ahora hay que conectar cada frase con las pages que ya existen, sin repetir código.',
  'Automatiza la compra completa: feature, steps, pages y World': 'Llegó una historia de usuario nueva: «Como cliente quiero comprar y eliminar productos del carro». Es tu primera tarea completa en el equipo, con la misma estructura que usamos en el día a día.'
};
for (const s of SECTIONS) for (const q of s.quiz) if (q.type === 'code' && CTX[q.q]) q.ctx = CTX[q.q];
}
