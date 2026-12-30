/* ===== Mini-apps de práctica (lo que el test "ve" en el navegador) ===== */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PRODUCTS = [
  { id: 'mochila', name: 'Mochila urbana', price: '$29.990' },
  { id: 'chaqueta', name: 'Chaqueta polar', price: '$44.990' },
  { id: 'botella', name: 'Botella térmica', price: '$12.990' },
  { id: 'gorro', name: 'Gorro de lana', price: '$9.990' }
];

const T1 = { login: 'Ingresar', inv: 'Inventario', add: 'Agregar al carro', rem: 'Quitar', cart: 'Carro', cartTitle: 'Tu carro', empty: 'Tu carro está vacío', del: 'Eliminar', buy: 'Finalizar compra', out: 'Cerrar sesión' };
const T2 = { login: 'Entrar', inv: 'Productos', add: 'Añadir a la bolsa', rem: 'Sacar de la bolsa', cart: 'Bolsa', cartTitle: 'Tu bolsa', empty: 'Tu bolsa está vacía', del: 'Sacar', buy: 'Pagar ahora', out: 'Salir' };
const PRICE = { mochila: 29990, chaqueta: 44990, botella: 12990, gorro: 9990 };
const clp = n => '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

function makeTienda(L) {
  const head = s => `
        <header class="a-top"><b>Tienda Andes</b>
          <span class="a-hr"><a href="/carro" class="a-cart">${L.cart} <span data-testid="cart-count" class="a-badge" ${s.cart.length ? '' : 'hidden'}>${s.cart.length}</span></a>
          <button class="a-link" data-act="logout">${L.out}</button></span>
        </header>`;
  const badge = c => { const b = c.$('[data-testid=cart-count]'); if (b) { b.textContent = c.state.cart.length; b.hidden = !c.state.cart.length; } };
  return {
    title: p => (p === '/inventario' ? L.inv : p === '/carro' ? L.cartTitle : 'Iniciar sesión') + ' | Tienda Andes',
    state: () => ({ cart: [], thanks: false }),
    routes: {
      '/login': () => `
        <header class="a-top"><b>Tienda Andes</b></header>
        <main class="a-main narrow">
          <h1>Iniciar sesión</h1>
          <form data-submit="login" class="a-form" onsubmit="return false">
            <label for="u">Usuario</label><input id="u" type="text" autocomplete="off">
            <label for="p">Contraseña</label><input id="p" type="password">
            <button type="submit" class="btn-x7f2 a-btn">${L.login}</button>
            <p role="alert" class="a-err" hidden></p>
          </form>
          <p class="a-note">Usuario de prueba: <b>standard_user</b><br>Contraseña: <b>secret123</b></p>
        </main>`,
      '/inventario': s => head(s) + `
        <main class="a-main">
          <h1>${L.inv}</h1>
          <ul class="a-grid">${PRODUCTS.map(p => `
            <li class="a-card"><div class="a-thumb" aria-hidden="true"></div><h3>${p.name}</h3><p class="a-price">${p.price}</p>
              <button class="a-btn sm ${s.cart.includes(p.id) ? 'ghost' : ''}" data-act="add" data-id="${p.id}">${s.cart.includes(p.id) ? L.rem : L.add}</button></li>`).join('')}
          </ul>
        </main>`,
      '/carro': s => head(s) + `
        <main class="a-main narrow">
          <h1>${L.cartTitle}</h1>
          ${s.thanks ? '<p role="status" class="a-ok">¡Gracias por tu compra!</p>' : ''}
          ${s.cart.length ? `<ul class="a-cartlist">${s.cart.map(id => { const p = PRODUCTS.find(x => x.id === id); return `<li><span>${p.name}</span><span class="a-price">${p.price}</span><button class="a-btn sm ghost" data-act="del" data-id="${id}">${L.del}</button></li>`; }).join('')}</ul>
          <p data-testid="total" class="a-total">Total: ${clp(s.cart.reduce((n, id) => n + PRICE[id], 0))}</p>
          <button class="a-btn" data-act="buy">${L.buy}</button>
          <p role="status" class="a-wait" hidden><span class="a-spin"></span>Procesando compra…</p>` : (s.thanks ? '' : `<p class="a-muted">${L.empty}</p>`)}
          <p><a href="/inventario" class="a-back">Seguir comprando</a></p>
        </main>`
    },
    acts: {
      login(form, c) {
        const u = form.querySelector('#u').value, p = form.querySelector('#p').value, err = form.querySelector('[role=alert]');
        err.hidden = true;
        if (u === 'standard_user' && p === 'secret123') c.later(400, () => c.go('/inventario'));
        else c.later(300, () => { err.textContent = !u ? 'El usuario es obligatorio' : !p ? 'La contraseña es obligatoria' : 'Usuario o contraseña incorrectos'; err.hidden = false; });
      },
      add(btn, c) {
        const id = btn.dataset.id, cart = c.state.cart;
        const i = cart.indexOf(id); i >= 0 ? cart.splice(i, 1) : cart.push(id);
        btn.textContent = i >= 0 ? L.add : L.rem;
        btn.classList.toggle('ghost', i < 0);
        badge(c);
      },
      del(btn, c) {
        const cart = c.state.cart; cart.splice(cart.indexOf(btn.dataset.id), 1);
        c.later(300, () => c.go('/carro'));
      },
      buy(btn, c) {
        btn.disabled = true; c.$('.a-wait').hidden = false;
        c.later(1500, () => { c.state.cart = []; c.state.thanks = true; c.go('/carro'); });
      },
      logout(_, c) { c.state.cart = []; c.state.thanks = false; c.later(200, () => c.go('/login')); }
    }
  };
}

