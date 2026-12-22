/* ===== Vista de paletas (solo para revisar colores) ===== */
{
const PALETTES = [
  { id: 'aurora-negro', name: 'Aurora negro',
    d: { sea: '#000000', sea2: '#0e1015', sea3: '#1a1e27', line: '#272d3a', code: '#07080b', acc: '#7cf0d0', on: '#04261d', ok: '#7cf0d0', bad: '#ff7aa8', mut: '#b9c3d6', dim: '#7d879b', glow: '124,240,208', grad: 'linear-gradient(120deg,#7cf0d0,#8fa8ff 55%,#d58cff)' },
    l: { sea2: '#f1f4f9', sea3: '#e0e6ef', line: '#cdd5e2', acct: '#1d4ed8', ok: '#0b7a62', bad: '#c92a64', ink: '#0a0c10', mut: '#465065', dim: '#6b7489' } },
  { id: 'ciruela', name: 'Ciruela y limón',
    d: { sea: '#1f1430', sea2: '#2b1d42', sea3: '#3b2a58', line: '#4c386b', code: '#160e23', acc: '#ffd23f', on: '#2a1d00', ok: '#5ee0b4', bad: '#ff6b6b', mut: '#cdc1e2', dim: '#9b8cba', glow: '255,210,63' },
    l: { sea2: '#f2edf9', sea3: '#e3daf0', line: '#d2c5e6', acct: '#7a5200', ok: '#0e8f61', bad: '#d63a3a', ink: '#1f1430', mut: '#54456f', dim: '#7c6d98' } },
  { id: 'aurora', name: 'Aurora',
    d: { sea: '#0b1424', sea2: '#13213a', sea3: '#1d3050', line: '#2a4166', code: '#070e1a', acc: '#7cf0d0', on: '#04261d', ok: '#7cf0d0', bad: '#ff7aa8', mut: '#b9c8e4', dim: '#8195b8', glow: '124,240,208', grad: 'linear-gradient(120deg,#7cf0d0,#8fa8ff 55%,#d58cff)' },
    l: { sea2: '#eef3fb', sea3: '#dbe5f4', line: '#c7d4ea', acct: '#0b7a62', ok: '#0b7a62', bad: '#c92a64', ink: '#0b1424', mut: '#45557a', dim: '#6a7a9c' } },
  { id: 'grafito', name: 'Grafito y coral',
    d: { sea: '#161618', sea2: '#212124', sea3: '#2e2e33', line: '#3c3c43', code: '#0f0f11', acc: '#ff7a59', on: '#2b0d04', ok: '#4ad7a0', bad: '#ff5470', mut: '#c4c4cc', dim: '#8d8d97', glow: '255,122,89' },
    l: { sea2: '#f4f4f5', sea3: '#e4e4e7', line: '#d4d4d8', acct: '#c2410c', ok: '#0f8a5f', bad: '#d1284a', ink: '#18181b', mut: '#52525b', dim: '#71717a' } },
  { id: 'bosque', name: 'Bosque y miel',
    d: { sea: '#0f1d19', sea2: '#172a24', sea3: '#213a32', line: '#2d4b41', code: '#0a1512', acc: '#f4c95d', on: '#2b1f00', ok: '#8be3b0', bad: '#ff8a7a', mut: '#c3d6cd', dim: '#88a398', glow: '244,201,93' },
    l: { sea2: '#eff5f2', sea3: '#dce9e3', line: '#c6dbd1', acct: '#8a5a00', ok: '#16794f', bad: '#c2402e', ink: '#0f1d19', mut: '#44584f', dim: '#6b8178' } },
  { id: 'indigo', name: 'Índigo eléctrico',
    d: { sea: '#121233', sea2: '#1b1b47', sea3: '#27275e', line: '#363675', code: '#0b0b24', acc: '#8b9bff', on: '#0b0b33', ok: '#4fe3c1', bad: '#ff6b9a', mut: '#c7c9f0', dim: '#8f92c9', glow: '139,155,255', grad: 'linear-gradient(120deg,#8b9bff,#c58bff)' },
    l: { sea2: '#f0f1ff', sea3: '#dfe1fb', line: '#c9ccf3', acct: '#3f4bd1', ok: '#0b8a6c', bad: '#cc2a5e', ink: '#121233', mut: '#4a4c80', dim: '#6f72a6' } },
  { id: 'medianoche', name: 'Medianoche rosa',
    d: { sea: '#1a1020', sea2: '#26172e', sea3: '#35213f', line: '#472c53', code: '#120a16', acc: '#ff8fc7', on: '#33041c', ok: '#6ee7b7', bad: '#ff6b6b', mut: '#dcc4e2', dim: '#a68aae', glow: '255,143,199' },
    l: { sea2: '#fbf0f6', sea3: '#f2dceb', line: '#e7c7da', acct: '#b0236b', ok: '#0e8a5f', bad: '#d23434', ink: '#1a1020', mut: '#5c4363', dim: '#87698f' } }
];
const KEYP = 'pw-curso-qa.paleta';
const style = document.createElement('style');
document.head.appendChild(style);
function apply(id) {
  const p = PALETTES.find(x => x.id === id) || PALETTES[0], d = p.d, l = p.l;
  const island = `--sea2:${d.sea2};--sea3:${d.sea3};--line:${d.line};--acct:${d.acc};--acc:${d.acc};--ok:${d.ok};--bad:${d.bad};--ink:#fff;--mut:${d.mut};--dim:${d.dim};--codei:#f5f0ff;`;
  style.textContent = `
:root{--sea:${d.sea};--sea2:${d.sea2};--sea3:${d.sea3};--line:${d.line};--code:${d.code};--acc:${d.acc};--acct:${d.acc};--ok:${d.ok};--bad:${d.bad};--mut:${d.mut};--dim:${d.dim};--ink:#fff;--top:${d.sea}eb;--glow:${d.glow};--grad:${d.grad || d.acc};--on:${d.on}}
:root[data-mode=light]{--sea:#ffffff;--sea2:${l.sea2};--sea3:${l.sea3};--line:${l.line};--acct:${l.acct};--acc:${l.acct};--ok:${l.ok};--bad:${l.bad};--ink:${l.ink};--mut:${l.mut};--dim:${l.dim};--top:#ffffffeb;--codei:${l.ink};--grad:linear-gradient(135deg,#1d4ed8,#2563eb 55%,#3b82f6);--on:#ffffff;--glow:37,99,235}
:root[data-mode=light] .runner,:root[data-mode=light] .out,:root[data-mode=light] .editor,:root[data-mode=light] .bug,:root[data-mode=light] pre,:root[data-mode=light] .order.code li{${island}}
.btn,.badge{color:var(--on)!important}.btn.ghost{color:var(--ink)!important}
.btn:not(.ghost){background:var(--grad)}.btn:not(.ghost):hover{background:var(--grad);filter:brightness(1.08)}
.bar i{background:var(--grad)}
.btn.adm,.admtog{background:linear-gradient(var(--sea),var(--sea)) padding-box,var(--grad) border-box!important;border:1.5px solid transparent!important;box-shadow:none;color:var(--ink)!important}
.admtog[aria-pressed=true],.langsw button[aria-pressed=true],.badge,.tp-s,.role.sup{background:var(--grad) border-box!important;background-origin:border-box!important;color:var(--on)!important;border-color:transparent!important}
.gbtn{background:linear-gradient(var(--sea2),var(--sea2)) padding-box,var(--grad) border-box;border:1.5px solid transparent}
.live-ctl,.livebar{border-color:transparent;background:linear-gradient(var(--sea2),var(--sea2)) padding-box,var(--grad) border-box;border-style:solid;border-width:1.5px}
.livebar{border-width:0 0 2px}
.tabs a.adm-tab::before{background:var(--grad)}

.opt.right{background:color-mix(in srgb,var(--ok) 12%,transparent)}.opt.wrong{background:color-mix(in srgb,var(--bad) 12%,transparent)}
.fb.ok{background:color-mix(in srgb,var(--ok) 12%,transparent)}.fb.bad{background:color-mix(in srgb,var(--bad) 12%,transparent)}
.bline.sel{background:color-mix(in srgb,var(--acct) 14%,transparent)}
.bline.right{background:color-mix(in srgb,var(--ok) 14%,transparent)}.bline.wrong{background:color-mix(in srgb,var(--bad) 16%,transparent)}
`;
  try { localStorage.setItem(KEYP, p.id); } catch {}
  document.querySelectorAll('.pal-sw').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === p.id));
  const n = document.querySelector('#palName'); if (n) n.textContent = p.name;
}
let cur = 'aurora-negro';
try { cur = localStorage.getItem(KEYP) || cur; } catch {}
if (window.PAL_PANEL) {
const panel = document.createElement('aside');
panel.className = 'pal';
panel.setAttribute('aria-label', 'Elegir paleta de colores');
panel.innerHTML = `
  <button class="pal-head" type="button" aria-expanded="true"><span>Paleta: <b id="palName"></b></span><span class="pal-ch" aria-hidden="true">▾</span></button>
  <div class="pal-body">
    <div class="pal-grid">${PALETTES.map(p => `<button class="pal-sw" type="button" data-p="${p.id}" aria-pressed="false">
      <span class="pal-dots"><i style="background:${p.d.sea}"></i><i style="background:${p.d.grad || p.d.acc}"></i><i style="background:${p.d.ok}"></i><i style="background:${p.d.bad}"></i></span>${p.name}</button>`).join('')}</div>
    <p class="pal-note">Cambia también entre modo claro y oscuro con el botón de arriba.</p>
  </div>`;
document.body.appendChild(panel);
panel.querySelector('.pal-head').onclick = () => { const open = panel.classList.toggle('closed'); panel.querySelector('.pal-head').setAttribute('aria-expanded', !open); };
panel.querySelectorAll('.pal-sw').forEach(b => b.onclick = () => apply(b.dataset.p));
} else cur = 'aurora-negro';
apply(cur);
}

