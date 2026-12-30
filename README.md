# PlayLabQA by Seba: curso de Playwright para QA

Curso interactivo para que QA funcionales aprendan a automatizar con Playwright, sin experiencia previa en programación. Son 6 secciones con lecciones y evaluaciones. Los ejercicios de código se ejecutan en el mismo navegador, contra apps de práctica, con un simulador de Playwright. La última sección es un proyecto final con Cucumber.js + Playwright usando World, que es la estructura que usa el equipo.

Creado por Sebastián Orrego y Claude :)

## Usarlo

`index.html` es el curso completo en un solo archivo. Se puede abrir directo en el navegador o publicar con GitHub Pages (Settings → Pages → Deploy from a branch → `main` / root).

En https://sebaorrego7.github.io/curso-playwright/ cada alumno puede iniciar sesión con Google y su progreso se guarda en Firebase (Firestore, colección `progreso`). Al guardar, el curso une lo de este navegador con lo que hay en la nube, así que se puede usar en varias pestañas o equipos sin perder avance: lo aprobado se conserva y en respuestas y borradores gana lo más reciente. El código que se escribe se sube tras 10 segundos de pausa; las respuestas y los tests, enseguida. Al abrir el archivo local, el progreso queda en el `localStorage` del navegador. La cuenta administradora ve el avance de todos en `#equipo`.

## Editarlo

El contenido está en `src/` y `index.html` se genera a partir de esos archivos:

| Archivo | Qué tiene |
|---|---|
| `shell.html` | Estructura HTML y estilos |
| `engine.js` | Simulador de Playwright y Cucumber (localizadores, auto-wait, aserciones, Gherkin) |
| `apps.js` | Apps de práctica: tienda, registro, pago, buscador y tareas |
| `content1.js` … `content6.js` | Lecciones y preguntas de cada sección |
| `extra.js`, `more.js` | Preguntas y ejercicios adicionales |
| `ctx.js` | Párrafo de contexto de cada ejercicio de código |
| `avanzado.js` | Temas de Avanzado (se abren al aprobar las 6 secciones): lecciones y laboratorio o práctica |
| `lang.js`, `tsstrip.js` | Muestra el código en TypeScript o JavaScript; quita los tipos antes de ejecutar |
| `app.js` | Interfaz: navegación, evaluaciones, editor y navegador |
| `palettes.js` | Colores, modo claro/oscuro y animaciones |
| `cloud.js` | Login con Google y progreso en Firebase |

El contenido se escribe una vez, en JavaScript, y `lang.js` lo muestra en TypeScript. Un párrafo solo para un modo va entre `<!--ts-->` y `<!--/ts-->`, o `<!--js-->` y `<!--/js-->`. El proyecto Cucumber en TypeScript usa `tsx` (`requireModule: ['tsx/cjs']`).

Después de editar, vuelve a generar el HTML:

```bash
python3 build.py
```

Para revisar que todas las soluciones de los ejercicios sigan pasando:

```bash
npm i -D playwright && npx playwright install chromium
node tests/soluciones.js
node tests/lenguaje.js    # TypeScript y JavaScript, tipos y mensajes de error de sintaxis
node tests/variantes.js   # soluciones alternativas y equivocadas
node tests/regresion.js   # progreso, roles, chat, tiempo y menú (Firebase simulado)
```

## Asistente de IA

Mientras `RECAPTCHA_SITE_KEY` esté vacía en `cloud.js`, el botón del chat lo ven solo los administradores. En pruebas locales (`localhost`) se muestra a los alumnos con `window.__chatListo = true` antes de cargar la página.

## Modo administrador

El enlace «Acceso administrador» del pie de página abre todas las secciones y muestra las soluciones. La clave se valida en el navegador, así que no es una medida de seguridad real.

## Reglas de Firestore

Se pegan en Firebase → Firestore Database → Reglas, cambiando `CORREO_ADMIN@gmail.com` por el correo del super admin. El curso también funciona con las reglas anteriores, pero sin estas un alumno puede guardar en su fila el correo de otra persona.

- Cada persona solo lee y escribe su propio progreso, con su correo real y con el formato que espera el panel.
- Los administradores leen y reinician el de todos. Solo el super admin borra documentos y da o quita roles.
- La lista de administradores solo la leen los administradores. La clase en vivo la lee cualquiera con sesión.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Super admin: fijo aquí. Es el único que da o quita administradores.
    function esSuper() {
      return request.auth != null
        && request.auth.token.email_verified == true
        && request.auth.token.email in ['CORREO_ADMIN@gmail.com'];
    }
    // Admins: el super admin y los correos de config/admins.
    function esAdmin() {
      return esSuper() || (request.auth != null
        && request.auth.token.email_verified == true
        && exists(/databases/$(database)/documents/config/admins)
        && request.auth.token.email in get(/databases/$(database)/documents/config/admins).data.correos);
    }
    // Formato del progreso. Si el curso pasa de 6 secciones, sube también el límite de aprobadas.
    function docValido() {
      let d = request.resource.data;
      return d.keys().hasOnly(['nombre', 'correo', 'foto', 'estado', 'resumen', 'reinicio', 'actualizado'])
        && d.nombre is string && d.nombre.size() <= 120
        && d.correo is string && d.foto is string && d.foto.size() <= 500
        && d.estado is string && d.estado.size() <= 500000
        && (d.reinicio == null || d.reinicio is number)
        && d.resumen is map && d.resumen.aprobadas is list && d.resumen.aprobadas.size() <= 6
        && d.resumen.mejor is map && d.resumen.vistas is map && d.resumen.fallas is map
        && d.actualizado == request.time;
    }
    match /progreso/{uid} {
      allow read: if request.auth != null && (request.auth.uid == uid || esAdmin());
      allow create, update: if request.auth != null && docValido()
        && ((request.auth.uid == uid && request.resource.data.correo == request.auth.token.email) || esAdmin());
      allow delete: if esSuper();
    }
    // Copia liviana del avance para el panel Equipo (sin el código ni las respuestas)
    function resumenValido() {
      let d = request.resource.data;
      return d.keys().hasOnly(['nombre', 'correo', 'foto', 'resumen', 'actualizado'])
        && d.nombre is string && d.nombre.size() <= 120
        && d.correo is string && d.correo.size() <= 320
        && d.foto is string && d.foto.size() <= 500
        && d.resumen is map && d.resumen.aprobadas is list && d.resumen.aprobadas.size() <= 6
        && d.actualizado is timestamp;
    }
    match /resumen/{uid} {
      allow read: if request.auth != null && (request.auth.uid == uid || esAdmin());
      allow create, update: if request.auth != null && resumenValido()
        && ((request.auth.uid == uid && request.resource.data.correo == request.auth.token.email) || esAdmin());
      allow delete: if esSuper();
    }
    match /config/resumen {
      allow read, write: if esAdmin();
    }
    match /config/admins {
      allow read: if esAdmin();
      allow write: if esSuper();
    }
    match /config/grupos {
      allow read: if esAdmin();
      allow write: if esSuper() && request.resource.data.lista is list && request.resource.data.lista.size() <= 30
        && request.resource.data.miembros is map;
    }
    match /config/clase {
      allow read: if request.auth != null;
      allow write: if esAdmin();
    }
  }
}
```