const APPS = {
  tienda: makeTienda(T1),
  tienda2: makeTienda(T2),

  registro: {
    title: () => 'Crear cuenta | Club QA',
    routes: {
      '/registro': () => `
        <header class="a-top"><b>Club QA</b></header>
        <main class="a-main narrow">
          <h1>Crear cuenta</h1>
          <form data-submit="enviar" class="a-form" onsubmit="return false">
            <label for="nombre">Nombre completo</label><input id="nombre" type="text">
            <label for="correo">Correo electrónico</label><input id="correo" type="email">
            <label for="correo2">Confirmar correo electrónico</label><input id="correo2" type="email">
            <label for="pais">País</label>
            <select id="pais"><option value="">Selecciona…</option><option value="ar">Argentina</option><option value="cl">Chile</option><option value="us">Estados Unidos</option><option value="fr">Francia</option><option value="jp">Japón</option></select>
            <div class="a-check"><input id="tyc" type="checkbox"><label for="tyc">Acepto los términos y condiciones</label></div>
            <div class="a-row"><button type="button" class="a-btn ghost" data-act="cancelar">Cancelar</button><button type="submit" class="a-btn">Crear cuenta</button></div>
            <p role="alert" class="a-err" hidden></p>
            <p role="status" class="a-ok" hidden></p>
          </form>
        </main>`
    },
    acts: {
      cancelar(_, c) { c.$('form').reset(); },
      enviar(form, c) {
        const v = id => form.querySelector('#' + id);
        const err = c.$('[role=alert]'), ok = c.$('[role=status]');
        err.hidden = ok.hidden = true;
        let m = '';
        if (!v('nombre').value.trim()) m = 'Ingresa tu nombre';
        else if (!/^\S+@\S+\.\S+$/.test(v('correo').value)) m = 'Ingresa un correo válido';
        else if (v('correo').value !== v('correo2').value) m = 'Los correos no coinciden';
        else if (!v('pais').value) m = 'Selecciona un país';
        else if (!v('tyc').checked) m = 'Debes aceptar los términos y condiciones';
        if (m) return c.later(200, () => { err.textContent = m; err.hidden = false; });
        c.later(600, () => { ok.textContent = `Cuenta creada para ${v('nombre').value.trim()}`; ok.hidden = false; });
      }
    }
  },

  pago: {
    title: () => 'Pago | Tienda Andes',
    routes: {
      '/checkout': () => `
        <header class="a-top"><b>Tienda Andes</b></header>
        <main class="a-main narrow">
          <h1>Confirmar pago</h1>
          <ul class="a-sum"><li><span>Chaqueta polar</span><span>$44.990</span></li><li><span>Despacho</span><span>$1.000</span></li><li class="tot"><span>Total</span><span>$45.990</span></li></ul>
          <button class="a-btn" data-act="pagar">Pagar $45.990</button>
          <p role="status" class="a-wait" hidden><span class="a-spin"></span>Procesando pago…</p>
          <section class="a-done" hidden><h2>Pago aprobado</h2><p data-testid="orden">N° de orden: 48213</p></section>
        </main>`
    },
    acts: {
      pagar(btn, c) {
        btn.disabled = true; c.$('[role=status]').hidden = false;
        c.later(2500, () => { c.$('[role=status]').hidden = true; c.$('.a-done').hidden = false; btn.hidden = true; });
      }
    }
  },

  buscador: {
    title: () => 'Productos | Mega Tech',
    state: () => ({ rows: [
      ['Teclado mecánico RGB', '$59.990', '12'], ['Mouse inalámbrico', '$14.990', '40'],
      ['Teclado inalámbrico compacto', '$34.990', '7'], ['Monitor 24 pulgadas', '$129.990', '3'], ['Audífonos con micrófono', '$24.990', '0']
    ] }),
    routes: {
      '/productos': s => `
        <header class="a-top"><b>Mega Tech</b></header>
        <main class="a-main">
          <h1>Productos</h1>
          <div class="a-search"><input type="search" aria-label="Buscar productos" placeholder="Buscar por nombre" data-enter="buscar"><span class="a-muted">Presiona Enter para buscar</span></div>
          <table class="a-table"><thead><tr><th>Producto</th><th>Precio</th><th>Stock</th></tr></thead>
          <tbody>${s.rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table>
          <p class="a-muted" data-testid="resultados">${s.rows.length} productos</p>
        </main>`
    },
    acts: {
      buscar(input, c) {
        const q = input.value.trim().toLowerCase();
        c.$('tbody').style.opacity = .35;
        c.later(800, () => {
          const rows = c.state.rows.filter(r => r[0].toLowerCase().includes(q));
          c.$('tbody').innerHTML = rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('');
          c.$('tbody').style.opacity = 1;
          c.$('[data-testid=resultados]').textContent = `${rows.length} producto${rows.length === 1 ? '' : 's'}`;
        });
      }
    }
  },

  // Avanzado: el código llega a un Mailpit de práctica
  recuperar: {
    title: p => (p === '/codigo' ? 'Ingresa el código' : p === '/listo' ? 'Contraseña actualizada' : 'Recuperar contraseña') + ' | Tienda Andes',
    // en la bandeja ya hay un correo viejo, de otra ejecución: su código venció
    state: () => ({ para: '', codigos: {}, n: 1, mails: [{ ID: 'viejo-1', to: 'burns@playlab.cl', code: '111111', at: '2026-12-01T09:00:00.000Z' }] }),
    routes: {
      '/recuperar': () => `
        <header class="a-top"><b>Tienda Andes</b></header>
        <main class="a-main narrow"><h1>Recuperar contraseña</h1>
          <form data-submit="enviar" class="a-form" onsubmit="return false">
            <label for="rc">Correo electrónico</label><input id="rc" type="email" autocomplete="off">
            <button type="submit" class="a-btn">Enviar código</button><p role="alert" class="a-err" hidden></p></form></main>`,
      '/codigo': s => `
        <header class="a-top"><b>Tienda Andes</b></header>
        <main class="a-main narrow"><h1>Ingresa el código</h1>
          <p class="a-muted">Enviamos un código de 6 dígitos a ${esc(s.para || 'tu correo')}.</p>
          <form data-submit="cambiar" class="a-form" onsubmit="return false">
            <label for="cod">Código</label><input id="cod" type="text" autocomplete="off">
            <label for="cl">Contraseña nueva</label><input id="cl" type="password">
            <button type="submit" class="a-btn">Cambiar contraseña</button><p role="alert" class="a-err" hidden></p></form></main>`,
      '/listo': () => `
        <header class="a-top"><b>Tienda Andes</b></header>
        <main class="a-main narrow"><h1>Todo listo</h1><p role="status" class="a-ok">Tu contraseña se actualizó</p></main>`
    },
    acts: {
      enviar(form, c) {
        const v = form.querySelector('#rc').value.trim(), err = c.$('[role=alert]'); err.hidden = true;
        if (!/^\S+@\S+\.\S+$/.test(v)) return c.later(200, () => { err.textContent = 'Ingresa un correo válido'; err.hidden = false; });
        const s = c.state, code = String(Math.floor(100000 + Math.random() * 900000));
        s.para = v; s.codigos[v] = code;
        c.later(2500, () => s.mails.unshift({ ID: 'msg-' + s.n++, to: v, code, at: new Date().toISOString() }));   // el correo tarda más que la página
        c.later(300, () => c.go('/codigo'));
      },
      cambiar(form, c) {
        const s = c.state, cod = form.querySelector('#cod').value.trim(), cl = form.querySelector('#cl').value, err = c.$('[role=alert]'); err.hidden = true;
        const m = s.mails.some(x => x.to === s.para && x.code === cod);
        const e = cod && cod === s.codigos[s.para] ? cl.length < 8 ? 'La contraseña debe tener al menos 8 caracteres' : '' : m ? 'El código venció. Usa el último que te enviamos' : 'Código incorrecto';
        c.later(300, () => { if (!e) return c.go('/listo'); err.textContent = e; err.hidden = false; });
      }
    },
    hosts: {
      'http://localhost:8025': (r, c) => {   // misma forma que la API de Mailpit
        const texto = m => `Hola:\n\nTu código para recuperar la contraseña es ${m.code}.\nVence en 10 minutos.\n\nPedido N° 2026-${m.ID}`;
        const fila = m => ({ ID: m.ID, From: { Name: 'Tienda Andes', Address: 'no-responder@tienda-andes.cl' }, To: [{ Name: '', Address: m.to }], Subject: 'Tu código de recuperación', Created: m.at, Snippet: texto(m).slice(0, 80) });
        const L = c.state.mails, lista = x => ({ status: 200, body: { total: L.length, messages_count: x.length, start: 0, messages: x.map(fila) } });
        if (r.method === 'DELETE' && r.path === '/api/v1/messages') { L.length = 0; return { status: 200, body: 'ok' }; }
        if (r.method !== 'GET') return { status: 404, body: 'Not found' };
        if (r.path === '/api/v1/messages') return lista(L);
        if (r.path === '/api/v1/search') {
          const q = (r.query.get('query') || '').trim(); if (!q) return { status: 400, body: 'Error: no search query' };
          const to = q.match(/(?:^|\s)to:"?([^"\s]+)"?/)?.[1], libre = q.replace(/(?:^|\s)to:"?[^"\s]+"?/, '').replace(/"/g, '').trim().toLowerCase();
          return lista(L.filter(m => (!to || m.to.includes(to)) && (!libre || (fila(m).Subject + ' ' + texto(m) + ' ' + m.to).toLowerCase().includes(libre.replace(/^subject:/, '')))));
        }
        const id = r.path.match(/^\/api\/v1\/message\/([\w-]+)$/)?.[1], m = id === 'latest' ? L[0] : L.find(x => x.ID === id);
        return m ? { status: 200, body: { ...fila(m), Text: texto(m), HTML: `<p>${texto(m).replace(/\n+/g, '</p><p>')}</p>` } } : { status: 404, body: 'Not found' };
      }
    }
  },

  // Avanzado: una página que pide sus datos a una API
  catalogo: {
    title: () => 'Catálogo | Mega Tech',
    state: () => ({ n: 4, items: [{ id: 1, nombre: 'Teclado mecánico RGB', precio: 59990, stock: 12 }, { id: 2, nombre: 'Mouse inalámbrico', precio: 14990, stock: 40 }, { id: 3, nombre: 'Monitor 24 pulgadas', precio: 129990, stock: 3 }] }),
    routes: {
      '/catalogo': () => `
        <header class="a-top"><b>Mega Tech</b></header>
        <main class="a-main"><h1>Catálogo</h1><div id="cat"><p role="status" class="a-wait"><span class="a-spin"></span>Cargando…</p></div></main>`
    },
    after(c) { if (c.path === '/catalogo') catalogoCarga(c); },
    acts: { reintentar(_, c) { c.$('#cat').innerHTML = '<p role="status" class="a-wait"><span class="a-spin"></span>Cargando…</p>'; catalogoCarga(c); } },
    api(r, c) {
      const s = c.state, id = r.path.match(/^\/api\/productos(?:\/(\d+))?$/); if (!id) return null;
      if (!id[1] && r.method === 'GET') return { status: 200, body: s.items };
      const p = s.items.find(x => x.id === +id[1]);
      if (r.method === 'GET') return p ? { status: 200, body: p } : { status: 404, body: { error: 'Producto no encontrado' } };
      if (r.headers.authorization !== 'Bearer token-qa') return { status: 401, body: { error: 'Falta el token o no es válido' } };
      if (!id[1] && r.method === 'POST') {
        const b = r.body || {};
        if (typeof b.nombre !== 'string' || !b.nombre.trim()) return { status: 400, body: { error: 'El nombre es obligatorio' } };
        if (typeof b.precio !== 'number' || b.precio <= 0) return { status: 400, body: { error: 'El precio debe ser mayor que 0' } };
        const x = { id: s.n++, nombre: b.nombre.trim(), precio: b.precio, stock: Number.isInteger(b.stock) ? b.stock : 0 }; s.items.push(x);
        return { status: 201, body: x };
      }
      if (r.method === 'DELETE') { if (!p) return { status: 404, body: { error: 'Producto no encontrado' } }; s.items.splice(s.items.indexOf(p), 1); return { status: 204 }; }
      return { status: 404, body: { error: 'No existe' } };
    }
  },

  tareas: {
    title: () => 'Mis tareas',
    state: () => ({ items: ['Preparar datos de prueba', 'Actualizar matriz de casos'] }),
    routes: {
      '/tareas': s => `
        <header class="a-top"><b>Tareas QA</b></header>
        <main class="a-main narrow">
          <h1>Mis tareas</h1>
          <form class="a-add" data-submit="agregar" onsubmit="return false">
            <input aria-label="Nueva tarea" placeholder="¿Qué necesitas hacer?"><button type="submit" class="a-btn">Agregar</button>
          </form>
          <ul class="a-todos">${s.items.map(t => `<li><input type="checkbox" aria-label="Completar ${esc(t)}"><span>${esc(t)}</span></li>`).join('')}</ul>
          <p data-testid="pendientes" class="a-muted">${s.items.length} pendientes</p>
        </main>`
    },
    acts: {
      agregar(form, c) {
        const inp = form.querySelector('input'), t = inp.value.trim();
        if (!t) return;
        inp.value = '';
        c.later(700, () => {
          c.state.items.push(t);
          c.$('.a-todos').insertAdjacentHTML('beforeend', `<li><input type="checkbox" aria-label="Completar ${esc(t)}"><span>${esc(t)}</span></li>`);
          tareasCount(c);
        });
      }
    },
    on: { change: (el, c) => { if (el.type === 'checkbox') { el.closest('li').classList.toggle('done', el.checked); tareasCount(c); } } }
  }
};

function tareasCount(c) {
  const n = c.$$('.a-todos input:not(:checked)').length;
  c.$('[data-testid=pendientes]').textContent = `${n} pendiente${n === 1 ? '' : 's'}`;
}

function catalogoCarga(c) {
  c.pide('GET', '/api/productos', r => {
    const box = c.$('#cat'); if (!box) return;
    if (r.status !== 200 || !Array.isArray(r.body)) box.innerHTML = '<p role="alert" class="a-err">No pudimos cargar el catálogo</p><p><button class="a-btn" data-act="reintentar">Reintentar</button></p>';
    else if (!r.body.length) box.innerHTML = '<p class="a-muted">Todavía no hay productos</p>';
    else box.innerHTML = `<table class="a-table"><thead><tr><th>Producto</th><th>Precio</th><th>Stock</th></tr></thead><tbody>${r.body.map(p => `<tr><td>${esc(p.nombre)}</td><td>${clp(p.precio)}</td><td>${p.stock === 0 ? 'Agotado' : esc(p.stock)}</td></tr>`).join('')}</tbody></table>`;
  });
}
