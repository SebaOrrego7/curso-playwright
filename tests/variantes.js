/* Regresión del simulador y de los requisitos de los ejercicios. Uso: python3 build.py && node tests/variantes.js
   - bien(): soluciones distintas a la de referencia que también deben aprobar.
   - mal(): código equivocado o verificaciones débiles que no deben aprobar.
   - comparación de localizadores con Playwright real sobre las mismas pantallas.
   - bucles sin fin, límite de tiempo y opción de detener.
   No usa la red. V=1 muestra todos los casos. */
const { chromium } = require('playwright');
const path = require('path');
const URL_CURSO = 'file://' + path.resolve(__dirname, '..', 'index.html');

/* ---------- casos: (sección, inicio del título, nombre, código completo o reemplazos sobre la solución, { frep: reemplazos por archivo }) ---------- */
const casos = [];
const caso = ok => (s, q, n, x, mas = {}) => casos.push({ s, q, n, ok, ...(typeof x === 'string' ? { code: x } : { rep: x }), ...mas });
const bien = caso(true), mal = caso(false);
const I = "import { test, expect } from '@playwright/test';\n";
const T = b => I + `test('x', async ({ page }) => {\n${b}\n});`;
const L = `await page.goto('/login');await page.getByLabel('Usuario').fill('standard_user');await page.getByLabel('Contraseña').fill('secret123');await page.getByRole('button',{name:'Ingresar'}).click();`;
const LB = L.replace('secret123', 'clave_mala');
{
  // S1
  const P='Automatiza tu primer';
  bien(1,P,'comillas dobles y sin ;',`import { test, expect } from "@playwright/test"\ntest("x", async ({ page }) => {\n  await page.goto("/login")\n  await page.getByLabel("Usuario").fill("standard_user")\n  await page.getByLabel("Contraseña").fill("secret123")\n  await page.getByRole("button", { name: "Ingresar" }).click()\n  await expect(page).toHaveURL(/inventario/)\n})`);
  bien(1,P,'URL completa',T(L+`await expect(page).toHaveURL('https://demo.qa-lab.cl/inventario');`));
  bien(1,P,'URL relativa',T(L+`await expect(page).toHaveURL('/inventario');`));
  bien(1,P,'URL regex $',T(L+`await expect(page).toHaveURL(/\\/inventario$/);`));
  mal(1,P,'toHaveURL con ** (en Playwright real también falla)',T(L+`await expect(page).toHaveURL('**/inventario');`));
  bien(1,P,'waitForURL glob + expect',T(L+`await page.waitForURL('**/inventario');await expect(page).toHaveURL(/inventario/);`));
  bien(1,P,'function en vez de flecha',I+`test('x', async function ({ page }) {${L}await expect(page).toHaveURL(/inventario/);});`);
  bien(1,P,'require',`const { test, expect } = require('@playwright/test');\ntest('x', async ({ page }) => {${L}await expect(page).toHaveURL(/inventario/);});`);
  bien(1,P,'import multilínea',`import {\n  test,\n  expect,\n} from '@playwright/test';\ntest('x', async ({ page }) => {${L}await expect(page).toHaveURL(/inventario/);});`);
  bien(1,P,'locator #u',T(`await page.goto('/login');await page.locator('#u').fill('standard_user');await page.locator('#p').fill('secret123');await page.locator('button[type=submit]').click();await expect(page).toHaveURL(/inventario/);`));
  mal(1,P,'Enter en vez de clic (el requisito pide clic)',T(L.replace(/\.getByRole.*/,`.getByLabel('Contraseña').press('Enter');`)+`await expect(page).toHaveURL(/inventario/);`));
  bien(1,P,'Promise.all',T(L.replace(/await page\.getByRole/,'await Promise.all([page.waitForURL(/inventario/),page.getByRole').replace('.click();','.click()]);')+`await expect(page).toHaveURL(/inventario/);`));
  bien(1,P,'pressSequentially',T(L.replace(/fill/g,'pressSequentially')+`await expect(page).toHaveURL(/inventario/);`));
  bien(1,P,'goto URL completa',T(L.replace("'/login'","'https://demo.qa-lab.cl/login'")+`await expect(page).toHaveURL(/inventario/);`));
  bien(1,P,'text= / has-text',T(L.replace("getByRole('button',{name:'Ingresar'})","locator('button:has-text(\"Ingresar\")')")+`await expect(page).toHaveURL(/inventario/);`));
  bien(1,P,'locator hasText opción',T(L.replace("getByRole('button',{name:'Ingresar'})","locator('button',{hasText:'Ingresar'})")+`await expect(page).toHaveURL(/inventario/);`));
  mal(1,P,'verifica URL /login (equivocada)',T(L+`await expect(page).toHaveURL(/login/);`));
  mal(1,P,'verifica URL /./',T(L+`await expect(page).toHaveURL(/./);`));
  mal(1,P,'sin await click',T(L.replace(/await page\.getByRole/,'page.getByRole')+`await expect(page).toHaveURL(/inventario/);`));
  mal(1,P,'sin expect',T(L));
  const Q='Automatiza el caso neg';
  bien(1,Q,'getByText visible',T(LB+`await expect(page.getByText('Usuario o contraseña incorrectos')).toBeVisible();await expect(page).toHaveURL(/login/);`));
  bien(1,Q,'getByText exact toHaveText',T(LB+`await expect(page.getByText('Usuario o contraseña incorrectos')).toHaveText('Usuario o contraseña incorrectos');await expect(page).toHaveURL('/login');`));
  mal(1,Q,'toContainText parcial',T(LB+`await expect(page.getByRole('alert')).toContainText('o');await expect(page).toHaveURL(/login/);`));
  mal(1,Q,'toContainText vacío',T(LB+`await expect(page.getByRole('alert')).toContainText('incorrectos');await expect(page).toHaveURL(/login/);`));
  const R='Valida un campo';
  mal(1,R,'toContainText parcial',T(`await page.goto('/login');await page.getByLabel('Contraseña').fill('secret123');await page.getByRole('button',{name:'Ingresar'}).click();await expect(page.getByRole('alert')).toContainText('usuario');await expect(page).toHaveURL(/login/);`));
  bien(1,R,'fill vacío explícito',T(`await page.goto('/login');await page.getByLabel('Usuario').fill('');await page.getByLabel('Contraseña').fill('secret123');await page.getByRole('button',{name:'Ingresar'}).click();await expect(page.getByRole('alert')).toHaveText('El usuario es obligatorio');await expect(page).toHaveURL(/login/);`));
  const V='Navega con';
  bien(1,V,'heading exact + getByText',[["getByRole('heading', { name: 'Tu carro' })","getByRole('heading', { name: 'Tu carro', exact: true, level: 1 })"]]);
  bien(1,V,'toHaveText título',[["await expect(page.getByRole('heading', { name: 'Tu carro' })).toBeVisible()","await expect(page.getByRole('heading')).toHaveText('Tu carro')"]]);
  bien(1,V,'URL /carro',[["/carro/","'/carro'"]]);
  mal(1,V,'getByText(Tu carro) ambiguo',[["getByRole('heading', { name: 'Tu carro' })","getByText('Tu carro')"]]);
  const F='Sesión completa';
  bien(1,F,'enlace vs botón',[["Cerrar sesión' }","Cerrar sesión', exact: true }"]]);
  mal(1,F,'no cierra sesión, goto login',[["await page.getByRole('button', { name: 'Cerrar sesión' }).click();","await page.goto('/login');"]]);
  mal(1,F,'clave correcta en 2º',[["Secret123","secret123"]]);
  // S2
  const C='Agrega un producto';
  bien(2,C,'has heading',[["{ hasText: 'Chaqueta polar' }","{ has: page.getByRole('heading', { name: 'Chaqueta polar' }) }"]]);
  bien(2,C,'variable distinta + botón Quitar visible',[["chaqueta","tarjeta"],["await expect(tarjeta.getByRole('button')).toHaveText('Quitar')","await expect(tarjeta.getByRole('button', { name: 'Quitar' })).toBeVisible()"]]);
  bien(2,C,"toHaveText('1') con getByText?",[["getByTestId('cart-count')","locator('[data-testid=cart-count]')"]]);
  bien(2,C,'locator li hasText',[["page.getByRole('listitem').filter({ hasText: 'Chaqueta polar' })","page.locator('li', { hasText: 'Chaqueta polar' })"]]);
  bien(2,C,'locator li + filter',[["getByRole('listitem')","locator('li')"]]);
  bien(2,C,'contador vía link',[["await expect(page.getByTestId('cart-count')).toHaveText('1')","await expect(page.getByRole('link', { name: 'Carro' })).toContainText('1')"]]);
  mal(2,C,'nth',[["page.getByRole('listitem').filter({ hasText: 'Chaqueta polar' })","page.getByRole('listitem').nth(1)"]]);
  mal(2,C,'getByRole listitem name (en Playwright real no encuentra nada)',[["page.getByRole('listitem').filter({ hasText: 'Chaqueta polar' })","page.getByRole('listitem', { name: 'Chaqueta polar' })"]]);
  mal(2,C,'getByRole listitem name regex',[["page.getByRole('listitem').filter({ hasText: 'Chaqueta polar' })","page.getByRole('listitem', { name: /Chaqueta/ })"]]);
  const G='Completa un form';
  bien(2,G,'roles textbox/combobox/checkbox',[["getByLabel('Nombre completo')","getByRole('textbox', { name: 'Nombre completo' })"],["getByLabel('Correo electrónico', { exact: true })","getByRole('textbox', { name: 'Correo electrónico', exact: true })"],["getByLabel('País')","getByRole('combobox', { name: 'País' })"],["getByLabel('Acepto los términos y condiciones')","getByRole('checkbox')"]]);
  bien(2,G,'regex ^Correo',[["getByLabel('Correo electrónico', { exact: true })","getByLabel(/^Correo/)"]]);
  bien(2,G,'selectOption us / label',[["selectOption('Estados Unidos')","selectOption({ label: 'Estados Unidos' })"]]);
  bien(2,G,'getByText visible',[["page.getByRole('status')).toHaveText('Cuenta creada para Tony Stark')","page.getByText('Cuenta creada para Tony Stark')).toBeVisible()"]]);
  mal(2,G,'setChecked (el requisito pide check())',[[".check()",".setChecked(true)"]]);
  mal(2,G,'verifica solo "Cuenta"',[["toHaveText('Cuenta creada para Tony Stark')","toContainText('Cuenta')"]]);
  const H='Completa una tarea';
  bien(2,H,'checkbox por nombre',[["matriz.getByRole('checkbox')","page.getByRole('checkbox', { name: 'Completar Actualizar matriz de casos' })"]]);
  bien(2,H,'click',[[".check()",".click()"]]);
  bien(2,H,'toBeChecked({checked:false})',[["not.toBeChecked()","toBeChecked({ checked: false })"]]);
  bien(2,H,'getByLabel',[["matriz.getByRole('checkbox')","page.getByLabel('Completar Actualizar matriz')"]]);
  mal(2,H,'marca ambas y desmarca',[["await matriz.getByRole('checkbox').check();",""]]);
  const E='Elimina un producto';
  bien(2,E,'getByText visible mochila',[["page.getByRole('listitem')).toContainText('Mochila urbana')","page.getByText('Mochila urbana')).toBeVisible()"]]);
  bien(2,E,'toHaveText regex',[["toContainText('Mochila urbana')","toHaveText(/Mochila urbana/)"]]);
  bien(2,E,'toContainText lista',[["toContainText('Mochila urbana')","toContainText(['Mochila urbana'])"]]);
  mal(2,E,'elimina mochila',[["producto('Botella térmica').getByRole('button', { name: 'Eliminar' })","producto('Mochila urbana').getByRole('button', { name: 'Eliminar' })"]]);
  const A='Arma un carro';
  bien(2,A,'toHaveText regex lista',[["toContainText(['Gorro de lana', 'Botella térmica'])","toHaveText([/Gorro de lana/, /Botella térmica/])"]]);
  bien(2,A,'toContainText regex lista',[["toContainText(['Gorro de lana', 'Botella térmica'])","toContainText([/Gorro de lana/, /Botella térmica/])"]]);
  bien(2,A,'Quitar visible',[["gorro.getByRole('button')).toHaveText('Quitar')","gorro.getByRole('button', { name: 'Quitar' })).toBeVisible()"]]);
  bien(2,A,'total por texto visible',[["page.getByTestId('total')).toHaveText('Total: $22.980')","page.getByText('Total: $22.980')).toBeVisible()"]]);
  mal(2,A,'orden inverso',[["['Gorro de lana', 'Botella térmica']","['Botella térmica', 'Gorro de lana']"]]);
}
{
  // S3
  const V='Verifica un pago';
  bien(3,V,'getByText',[["getByRole('heading', { name: 'Pago aprobado' })","getByText('Pago aprobado')"]]);
  bien(3,V,'boton string',[["{ name: /Pagar/ }","{ name: 'Pagar $45.990' }"]]);
  bien(3,V,'orden por texto visible',[["page.getByTestId('orden')).toContainText('48213')","page.getByText('48213')).toBeVisible()"]]);
  bien(3,V,'waitFor + expect',[["await expect(page.getByRole('heading', { name: 'Pago aprobado' })).toBeVisible();","await page.getByText('Pago aprobado').waitFor(); await expect(page.getByText('Pago aprobado')).toBeVisible();"]]);
  bien(3,V,'toHaveText completo',[["toContainText('48213')","toHaveText('N° de orden: 48213')"]]);
  bien(3,V,'regex con tilde',[["toContainText('48213')","toHaveText(/48213/)"]]);
  mal(3,V,'isVisible inmediato',[["await expect(page.getByRole('heading', { name: 'Pago aprobado' })).toBeVisible();","expect(await page.getByText('Pago aprobado').isVisible()).toBe(true);"]]);
  mal(3,V,'waitForTimeout',[["await expect(page.getByRole('h","await page.waitForTimeout(3000);await expect(page.getByRole('h"]]);
  const B='Prueba un busc';
  bien(3,B,'filas totales 3 incl. encabezado',[["page.getByRole('rowgroup').nth(1).getByRole('row')","page.getByRole('row')"],["toHaveCount(2)","toHaveCount(3)"],["filas.first()","filas.nth(1)"]]);
  bien(3,B,'locator tbody tr',[["page.getByRole('rowgroup').nth(1).getByRole('row')","page.locator('tbody tr')"]]);
  bien(3,B,'rowgroup last',[["nth(1)","last()"]]);
  bien(3,B,'filter has cell',[["page.getByRole('rowgroup').nth(1).getByRole('row')","page.getByRole('row').filter({ has: page.getByRole('cell') })"]]);
  bien(3,B,'hasNotText encabezado',[["page.getByRole('rowgroup').nth(1).getByRole('row')","page.getByRole('row').filter({ hasNotText: 'Precio' })"]]);
  bien(3,B,'getByPlaceholder',[["getByRole('searchbox', { name: 'Buscar productos' })","getByPlaceholder('Buscar por nombre')"]]);
  bien(3,B,'getByLabel',[["getByRole('searchbox', { name: 'Buscar productos' })","getByLabel('Buscar productos')"]]);
  bien(3,B,'keyboard.press',[["await buscador.press('Enter')","await page.keyboard.press('Enter')"]]);
  mal(3,B,'solo filas Teclado',[["page.getByRole('rowgroup').nth(1).getByRole('row')","page.getByRole('row').filter({ hasText: 'Teclado' })"]]);
  mal(3,B,'sin Enter',[["await buscador.press('Enter');",""]]);
  const N='Prueba un caso neg';
  bien(3,N,'not.toBeVisible texto',[["page.getByRole('status')).toBeHidden()","page.getByText('Cuenta creada')).not.toBeVisible()"]]);
  bien(3,N,'toHaveCount(0)',[["page.getByRole('status')).toBeHidden()","page.getByRole('status')).toHaveCount(0)"]]);
  bien(3,N,'error getByText visible',[["page.getByRole('alert')).toHaveText('Los correos no coinciden')","page.getByText('Los correos no coinciden')).toBeVisible()"]]);
  mal(3,N,'verifica texto inventado oculto',[["page.getByRole('status')).toBeHidden()","page.getByText('status zzz')).toBeHidden()"]]);
  mal(3,N,'toContainText parcial',[["toHaveText('Los correos no coinciden')","toContainText('L')"]]);
  const E='Verifica los estados';
  bien(3,E,'getByText procesando',[["page.getByRole('status')).toHaveText('Procesando pago…')","page.getByText('Procesando pago')).toBeVisible()"],["page.getByRole('status')).toBeHidden()","page.getByText('Procesando pago')).not.toBeVisible()"]]);
  bien(3,E,'not.toBeEnabled',[["toBeDisabled()","not.toBeEnabled()"]]);
  const U='Una compra';
  bien(3,U,'getByText gracias',[["page.getByRole('status')).toHaveText('¡Gracias por tu compra!')","page.getByText('¡Gracias por tu compra!')).toBeVisible()"]]);
  bien(3,U,'not.toBeVisible',[["toBeHidden()","not.toBeVisible()"]]);
  bien(3,U,'lista vacía: getByRole list hidden',[["page.getByRole('listitem')).toHaveCount(0)","page.getByRole('list')).toHaveCount(0)"]]);
  bien(3,U,'productos por nombre ocultos',[["await expect(page.getByRole('listitem')).toHaveCount(0);","await expect(page.getByText('Chaqueta polar')).toBeHidden();await expect(page.getByText('Gorro de lana')).toBeHidden();"]]);
  mal(3,U,'lista verificada antes',[["await finalizar.click();",""]]);
  // S4
  const P='Construye un Page';
  bien(4,P,'function hooks',[["async ({ page }) => {","async function ({ page }) {"]]);
  bien(4,P,'pw metodo flecha en clase',[["async iniciarSesion(usuario, clave) {","iniciarSesion = async (usuario, clave) => {"]]);
  bien(4,P,'const p; new LoginPage( page )',[["const login","let lp"],["login.","lp."]]);
  bien(4,P,'beforeEach con título',[["test.beforeEach(","test.beforeEach('login', "]]);
  bien(4,P,'aserción sin toHaveURL en hook',[["    await expect(page).toHaveURL(/inventario/);\n",""]]);
  mal(4,P,'login sin usar clase',[["const login = new LoginPage(page);\n    await login.abrir();\n    await login.iniciarSesion('standard_user', 'secret123');","await page.goto('/inventario');"]]);
  const Q='Escribe varios';
  bien(4,Q,'URL completa',[["goto('/productos')","goto('https://demo.qa-lab.cl/productos')"]]);
  bien(4,Q,'0 filas toBeEmpty no (usa count)',[["toHaveCount(0)","toHaveCount(0)"]]);
  bien(4,Q,'filas con header 2 y 1',[["page.getByRole('rowgroup').nth(1).getByRole('row')","page.getByRole('row').filter({ has: page.getByRole('cell') })"]]);
  bien(4,Q,'toContainText',[["toHaveText(","toContainText("]]);
  bien(4,Q,'regex',[["toHaveText('1 producto')","toHaveText(/^1 producto$/)"]]);
  bien(4,Q,'const URL en variable',[["goto('/productos')","goto(RUTA)"],["test.describe('Buscador de productos'","const RUTA = '/productos';\ntest.describe('Buscador de productos'"]]);
  mal(4,Q,'toContainText(1 producto) y consulta que da más',[["fill('mouse')","fill('teclado')"]]);
  const I='Crea un Page';
  bien(4,I,'bucle for con agregar',[["  await inventario.agregar('Mochila urbana');\n  await inventario.agregar('Gorro de lana');","  for (const n of ['Mochila urbana', 'Gorro de lana']) await inventario.agregar(n);"]]);
  bien(4,I,'contador getter->no',[["this.contador = page.getByTestId('cart-count');","this.contador = this.page.getByTestId('cart-count');"]]);
  bien(4,I,'agregar(nombre: extra default)',[["async agregar(nombre)","async agregar(producto)"],["hasText: nombre","hasText: producto"]]);
  bien(4,I,'agregar = async',[["async agregar(nombre) {","agregar = async (nombre) => {"]]);
  const D='Genera varios';
  bien(4,D,'forEach',[["for (const caso of casos) {","casos.forEach((caso) => {"],["  });\n}","  });\n});"]]);
  bien(4,D,'arrays desestructurados',[["for (const caso of casos) {","for (const { usuario, clave, mensaje } of casos) {const caso={usuario,clave,mensaje};"]]);
  mal(4,D,'título repetido',[["login inválido: ${caso.mensaje}","login inválido"]]);
  const S='Una suite';
  bien(4,S,'function',[["async ({ page }) => {","async function ({ page }) {"]]);
  bien(4,S,'pages en let del describe',[["test.describe('Compras', () => {","test.describe('Compras', () => {\n let login;"],["await new LoginPage(page).ingresar(","login = new LoginPage(page); await login.ingresar("]]);
  bien(4,S,'gracias visible',[["expect(carro.mensaje).toHaveText('¡Gracias por tu compra!')","expect(page.getByText('¡Gracias por tu compra!')).toBeVisible()"]]);
  bien(4,S,'comentario con expect( en clase',[["async finalizar() {","// aquí no va expect()\n  async finalizar() {"]]);
  mal(4,S,'expect en clase',[["async finalizar() {","async finalizar() { await expect(this.page).toHaveURL(/carro/);"]]);
  // S5
  const X='Corrige un test';
  bien(5,X,'placeholder',[["getByLabel('Nueva tarea')","getByPlaceholder('¿Qué necesitas hacer?')"]]);
  bien(5,X,'getByText tarea',[["page.getByRole('listitem').filter({ hasText: 'Revisar casos de regresión' })","page.getByText('Revisar casos de regresión')"]]);
  bien(5,X,'lista completa',[["await expect(page.getByRole('listitem').filter({ hasText: 'Revisar casos de regresión' })).toBeVisible();","await expect(page.getByRole('listitem')).toHaveText(['Preparar datos de prueba','Actualizar matriz de casos','Revisar casos de regresión']);"]]);
  bien(5,X,'textbox',[["getByLabel('Nueva tarea')","getByRole('textbox')"]]);
  bien(5,X,'Enter',[["await page.getByRole('button', { name: 'Agregar' }).click()","await page.getByLabel('Nueva tarea').press('Enter')"]]);
  bien(5,X,'contador por texto visible',[["page.getByTestId('pendientes')).toHaveText('3 pendientes')","page.getByText('3 pendientes')).toBeVisible()"]]);
  bien(5,X,'tarea en filter toHaveCount(1)',[["'Revisar casos de regresión' })).toBeVisible()","'Revisar casos de regresión' })).toHaveCount(1)"]]);
  const Y='Corrige un formulario';
  bien(5,Y,'getByText + toHaveText',[["getByRole('status')","getByText('Cuenta creada')"]]);
  bien(5,Y,'Confirmar correo',[["'Confirmar correo electrónico'","'Confirmar correo'"]]);
  bien(5,Y,'toHaveText exact regex',[["toHaveText('Cuenta creada para Ippo Makunouchi')","toHaveText(/^Cuenta creada para Ippo Makunouchi$/)"]]);
  const Z='Convierte un plan';
  bien(5,Z,'goto en cada test',[["  test.beforeEach(async ({ page }) => {\n    await page.goto('/productos');\n  });\n",""],["async ({ page }) => {\n    await page.getByRole('searchbox').fill","async ({ page }) => {\n    await page.goto('/productos'); await page.getByRole('searchbox').fill"]]);
  bien(5,Z,'filas con encabezado: toHaveCount(1) y (2)',[["page.getByRole('rowgroup').nth(1).getByRole('row')","page.getByRole('row')"],["toHaveCount(1)","toHaveCount(2)"],["toHaveCount(0)","toHaveCount(1)"],["expect(filas(page)).toContainText","expect(filas(page).nth(1)).toContainText"]]);
  bien(5,Z,'toContainText resultados',[["toHaveText(","toContainText("]]);
  const W='Haz de healer';
  bien(5,W,'regex ^Productos$',[["{ name: 'Productos', exact: true }","{ name: /^Productos$/ }"]]);
  bien(5,W,'toHaveText(Productos)',[["getByRole('heading', { name: 'Productos', exact: true })).toBeVisible()","getByRole('heading', { level: 1 })).toHaveText('Productos')"]]);
  mal(5,W,'contador debilitado',[["toHaveText('1')","toBeVisible()"]]);
  mal(5,W,'título debilitado',[["getByRole('heading', { name: 'Productos', exact: true })).toBeVisible()","getByRole('heading', { level: 1 })).toBeVisible()"]]);
  mal(5,W,"título sin exact (pide 'exacto')",[[", exact: true",""]]);
  const R='Revisa y corrige';
  bien(5,R,'getByText',[["getByRole('heading', { name: 'Pago aprobado' })","getByText('Pago aprobado')"]]);
  // S6
  const f1='Escribe el feature',f2='Escribe los step',f3='Automatiza la compra';
  const FE="login.feature";
  bien(6,f1,'español',null,{frep:[[FE,'Feature: Inicio','# language: es\nCaracterística: Inicio'],[FE,'Scenario Outline:','Esquema del escenario:'],[FE,'Scenario:','Escenario:'],[FE,'Given que','Dado que'],[FE,'When','Cuando'],[FE,'Then','Entonces'],[FE,'Examples','Ejemplos']]});
  bien(6,f1,'Example + And + tags + descripción',null,{frep:[[FE,'Scenario:','@smoke\n  Example:'],[FE,'Then veo el mensaje','And veo el mensaje'],[FE,'Feature: Inicio de sesión','@login\nFeature: Inicio de sesión\n  Como usuario quiero entrar']]});
  bien(6,f1,'Examples con titulo',null,{frep:[[FE,'Examples:','Examples: errores']]});
  bien(6,f1,'Background',null,{frep:[[FE,"  Scenario: Login exitoso\n    Given que estoy en la página de login","  Background:\n    Given que estoy en la página de login\n\n  Scenario: Login exitoso"],[FE,"inválidos\n    Given que estoy en la página de login","inválidos"]]});
  bien(6,f1,'comillas simples',null,{frep:[[FE,'"','\'']]});
  bien(6,f1,'Outline con 1er escenario Then mensaje',null,{frep:[[FE,'Scenario Outline','Scenario Template']]});
  mal(6,f1,'frase distinta',null,{frep:[[FE,'veo el inventario','entro al inventario']]});
  mal(6,f1,'mezcla idioma',null,{frep:[[FE,'When','Cuando']]});
  const ST='carro.steps.js';
  bien(6,f2,'comillas dobles y sin ;',null,{frep:[[ST,"'",'"'],[ST,';\n','\n']]});
  bien(6,f2,'nombres distintos',null,{frep:[[ST,'producto','nombreProducto'],[ST,'usuario','u']]});
  bien(6,f2,'comentario con agrego',null,{frep:[[ST,"When('agrego","// step de agrego al carro\nWhen('agrego"]]});
  bien(6,f2,'variable agregoX',null,{frep:[[ST,"(producto)","(agregado)"]]});
  bien(6,f2,'import ES',null,{frep:[[ST,"const { Given, When, Then } = require('@cucumber/cucumber')","import { Given, When, Then } from '@cucumber/cucumber'"]]});
  bien(6,f2,'function sin espacio',null,{frep:[[ST,'async function (','async function(']]});
  bien(6,f2,'{int} no: string',null,{frep:[[ST,"'el total es {string}'","'el total es {string}'"]]});
  mal(6,f2,'flechas',null,{frep:[[ST,'async function (producto) {','async (producto) => {']]});
  mal(6,f2,'sin await',null,{frep:[[ST,'await expect(this.carro.total)','expect(this.carro.total)']]});
  mal(6,f2,'total parcial',null,{frep:[[ST,'toHaveText(texto)','toContainText("Total")']]});
  const WD='world.js';
  bien(6,f3,'page local en Before',null,{frep:[[WD,"this.page = await this.browser.newPage();","const page = await this.browser.newPage();\n  this.page = page;"],[WD,"(this.page)","(page)"]]});
  bien(6,f3,'newContext',null,{frep:[[WD,"this.page = await this.browser.newPage();","this.context = await this.browser.newContext();\n  this.page = await this.context.newPage();"]]});
  bien(6,f3,'module.exports multilínea',null,{frep:[['CarroPage.js',"module.exports = { CarroPage };","module.exports = {\n  CarroPage,\n};"]]});
  bien(6,f3,'module.exports = Clase',null,{frep:[['CarroPage.js',"module.exports = { CarroPage };","module.exports = CarroPage;"]]});
  bien(6,f3,'export class',null,{frep:[['CarroPage.js',"module.exports = { CarroPage };",""],['CarroPage.js',"class CarroPage","export class CarroPage"]]});
  bien(6,f3,'gracias toBeVisible desde page',null,{frep:[['CarroPage.js',"this.mensaje = page.getByRole('status');","this.gracias = page.getByText('¡Gracias por tu compra!');"],['compra.steps.js',"toHaveText(mensaje)","toBeVisible()"],['compra.steps.js',"this.carro.mensaje","this.carro.gracias"]]});
  bien(6,f3,'cierra page y browser',null,{frep:[[WD,"await this.browser.close();","await this.page.close();\n  await this.browser.close();"]]});
  bien(6,f3,'After con flecha? (mal en cucumber)',null,{frep:[[WD,"After(async function () {","After(async function (scenario) {\n  if (scenario.result.status === 'FAILED') await this.page.screenshot({ path: 'x.png' });"]]});
  bien(6,f3,'BeforeAll browser compartido',null,{frep:[[WD,"Before(async function () {\n  this.browser = await chromium.launch();","let browser;\nBeforeAll(async function () { browser = await chromium.launch(); });\nBefore(async function () {\n  this.browser = browser;"],[WD,'World, Before,','World, BeforeAll, Before,']]});
  bien(6,f3,'Ids en 2 features: And en vez de When 2',null,{frep:[['compra.feature','When finalizo','And finalizo']]});
  mal(6,f3,'expect en page',null,{frep:[['CarroPage.js',"async finalizar() {","async finalizar() { await expect(this.total).toBeVisible();"]]});
}
// aserciones débiles, negaciones y orden
{
  const P = 'Automatiza tu primer', Q = 'Automatiza el caso neg', F = 'Sesión completa';
  const U = `await expect(page).toHaveURL(/login/);`, MSG = 'Usuario o contraseña incorrectos';
  mal(1, P, 'not.toHaveURL(/login/)', T(L + `await expect(page).not.toHaveURL(/login/);`));
  bien(1, P, 'toHaveURL con función', T(L + `await expect(page).toHaveURL(u => u.pathname === '/inventario');`));
  bien(1, P, 'contraseña con rol textbox', T(L.replace("getByLabel('Contraseña')", "getByRole('textbox', { name: 'Contraseña' })") + `await expect(page).toHaveURL(/inventario/);`));
  bien(1, P, 'fill sobre la etiqueta', T(L.replace("getByLabel('Contraseña')", "getByText('Contraseña', { exact: true })") + `await expect(page).toHaveURL(/inventario/);`));
  bien(1, P, 'import y test en la misma línea, con comentario', I.trim() + ` // listo\ntest('x', async ({ page }) => {${L}await expect(page).toHaveURL(/inventario/);}); // fin`);
  mal(1, Q, 'solo toBeVisible en el alert', T(LB + `await expect(page.getByRole('alert')).toBeVisible();` + U));
  mal(1, Q, 'regex parcial', T(LB + `await expect(page.getByRole('alert')).toHaveText(/incorrectos/);` + U));
  mal(1, Q, 'getByText parcial', T(LB + `await expect(page.getByText('incorrectos')).toBeVisible();` + U));
  bien(1, Q, 'regex completa', T(LB + `await expect(page.getByRole('alert')).toHaveText(/^${MSG}$/);` + U));
  bien(1, Q, 'filter + toHaveCount(1)', T(LB + `await expect(page.getByRole('alert').filter({ hasText: '${MSG}' })).toHaveCount(1);` + U));
  mal(1, Q, 'URL /./', T(LB + `await expect(page.getByRole('alert')).toHaveText('${MSG}');await expect(page).toHaveURL(/./);`));
  mal(1, F, 'URL /login verificada solo antes de cerrar sesión', [["  await expect(page).toHaveURL(/login/);\n", ''], ["await page.goto('/login');", "await page.goto('/login'); await expect(page).toHaveURL(/login/);"]]);
  mal(2, 'Elimina un producto', 'toHaveCount(1) filtrando por nombre', [["expect(page.getByRole('listitem')).toHaveCount(1)", "expect(producto('Mochila urbana')).toHaveCount(1)"], ["expect(page.getByRole('listitem')).toContainText", "expect(producto('Mochila urbana')).toContainText"]]);
  mal(2, 'Agrega un producto', 'contador solo visible', [["toHaveText('1')", 'toBeVisible()']]);
  mal(3, 'Prueba un busc', 'mira una fila que no es la primera', [["filas.first()", "filas.filter({ hasText: 'Teclado mecánico' })"]]);
  bien(3, 'Prueba un busc', 'selectores encadenados con >>', [["page.getByRole('rowgroup').nth(1).getByRole('row')", "page.locator('tbody >> tr')"]]);
  bien(3, 'Prueba un busc', 'keyboard.type y keyboard.press', [["await buscador.fill('teclado');", "await buscador.pressSequentially('tecl'); await page.keyboard.type('ado');"], ["buscador.press('Enter')", "page.keyboard.press('Enter')"]]);
  mal(3, 'Verifica los estados', 'mensaje oculto verificado antes de pagar', [["  await expect(page.getByRole('status')).toBeHidden();\n", ''], ['  await pagar.click();', "  await expect(page.getByRole('status')).toBeHidden();\n  await pagar.click();"]]);
  mal(3, 'Una compra', 'solo comprueba uno de los dos productos', [["expect(page.getByRole('listitem')).toHaveCount(0)", "expect(page.getByText('Chaqueta polar')).toBeHidden()"]]);
  mal(3, 'Una compra', 'comprueba un producto que nunca estuvo', [["expect(page.getByRole('listitem')).toHaveCount(0)", "expect(page.getByText('Botella térmica')).toBeHidden()"]]);
  mal(3, 'Prueba un caso neg', '.not sobre un elemento que no existe', [["page.getByRole('status')).toBeHidden()", "page.getByText('zzz')).not.toHaveText('Cuenta creada')"]]);
  mal(4, 'Escribe varios', 'abre la página dentro de los tests', [["  test.beforeEach(async ({ page }) => {\n    await page.goto('/productos');\n  });\n", ''], ["async ({ page }) => {\n    const buscador", "async ({ page }) => {\n    await page.goto('/productos');\n    const buscador"]]);
  mal(4, 'Crea un Page', 'agrega uno de los productos sin la clase', [["await inventario.agregar('Gorro de lana');", "await page.getByRole('listitem').filter({ hasText: 'Gorro de lana' }).getByRole('button').click();"]]);
  mal(4, 'Una suite', 'expect dentro de una clase, con comentario', [['async finalizar() {', "// sin expect\n  async finalizar() { await expect(this.total).toBeVisible();"]]);
  mal(5, 'Convierte un plan', '0 filas filtrando por texto', [["expect(filas(page)).toHaveCount(0)", "expect(page.getByRole('row').filter({ hasText: 'tablet' })).toHaveCount(0)"]]);
  mal(5, 'Corrige un test', 'verifica una tarea que ya existía', [["filter({ hasText: 'Revisar casos de regresión' })", "filter({ hasText: 'Preparar datos de prueba' })"]]);
  mal(5, 'Corrige un formulario', 'toContainText parcial', [["toHaveText('Cuenta creada para Ippo Makunouchi')", "toContainText('Cuenta creada')"]]);
  bien(6, 'Automatiza la compra', 'require con comentario al final', null, { frep: [['compra.steps.js', "require('@playwright/test');", "require('@playwright/test'); // aserciones"]] });
  mal(6, 'Automatiza la compra', 'step que no recibe el valor capturado', null, { frep: [['compra.steps.js', 'async function (producto) {\n  await this.inventario.agregar(producto)', "async function () {\n  await this.inventario.agregar('Mochila urbana')"]] });
  mal(6, 'Automatiza la compra', 'falta crear una page en el Before', null, { frep: [['world.js', 'this.carro = new CarroPage(this.page);', '']] });
}

