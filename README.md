# PlayLabQA by Seba: curso de Playwright para QA

Curso interactivo para que QA funcionales aprendan a automatizar con Playwright, sin experiencia previa en programación. Son 6 secciones con lecciones y evaluaciones. Los ejercicios de código se ejecutan en el mismo navegador, contra apps de práctica, con un simulador de Playwright. La última sección es un proyecto final con Cucumber.js + Playwright usando World, que es la estructura que usa el equipo.

Creado por Sebastián Orrego y Claude :)

## Usarlo

`index.html` es el curso completo en un solo archivo. Se puede abrir directo en el navegador o publicar con GitHub Pages (Settings → Pages → Deploy from a branch → `main` / root).

En https://sebaorrego7.github.io/curso-playwright/ cada alumno puede iniciar sesión con Google y su progreso se guarda en Firebase (Firestore, colección `progreso`). Sin sesión, o al abrir el archivo local, el progreso queda en el `localStorage` del navegador. La cuenta administradora ve el avance de todos en `#equipo`.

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
| `app.js` | Interfaz: navegación, evaluaciones, editor y navegador |
| `palettes.js` | Colores, modo claro/oscuro y animaciones |
| `cloud.js` | Login con Google y progreso en Firebase |

Después de editar, vuelve a generar el HTML:

```bash
python3 build.py
```

Para revisar que todas las soluciones de los ejercicios sigan pasando:

```bash
npm i -D playwright && npx playwright install chromium
node tests/soluciones.js
```

## Modo administrador

El enlace «Acceso administrador» del pie de página abre todas las secciones y muestra las soluciones. La clave se valida en el navegador, así que no es una medida de seguridad real.

## Reglas de Firestore

Se pegan en Firebase → Firestore Database → Reglas. Cada persona solo lee y escribe su propio progreso; la cuenta administradora lee el de todos.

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
    match /progreso/{uid} {
      allow read: if request.auth != null && (request.auth.uid == uid || esAdmin());
      allow write: if request.auth != null && (request.auth.uid == uid || esAdmin());
    }
    match /config/{id} {
      allow read: if request.auth != null;
      allow write: if (id == 'admins' && esSuper()) || (id != 'admins' && esAdmin());
    }
  }
}
```
