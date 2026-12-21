"""Arma index.html (un solo archivo autocontenido) a partir de src/.
Uso: python3 build.py"""
import pathlib

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / 'src'
FILES = ['engine.js', 'apps.js', 'content1.js', 'content2.js', 'content3.js', 'content4.js', 'content5.js',
         'extra.js', 'more.js', 'content6.js', 'ctx.js', 'app.js', 'palettes.js']

js = '\n'.join((SRC / f).read_text(encoding='utf-8') for f in FILES)
assert '</script' not in js, 'Un archivo .js contiene </script y rompería el HTML'
cloud = (SRC / 'cloud.js').read_text(encoding='utf-8')  # login con Google y progreso en Firebase
assert '</script' not in cloud
html = (SRC / 'shell.html').read_text(encoding='utf-8').replace('/*__SCRIPTS__*/', js).replace('/*__CLOUD__*/', cloud)
(ROOT / 'index.html').write_text(html, encoding='utf-8')
print('index.html', len(html), 'bytes')