/* ---------- localizadores: el simulador debe encontrar lo mismo que Playwright real ---------- */
const LOCALIZADORES = `getByRole('listitem',{name:'Mochila urbana'})|getByRole('listitem',{name:/Mochila/})|getByRole('listitem')|getByRole('list')|getByRole('link',{name:'Carro'})|getByRole('link',{name:'Carro',exact:true})|getByText('Carro')|getByText('Carro',{exact:true})|getByRole('heading',{name:'inventario'})|getByRole('heading',{level:3})|getByText('Agregar al carro')|getByRole('button',{name:'Agregar al carro'})|getByTestId('cart-count')|getByText('Usuario')|getByLabel('Usuario')|getByLabel('Contraseña')|getByRole('textbox')|getByRole('textbox',{name:'contraseña'})|getByRole('alert')|getByRole('status')|getByText('Procesando')|getByText('Pago aprobado')|getByRole('row')|getByRole('row',{name:'Teclado'})|getByRole('row',{name:'Monitor 24 pulgadas $129.990 3'})|getByRole('cell',{name:'12',exact:true})|getByRole('columnheader')|getByRole('rowgroup')|getByRole('searchbox')|getByPlaceholder('buscar')|getByLabel('Buscar')|getByRole('checkbox',{name:'Actualizar'})|getByRole('checkbox',{checked:false})|getByRole('option',{name:'Chile'})|getByText('Chile')|getByLabel('correo electrónico')|getByLabel('Correo electrónico',{exact:true})|getByText('Total',{exact:true})|getByRole('paragraph')|getByRole('banner')|locator('li').filter({hasText:'botella'})|locator('li',{hasText:'Botella'})|locator('button',{hasText:'Mochila'})|locator('button:has-text("agregar")')|locator('button:text-is("Agregar al carro")')|locator('text="Inventario"')|locator('ul >> text=Mochila')|locator('p:visible')|locator('li:has-text("gorro"), h1')`.split('|');

