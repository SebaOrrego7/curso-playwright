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