/* ===== Animaciones ===== */
{
const css = document.createElement('style');
css.textContent = `
.pal{position:fixed;right:16px;bottom:16px;z-index:40;width:280px;background:var(--sea2);color:var(--ink);border-radius:14px;box-shadow:0 0 0 1px var(--line),0 20px 50px -10px rgba(0,0,0,.45);overflow:hidden;font-size:14px}
.pal-head{display:flex;justify-content:space-between;align-items:center;width:100%;background:none;border:0;padding:12px 14px;cursor:pointer;min-height:44px;font-size:14px}
.pal-ch{transition:transform .25s}.pal.closed .pal-ch{transform:rotate(-90deg)}
.pal.closed .pal-body{display:none}
.pal-body{padding:0 12px 12px}
.pal-grid{display:grid;gap:6px}
.pal-sw{display:flex;align-items:center;gap:10px;background:var(--sea);border:0;border-radius:10px;padding:8px 10px;cursor:pointer;text-align:left;min-height:44px;box-shadow:inset 0 0 0 1.5px transparent;transition:box-shadow .2s,transform .2s}
.pal-sw:hover{transform:translateX(2px)}
.pal-sw[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--acct)}
.pal-dots{display:flex}.pal-dots i{width:16px;height:16px;border-radius:50%;margin-right:-4px;box-shadow:0 0 0 2px var(--sea)}
.pal-note{margin:10px 2px 0;color:var(--mut);font-size:12.5px}
@media (max-width:640px){.pal{left:12px;right:12px;width:auto;bottom:12px}}

html,body,.top,.runner,.opt,.lrail button,.qdots button,.task,.map>div{transition:background-color .45s ease,color .3s ease,box-shadow .3s ease}
main.enter>*{animation:rise .5s cubic-bezier(.2,.8,.2,1) both}
main.enter>*:nth-child(2){animation-delay:.06s}main.enter>*:nth-child(3){animation-delay:.12s}
@keyframes rise{from{opacity:0;transform:translateY(14px)}}
.btn{transition:transform .18s ease,box-shadow .25s ease,filter .2s}
.btn:not(:disabled):hover{transform:translateY(-2px);box-shadow:0 10px 26px -8px rgba(var(--glow),.55)}
.btn.ghost:not(:disabled):hover{box-shadow:inset 0 0 0 1.5px var(--acct),0 8px 22px -12px rgba(var(--glow),.6)}
.hero h1{animation:rise .8s cubic-bezier(.2,.8,.2,1) both}
.lede{animation:rise .8s .1s cubic-bezier(.2,.8,.2,1) both}.hero-act{animation:rise .8s .2s cubic-bezier(.2,.8,.2,1) both}
.runner{animation:float 7s ease-in-out infinite}
@keyframes float{50%{transform:translateY(-6px)}}
.runner-head code::after{content:'';display:inline-block;width:8px;height:15px;margin-left:6px;vertical-align:-2px;background:var(--acct);animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
a.rrow[href]{position:relative;transition:background .2s,padding-left .25s}
a.rrow[href]:hover{padding-left:24px}
a.rrow[href]::before{content:'';position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--acct);transform:scaleY(0);transition:transform .25s}
a.rrow[href]:hover::before{transform:scaleY(1)}
.rrow.run .ri::before{animation:ring 1.8s ease-out infinite}
@keyframes ring{0%{box-shadow:0 0 0 0 rgba(var(--glow),.6)}100%{box-shadow:0 0 0 9px rgba(var(--glow),0)}}
.opt{transition:box-shadow .2s,background-color .25s,transform .15s}
.opt:not(:disabled):active{transform:scale(.99)}
.opt.sel .mk{animation:popin .25s ease}
@keyframes popin{from{transform:scale(.5)}}
.opt.right{animation:glowok .9s ease}
@keyframes glowok{0%{box-shadow:inset 0 0 0 2px var(--ok),0 0 0 0 color-mix(in srgb,var(--ok) 60%,transparent)}100%{box-shadow:inset 0 0 0 2px var(--ok),0 0 0 12px transparent}}
.opt.wrong,.bline.wrong,.order li.wrong,.blank.wrong{animation:shake .45s ease}
@keyframes shake{20%{transform:translateX(-6px)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(2px)}}
.fb{animation:rise .45s cubic-bezier(.2,.8,.2,1) both}
.blank.right{animation:popin .3s ease}
.qdots button{transition:background-color .3s,box-shadow .2s,transform .2s}
.qdots button:hover{transform:translateY(-2px)}
.qdots button.ok,.qdots button.bad{animation:popin .35s cubic-bezier(.2,1.6,.4,1)}
.reqs li.ok::before{animation:popin .35s cubic-bezier(.2,1.6,.4,1) both}
.reqs li.ok:nth-child(2)::before{animation-delay:.08s}.reqs li.ok:nth-child(3)::before{animation-delay:.16s}.reqs li.ok:nth-child(4)::before{animation-delay:.24s}.reqs li.ok:nth-child(5)::before{animation-delay:.32s}
.steps-log li{animation:slidein .25s ease both}
@keyframes slidein{from{opacity:0;transform:translateX(-6px)}}
.rmsg.ok{animation:rise .5s ease both}
.result.ok .big{background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.confetti{position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden}
.confetti i{position:absolute;top:-12px;width:8px;height:14px;border-radius:2px;animation:fall 1.8s cubic-bezier(.2,.6,.4,1) forwards}
@keyframes fall{to{transform:translateY(105vh) rotate(540deg);opacity:.2}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}.confetti{display:none}}
`;
document.head.appendChild(css);

const main = document.querySelector('#main');
let last = null;
new MutationObserver(() => {
  const first = main.firstElementChild;
  if (first && first !== last) {
    last = first;
    main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter');
    const big = main.querySelector('.rscore .big');
    if (big && !big.dataset.done) {
      big.dataset.done = 1;
      const end = parseInt(big.textContent, 10), t0 = performance.now();
      const step = t => { const k = Math.min(1, (t - t0) / 900); big.textContent = Math.round(end * (1 - (1 - k) ** 3)) + '%'; if (k < 1) requestAnimationFrame(step); };
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(step);
      if (main.querySelector('.result.ok')) confetti();
    }
  }
}).observe(main, { childList: true });

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cs = getComputedStyle(document.documentElement);
  const cols = ['--acc', '--ok', '--bad', '--acct'].map(v => cs.getPropertyValue(v).trim());
  const box = document.createElement('div'); box.className = 'confetti';
  box.innerHTML = Array.from({ length: 70 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${cols[i % cols.length]};animation-delay:${Math.random() * .4}s;animation-duration:${1.4 + Math.random()}s"></i>`).join('');
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3000);
}
}