/* ---------- bucles, tiempos y detener: [nombre, código, opciones, resultado esperado] ---------- */
const V = `test('x', async ({ page }) => {\n`, cierra = '\n});\n';
const SEGUNDO = `test('segundo', async ({ page }) => {${L}await expect(page).toHaveURL(/inventario/);});`;
const FEATURE = [{ name: 'a.feature', code: 'Feature: A\n  Scenario: a\n    Given uno "x"' }, { name: 'w.js', code: "const { Before } = require('@cucumber/cucumber');\nBefore(async function () { this.page = await (await chromium.launch()).newPage(); });" }];
const step = cuerpo => [...FEATURE, { name: 's.js', code: `const { Given } = require('@cucumber/cucumber');\nGiven('uno {string}', async function (a) { ${cuerpo} });` }];
// código válido con apariencia engañosa: debe dar lo mismo que ejecutado sin el simulador
const RARO = `const s = 'while(true){}', t = \`for(;;){ \${[1, 2].map(x => { let k = 0; while (k < x) k++; return \`w\${k}\`; }).join('/')} while(1)}\`;
const re = /while\\(\\/[/)]/g; // while(true){
/* for(;;) */ let n = 0; do n++; while (n < 3)
for (let i = 0, j = 9; i < j; i++) n++;
for (const { a = 1 } of [{}, { a: 2 }]) n += a;
for (const k in { a: 1, b: 2 }) n++;
let i = 10; while (i--) if (i / 2 > 1 && 4 / 2) continue; else break;
for (let q = 0; ;) { if (q++ > 3) break; }
for (let q = 0; /* nada */ ; q++) { if (q > 3) break; }
for await (const z of [1, 2]) n += z;
const o = { while: 1, for() { return 2; } }; n += o.while + o.for();
fuera: while (true) { while (true) break fuera; }
while (n < 50 // comentario )
) n++;
let c = 0; do { c++; } while (c < 2);
for (var x of [1]); while (c-- > 0);
if (n) /while\\(/.test(s); let m = n++ / 2; m = m / 2;`;
const TIEMPOS = [
  ['while(true)', V + 'while (true) {}' + cierra, {}, { ok: [false], msg: /Bucle sin fin/, ms: 4000 }],
  ['for(;;)', V + 'for (;;);' + cierra, {}, { ok: [false], msg: /Bucle sin fin/, ms: 4000 }],
  ['do-while', V + 'let i = 0; do i++; while (true)' + cierra, {}, { ok: [false], msg: /Bucle sin fin/, ms: 4000 }],
  ['while con await que no espera', V + 'while (true) await null;' + cierra, {}, { ok: [false], msg: /Bucle sin fin/, ms: 4000 }],
  ['bucle atrapado en try/catch', V + 'try { while (true) {} } catch {}' + cierra, {}, { ok: [false], msg: /Bucle sin fin/, ms: 4000 }],
  ['bucle fuera de un test', 'while (true) {}\n' + SEGUNDO, {}, { ok: [], msg: /Bucle sin fin/, ms: 4000 }],
  ['después de un bucle, el test siguiente corre bien', V + 'while (true) {}' + cierra + SEGUNDO, {}, { ok: [false, true], ms: 6000 }],
  ['while con isVisible que sí termina', V + L + "while (!(await page.getByRole('heading', { name: 'Inventario' }).isVisible())) {}\nawait expect(page).toHaveURL(/inventario/);" + cierra, { delay: 170 }, { ok: [true], ms: 8000 }],
  ['while con isVisible que nunca termina', V + "await page.goto('/login'); while (!(await page.getByText('zzz').isVisible())) {}" + cierra, { delay: 170 }, { ok: [false], msg: /30 segundos/, ms: 15000 }],
  ['while con clic que nunca termina', V + "await page.goto('/login'); while (true) { try { await page.getByRole('button').click(); } catch {} }" + cierra, {}, { ok: [false], msg: /30 segundos/, ms: 15000 }],
  ['while con setTimeout, límite de 2 s', V + 'test.setTimeout(2000); while (true) await new Promise(r => setTimeout(r, 50));' + cierra, {}, { ok: [false], msg: /2 segundos/, ms: 5000 }],
  ['un clic imposible espera los 30 s del test', V + "await page.goto('/login'); await page.getByText('zzz').click();" + cierra, {}, { ok: [false], msg: /Timeout 30000ms/, ms: 3000 }],
  ['setTimeout propio hace avanzar la app', V + L + "await new Promise(r => setTimeout(r, 900)); expect(page.url()).toContain('inventario');" + cierra, {}, { ok: [true], ms: 5000 }],
  ['detener en medio de los pasos', V + "await page.goto('/login');" + "await page.getByLabel('Usuario').fill('x');".repeat(40) + cierra + SEGUNDO, { delay: 170, abort: 800 }, { ok: [false], msg: /Detuviste/, ms: 2500 }],
  ['detener una promesa eterna', V + 'await new Promise(() => {});' + cierra, { abort: 300 }, { ok: [false], msg: /Detuviste/, ms: 2000 }],
  ['señal ya detenida', SEGUNDO, { abort: -1 }, { ok: [], msg: /Detuviste/, ms: 1000 }],
  ['step con while(true)', '', { bdd: step('while (true) {}') }, { ok: [false], msg: /Bucle sin fin/, ms: 4000 }],
  ['step que pasa los 5 s de Cucumber', '', { bdd: step('await this.page.waitForTimeout(6000);') }, { ok: [false], msg: /5 segundos/, ms: 3000 }],
  ['detener un step', '', { bdd: step('await new Promise(() => {});'), abort: 300 }, { ok: [false], msg: /Detuviste/, ms: 2000 }],
];

