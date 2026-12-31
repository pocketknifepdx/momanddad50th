import sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

F = '/tmp/fonts/'
def load(name, **axes):
    t = TTFont(F + name + '.woff2')
    if axes:
        t = instancer.instantiateVariableFont(t, axes)
    return t
FONTS = {
  'shrik': load('Shrikhand'),
  'fr900': load('Fraunces', wght=900, opsz=144),
  'fr600i': load('Fraunces', wght=600, opsz=144),
  'dm700': load('DMSans', wght=700),
}
C = dict(plum='#3B1E47', gold='#D4A93A', goldhi='#FBE68A', golddk='#9A6E1C', pink='#F4B6C8', lav='#C9B6E4', blue='#A9D2EA', mint='#BDE6CF', cream='#FFF6EC', hot='#E85D9B')
DEFS = ('<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">'
        '<stop offset="0" stop-color="#FFF3B0"/><stop offset=".35" stop-color="#E9C252"/><stop offset=".55" stop-color="#A97A1F"/>'
        '<stop offset=".7" stop-color="#E7BE4C"/><stop offset="1" stop-color="#FCE79A"/></linearGradient></defs>')
def text_path(font, s, size, track=0):
    """return (d, width) for text at origin baseline, size px, tracking in em/1000"""
    t = FONTS[font]; upm = t['head'].unitsPerEm; cmap = t.getBestCmap(); gs = t.getGlyphSet()
    hmtx = t['hmtx']; sc = size / upm; x = 0; pen = SVGPathPen(gs)
    for i, ch in enumerate(s):
        g = cmap.get(ord(ch))
        if g is None: continue
        tp = TransformPen(pen, (sc, 0, 0, -sc, x, 0))
        gs[g].draw(tp)
        x += hmtx[g][0] * sc
        if i < len(s) - 1: x += track / 1000 * size
    return pen.getCommands(), x

def text(font, s, size, cx, y, fill, track=0, anchor='middle', extra=''):
    d, w = text_path(font, s, size, track)
    x = cx - w / 2 if anchor == 'middle' else cx
    return f'<path transform="translate({x:.1f},{y:.1f})" fill="{fill}" d="{d}" {extra}/>', w

def arc_band(cx, cy, r_out, r_in, color):
    return (f'<path fill="{color}" d="M{cx-r_out},{cy} A{r_out},{r_out} 0 0 1 {cx+r_out},{cy} '
            f'L{cx+r_in},{cy} A{r_in},{r_in} 0 0 0 {cx-r_in},{cy} Z"/>')

def sunset(cx, cy, r, bw, colors):
    out = []
    for i, c in enumerate(colors):
        out.append(arc_band(cx, cy, r - i * bw, r - (i + 1) * bw, c))
    return ''.join(out)

def shadowed(font, s, size, cx, y, fill, shadow, off=6, track=0, stroke=None):
    a, w = text(font, s, size, cx + off, y + off, shadow, track)
    b, _ = text(font, s, size, cx, y, fill, track)
    return a + b, w

def svg(w, h, body, bg=None, y0=0):
    r = f'<rect y="{y0}" width="{w}" height="{h}" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 {y0} {w} {h}" width="{w}" height="{h}">{DEFS}{r}{body}</svg>'

def sparkle(x, y, r, fill='url(#g)'):
    k = r * 0.22
    return (f'<path fill="{fill}" d="M{x},{y-r} Q{x+k},{y-k} {x+r},{y} Q{x+k},{y+k} {x},{y+r} '
            f'Q{x-k},{y+k} {x-r},{y} Q{x-k},{y-k} {x},{y-r} Z"/>')

def ruffle_circle(cx, cy, r, n, bump, fill, stroke=None, sw=0):
    import math
    pts = []
    for i in range(n):
        a1 = 2*math.pi*i/n; a2 = 2*math.pi*(i+1)/n
        x1, y1 = cx + r*math.cos(a1), cy + r*math.sin(a1)
        x2, y2 = cx + r*math.cos(a2), cy + r*math.sin(a2)
        if i == 0: pts.append(f'M{x1:.2f},{y1:.2f}')
        pts.append(f'A{bump},{bump} 0 0 1 {x2:.2f},{y2:.2f}')
    st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ''
    return f'<path fill="{fill}"{st} d="{" ".join(pts)} Z"/>'

def name_block(s, size, cx, y, shadow, outline):
    sh, w = text('shrik', s, size, cx + 8, y + 8, shadow)
    ol, _ = text('shrik', s, size, cx, y, outline, extra=f'stroke="{outline}" stroke-width="{size*0.06:.1f}" stroke-linejoin="round"')
    fg, _ = text('shrik', s, size, cx, y, 'url(#g)')
    return sh + ol + fg, w

BANDS = [C['pink'], C['lav'], C['blue'], C['mint']]

