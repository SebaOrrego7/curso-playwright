"""Arma index.html (un solo archivo autocontenido) a partir de src/.
Uso: python3 build.py"""
import pathlib, re, hashlib, datetime

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / 'src'
FILES = ['tsstrip.js', 'engine.js', 'apps.js', 'content1.js', 'content2.js', 'content3.js', 'content4.js', 'content5.js',
         'extra.js', 'more.js', 'content6.js', 'saber.js', 'ctx.js', 'clase.js', 'avanzado.js', 'lang.js', 'app.js', 'palettes.js']

# Las respuestas de alternativas y de "encontrar el error" se publican como hash con sal (no en texto plano).
# Es la misma función cyrb53 que usa app.js para comprobar. Disuade, pero no es seguridad real.
M = 0xffffffff
def imul(x, y): return ((x & M) * (y & M)) & M
def cyrb53(t):
    h1, h2 = 0xdeadbeef, 0x41c6ce57
    for ch in t:
        c = ord(ch); h1 = imul(h1 ^ c, 2654435761); h2 = imul(h2 ^ c, 1597334677)
    h1 = imul(h1 ^ (h1 >> 16), 2246822507); h1 ^= imul(h2 ^ (h2 >> 13), 3266489909)
    h2 = imul(h2 ^ (h2 >> 16), 2246822507); h2 ^= imul(h1 ^ (h1 >> 13), 3266489909)
    n = 4294967296 * (2097151 & h2) + (h1 & M); o = ''
    while True:
        n, r = divmod(n, 36); o = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + o
        if not n: return o
ANS = re.compile(r'^(\s*)a: (\d+|\[[\d, ]+\]),$', re.M)
def hide(f, src):
    def sub(m):
        sel = sorted(int(x) for x in re.findall(r'\d+', m.group(2)))
        salt = cyrb53(f'{f}:{m.start()}')[:6]
        return f"{m.group(1)}h: '{salt}:{len(sel)}:{cyrb53(salt + '|' + ','.join(map(str, sel)))}',"
    return ANS.sub(sub, src)

js = '\n'.join(hide(f, (SRC / f).read_text(encoding='utf-8')) for f in FILES)
assert '</script' not in js, 'Un archivo .js contiene </script y rompería el HTML'
cloud = (SRC / 'cloud.js').read_text(encoding='utf-8')  # login con Google y progreso en Firebase
assert '</script' not in cloud
html = (SRC / 'shell.html').read_text(encoding='utf-8').replace('/*__SCRIPTS__*/', js).replace('/*__CLOUD__*/', cloud)
html = html.replace('__VERSION__', 'v' + datetime.date.today().strftime('%Y.%m.%d') + '-' + hashlib.md5(html.encode()).hexdigest()[:5])  # versión visible en el pie
(ROOT / 'index.html').write_text(html, encoding='utf-8')
print('index.html', len(html), 'bytes')