/* ---------- ejecución ---------- */
(async () => {
  let fallas = 0, total = 0;
  const anota = (ok, texto) => { total++; if (!ok) fallas++; if (!ok || process.env.V) console.log(ok ? 'ok   ' : 'FALLA', texto); };
  const abrir = async () => {
    const b = await chromium.launch(), p = await b.newPage();
    p.on('pageerror', e => anota(false, 'error de página: ' + e.message));
    await p.goto(URL_CURSO); return [b, p];
  };

  const variantes = async (p, lista) => {
    for (const k of lista) {
      const r = await p.evaluate(async k => {
        const hallados = SECTIONS.find(s => s.id === k.s).quiz.filter(x => x.type === 'code' && x.q.startsWith(k.q));
        if (hallados.length !== 1) return { roto: 'el título no identifica un ejercicio' };
        const q = hallados[0], root = document.body.appendChild(document.createElement('div'));
        const cambia = (texto, pares) => (pares || []).reduce((t, [a, b]) => { if (!t.includes(a)) throw new Error('no está en la solución: ' + a); return t.split(a).join(b); }, texto);
        try {
          const r = q.files ? await Engine.executeBdd(q.files.map(f => ({ name: f.name, code: cambia(f.sol, (k.frep || []).filter(x => x[0] === f.name).map(x => x.slice(1))) })), APPS[q.app], root, null, { delay: 0 })
            : await Engine.execute(k.code ?? cambia(q.sol, k.rep), APPS[q.app], root, null, { delay: 0 });
          const pasa = Engine.H.allOk(r), faltan = q.reqs.filter(x => { try { return !x.f(r, Engine.H, q); } catch { return true; } }).map(x => x.t);
          return { ok: pasa && !faltan.length, det: pasa ? 'requisitos sin cumplir: ' + faltan.join(' / ') : r.error || r.tests.map(t => t.error).filter(Boolean).join(' | ') };
        } catch (e) { return { roto: e.message }; } finally { root.remove(); }
      }, k);
      anota(!r.roto && r.ok === k.ok, `S${k.s} [${k.q}] ${k.n}: ${r.roto ? 'CASO ROTO, ' + r.roto : k.ok ? 'debería aprobar. ' + r.det : 'no debería aprobar'}`);
    }
  };

  const localizadores = async p => {
    const pantallas = await p.evaluate(() => Object.entries(APPS).flatMap(([a, d]) => Object.keys(d.routes).map(r => {
      const st = d.state ? d.state() : {}; if (st.cart) st.cart = r === '/carro' ? ['mochila', 'botella'] : [];
      return { a, r, st, html: d.routes[r](st) };
    })));
    const real = await p.context().browser().newPage();
    for (const x of pantallas) {
      await real.setContent('<div id="root">' + x.html + '</div>');
      const sim = await p.evaluate(async ([x, ls]) => {
        const root = document.body.appendChild(document.createElement('div')); globalThis.cuentas = [];
        await Engine.execute(`test('x', async ({ page }) => { await page.goto('${x.r}'); for (const f of [${ls.map(l => 'p => p.' + l).join(',')}]) cuentas.push(await f(page).count()); });`, { ...APPS[x.a], state: () => x.st }, root, null, { delay: 0 });
        root.remove(); return cuentas;
      }, [x, LOCALIZADORES]);
      for (const [i, l] of LOCALIZADORES.entries()) { const n = await new Function('p', 'return p.' + l)(real).count(); anota(n === sim[i], `${x.a}${x.r} ${l}: Playwright encuentra ${n} y el simulador ${sim[i]}`); }
    }
    await real.close();
  };

  const tiempos = async p => {
    for (const [n, code, o, quiero] of TIEMPOS) {
      const r = await Promise.race([p.evaluate(async ([code, o]) => {
        const root = document.body.appendChild(document.createElement('div')), ac = new AbortController(), t0 = performance.now();
        if (o.abort < 0) ac.abort(); else if (o.abort) setTimeout(() => ac.abort(), o.abort);
        const op = { delay: o.delay || 0, signal: ac.signal };
        const r = o.bdd ? await Engine.executeBdd(o.bdd, APPS.tienda, root, null, op) : await Engine.execute(code, APPS.tienda, root, null, op);
        root.remove(); return { ms: Math.round(performance.now() - t0), ok: r.tests.map(t => t.ok), msg: [r.error, ...r.tests.map(t => t.error)].join(' | '), aprueba: Engine.H.allOk(r) };
      }, [code, o]), new Promise(z => setTimeout(() => z(null), 45000))]);
      if (!r) { anota(false, `${n}: la página quedó congelada`); return; }
      anota(JSON.stringify(r.ok) === JSON.stringify(quiero.ok) && (!quiero.msg || quiero.msg.test(r.msg)) && r.ms < quiero.ms && r.aprueba === (quiero.ok.length > 0 && quiero.ok.every(Boolean)), `${n}: ${JSON.stringify(r)}`);
    }
    const [sim, directo] = await p.evaluate(async raro => {
      const fin = '\nreturn JSON.stringify([s, t, re.source, n, i, c, m]);', root = document.body.appendChild(document.createElement('div'));
      const AF = (async () => {}).constructor, directo = await new AF(raro + fin)();
      const r = await Engine.execute(`test('x', async () => { globalThis.salida = await (async () => { ${raro}${fin} })(); });`, APPS.tienda, root, null, { delay: 0 });
      root.remove(); return [r.error || r.tests[0].error || globalThis.salida, directo];
    }, RARO);
    anota(sim === directo, `la vigilancia de bucles no altera el código: ${sim} / ${directo}`);
    // una acción pendiente del modo Explorar no debe afectar la ejecución siguiente
    const expl = await p.evaluate(async () => {
      const root = document.body.appendChild(document.createElement('div')), h = Engine.explore(APPS.tienda, root, () => {}, '/login');
      root.querySelector('#u').value = 'standard_user'; root.querySelector('#p').value = 'secret123'; h.click(root.querySelector('button'));
      const r = await Engine.execute(SECTIONS[0].quiz.find(q => q.type === 'code').sol, APPS.tienda, root, null, { delay: 170 });
      root.remove(); return Engine.H.allOk(r);
    });
    anota(expl, 'Explorar: la acción pendiente rompió la ejecución siguiente');
    const orden = await p.evaluate(() => SECTIONS.flatMap(s => s.quiz.filter(q => q.type === 'order').flatMap(q => q.items.flatMap((x, a) => q.items.flatMap((y, b) => a < b && x === y && !(q.same || []).some(g => g.includes(a) && g.includes(b)) ? [q.q] : [])))));
    anota(!orden.length, 'preguntas de ordenar con líneas idénticas que no se pueden intercambiar: ' + orden.join(' / '));
  };

  const [[b1, p1], [b2, p2]] = await Promise.all([abrir(), abrir()]);
  const mitad = Math.ceil(casos.length * 0.6);
  await Promise.all([variantes(p1, casos.slice(0, mitad)), (async () => { await variantes(p2, casos.slice(mitad)); await localizadores(p2); await tiempos(p2); })()]);
  await Promise.race([Promise.all([b1.close(), b2.close()]), new Promise(r => setTimeout(r, 3000))]);
  console.log(`${total} comprobaciones (${casos.length} variantes), ${fallas} fallas`);
  process.exit(fallas ? 1 : 0);
})();