def primary(ink, sub, bg=None, inner=None, year=None):
    W = 1200; cx = W/2
    b = ''
    b += f'<path d="M{cx-312},400 A312,312 0 0 1 {cx+312},400" fill="none" stroke="url(#g)" stroke-width="12"/>'
    b += sunset(cx, 400, 306, 40, BANDS)
    if inner: b += arc_band(cx, 400, 146, 0, inner)
    f, _ = name_block('50', 150, cx, 388, C['hot'], ink)
    b += f
    b += f'<rect x="{cx-440}" y="398" width="880" height="12" rx="6" fill="url(#g)"/>'
    for (x, y, r) in [(cx-400, 150, 34), (cx+380, 120, 26), (cx+440, 300, 18), (cx-455, 300, 16), (cx-330, 60, 14)]:
        b += sparkle(x, y, r)
    n, _ = name_block('Kathi & Jeff', 150, cx, 600, C['hot'], ink)
    b += n
    t1, _ = text('dm700', 'THE GOLDEN ANNIVERSARY PROM', 40, cx, 692, sub, track=220)
    b += t1
    t2, _ = text('fr900', '1976  \u2022  2026', 58, cx, 790, year or ink, track=60)
    b += t2
    return svg(W, 800, b, bg, y0=30)

def mark(ink, fill, bg=None):
    cx = 300
    b = ruffle_circle(300, 300, 268, 28, 34, fill, 'url(#g)', 0)
    b += f'<circle cx="300" cy="300" r="244" fill="none" stroke="url(#g)" stroke-width="10"/>'
    b += sunset(cx, 318, 196, 30, BANDS)
    b += f'<rect x="92" y="314" width="416" height="10" rx="5" fill="url(#g)"/>'
    f, _ = name_block('50', 104, cx, 304, C['hot'], ink)
    b += f
    kh, _ = name_block('K&J', 112, cx, 442, C['hot'], ink)
    b += kh
    y, _ = text('dm700', 'CLASS OF \u201976', 26, cx, 492, ink, track=220)
    b += y
    b += sparkle(470, 150, 22) + sparkle(130, 170, 16)
    return svg(600, 600, b, bg)

def wordmark(ink, sub):
    W, H = 1400, 280; cx = 700
    n, _ = name_block('Kathi & Jeff', 150, cx, 165, C['hot'], ink)
    t, _ = text('dm700', 'THE GOLDEN ANNIVERSARY PROM  \u2022  1976\u20132026', 34, cx, 250, sub, track=200)
    return svg(W, H, n + t + sparkle(1290, 50, 26) + sparkle(110, 60, 18))

def disco(size=600):
    import random, math
    random.seed(76)
    cx = cy = size/2; r = size*0.46
    tiles = []
    rows = 12
    for i in range(rows):
        lat0 = -math.pi/2 + math.pi*i/rows; lat1 = lat0 + math.pi/rows
        y0 = cy + r*math.sin(lat0); y1 = cy + r*math.sin(lat1)
        wrow = r*math.cos((lat0+lat1)/2)
        n = max(4, int(2*wrow/ (size*0.07)))
        for j in range(n):
            x0 = cx - wrow + 2*wrow*j/n; x1 = cx - wrow + 2*wrow*(j+1)/n
            pal = ['#E8E4F0','#CFC8DE','#B9B0CC','#F7F3FF','#C9B6E4','#A9D2EA','#F4B6C8','#FBE68A','#9C93B3']
            c = random.choices(pal, weights=[5,5,4,3,2,2,2,1,3])[0]
            tiles.append(f'<rect x="{x0+1:.1f}" y="{y0+1:.1f}" width="{x1-x0-2:.1f}" height="{y1-y0-2:.1f}" fill="{c}"/>')
    body = ('<radialGradient id="shade" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#2a1a35" stop-opacity=".55"/></radialGradient>' + f'<clipPath id="ball"><circle cx="{cx}" cy="{cy}" r="{r}"/></clipPath>'
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#6E6585"/><g clip-path="url(#ball)">{"".join(tiles)}'
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#shade)"/></g>'
            + sparkle(cx-r*0.38, cy-r*0.42, r*0.22, '#fff') + sparkle(cx+r*0.5, cy+r*0.2, r*0.1, '#fff'))
    return svg(size, size, body)

out = sys.argv[1]
files = {
  'logo-primary.svg': primary(C['plum'], C['hot'], inner=C['cream']),
  'logo-primary-reversed.svg': primary(C['plum'], C['pink'], inner=C['plum'], year=C['cream']),
  'logo-mark.svg': mark(C['plum'], C['pink']),
  'logo-mark-reversed.svg': mark(C['plum'], C['lav']),
  'wordmark.svg': wordmark(C['plum'], C['hot']),
  'wordmark-cream.svg': wordmark(C['plum'], C['pink']),
  'disco-ball.svg': disco(),
}
for k, v in files.items():
    open(f'{out}/{k}', 'w').write(v)
print('ok', list(files))
