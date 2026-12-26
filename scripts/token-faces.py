"""Paints the token faces (parchment for characters, purple for reminders), their leaves and the setup flower into src/ui.
Run with Python, numpy and Pillow: python scripts/token-faces.py. Only needed after changing this file; name some of JOBS (below) to paint only those."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

N = 1100
OUT = Path(__file__).parent.parent / 'src/ui'
y, x = (np.mgrid[0:N, 0:N] + 0.5) / N * 2 - 1
r, angle = np.hypot(x, y), np.arctan2(y, x)
freq = np.hypot(np.fft.fftfreq(N)[:, None], np.fft.rfftfreq(N)[None, :]) * N

def noise(seed, slope, low=1.0, high=1e9, stretch=(1, 1)):
    """Cloudy noise with mean 0 and deviation 1: a steeper slope is smoother; `low` and `high` cut detail, in waves across the token."""
    white = np.fft.rfft2(np.random.default_rng(seed).standard_normal((N, N)))
    f = np.hypot(np.fft.fftfreq(N)[:, None] * stretch[0], np.fft.rfftfreq(N)[None, :] * stretch[1]) * N
    f[0, 0] = 1
    field = np.fft.irfft2(white * f ** -slope * (f >= low) * np.exp(-(f / high) ** 2), (N, N))
    return (field - field.mean()) / field.std()

def blur(field, px):
    return np.fft.irfft2(np.fft.rfft2(field) * np.exp(-2 * (np.pi * freq * px / N) ** 2), (N, N))

def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def relief(height):
    """Light from the upper left."""
    gy, gx = np.gradient(height)
    return -(gx * 0.6 + gy * 0.8)

def mix(base, colour, amount):
    return base + (np.array(colour, float) - base) * amount[..., None]

class Rosette:
    """Pale line work, drawn in fractions of the token's radius and degrees."""
    def __init__(self):
        self.k = 2
        self.image = Image.new('L', (N * self.k, N * self.k), 0)
        self.pen = ImageDraw.Draw(self.image)

    def at(self, radius, degrees):
        a, c = np.radians(degrees), N * self.k / 2
        return (c + radius * c * np.sin(a), c - radius * c * np.cos(a))

    def line(self, points, wide=0.008, tone=255, over=0.0):
        """Through (radius, degrees) points; `over` clears a margin first, so that the strap passes over what is there."""
        points = [self.at(*p) for p in points]
        c = N * self.k / 2
        if over: self.pen.line(points, fill=0, width=int((wide + over) * c), joint='curve')
        self.pen.line(points, fill=tone, width=max(1, int(wide * c)), joint='curve')

    def ring(self, radius, wide=0.008, tone=255, middle=(0, 0), over=0.0, start=0, end=360):
        """A circle, or part of one, round a middle given as (radius, degrees)."""
        a = np.radians(np.linspace(start, end, 181))
        mx, my = middle[0] * np.sin(np.radians(middle[1])), middle[0] * np.cos(np.radians(middle[1]))
        px, py = mx + radius * np.sin(a), my + radius * np.cos(a)
        self.line(list(zip(np.hypot(px, py), np.degrees(np.arctan2(px, py)))), wide, tone, over)

    def petal(self, degrees, start, end, half, wide=0.008, tone=255, clear=False, bulge=0.5, hatch=0):
        """A pointed petal along a spoke, perhaps filled with ribs."""
        u = np.linspace(0, 1, 41)
        along, off = start + (end - start) * u, half * np.sin(np.pi * u ** (np.log(0.5) / np.log(bulge))) ** 0.85
        place = lambda l, o: (np.hypot(l, o), degrees + np.degrees(np.arctan2(o, l)))
        edge = [place(l, o) for l, o in zip(along, off)] + [place(l, -o) for l, o in zip(along[::-1], off[::-1])]
        if clear: self.pen.polygon([self.at(*p) for p in edge], fill=0)
        for i in range(1, hatch + 1):
            j = int(40 * i / (hatch + 1))
            tip = min(40, j + 6)
            for side in (-1, 1): self.line([place(along[tip], 0), place(along[j], side * off[j] * 0.92)], wide * 0.7, tone * 2 // 3)
        self.line(edge, wide, tone)

    def dots(self, radius, count, size=0.008, tone=230):
        for i in range(count):
            px, py = self.at(radius, 360 * i / count)
            s = size * N * self.k / 2
            self.pen.ellipse((px - s, py - s, px + s, py + s), outline=tone, width=2 * self.k)

    def field(self):
        return np.asarray(self.image.resize((N, N), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8)), float) / 255

def knotwork():
    """Trouble Brewing: interlaced rings and straps."""
    art = Rosette()
    for radius, wide in ((0.6, 0.012), (0.57, 0.006)): art.ring(radius, wide)
    for i in range(4):
        for size in (0.27, 0.235): art.ring(size, 0.012, 235, (0.29, 90 * i + 45), 0.02)
    turn = np.linspace(0, 360, 361)
    for phase in (0, 45):
        for shift in (-0.014, 0.014): art.line([(0.47 + shift + 0.075 * np.cos(np.radians(4 * (t + phase))), t) for t in turn], 0.01, 240, 0.012)
    for i in range(8):
        art.petal(45 * i, 0.36, 0.56, 0.055, 0.009, 220, True)
        art.ring(0.03, 0.007, 220, (0.45, 45 * i))
    for radius in (0.34, 0.315): art.ring(radius, 0.012, 255, over=0.02)
    for i in range(4):
        for size in (0.13, 0.105): art.ring(size, 0.01, 235, (0.14, 90 * i), 0.012)
    for radius in (0.09, 0.05): art.ring(radius, 0.009)
    art.dots(0.585, 72, 0.006, 150)
    return art.field()

def compass():
    """Bad Moon Rising: broad angular leaves crossing in rings, with chevrons."""
    art = Rosette()
    for radius, wide in ((0.645, 0.014), (0.6, 0.007)): art.ring(radius, wide)
    for i in range(8): art.petal(45 * i + 22.5, 0.2, 0.6, 0.15, 0.01, 200, False, 0.6)
    for i in range(4):
        spoke = 90 * i + 45
        for half, end in ((0.17, 0.63), (0.13, 0.57), (0.095, 0.51)): art.petal(spoke, 0.18, end, half, 0.012, 245, half == 0.17, 0.55, 9 if half < 0.1 else 0)
    for i in range(4):
        for half, end in ((0.11, 0.6), (0.075, 0.54)): art.petal(90 * i, 0.22, end, half, 0.011, 245, half == 0.11, 0.62, 7 if half < 0.1 else 0)
        for size in (0.05, 0.025): art.ring(size, 0.007, 220, (0.33, 90 * i))
    for radius in (0.27, 0.245, 0.17): art.ring(radius, 0.009, 250, over=0.012)
    art.dots(0.208, 22, 0.016)
    for i in range(16): art.petal(22.5 * i, 0.06, 0.165, 0.018, 0.007, 230)
    art.ring(0.055, 0.009)
    return art.field()

def blossom():
    """Sects & Violets: rings of ribbed petals."""
    art = Rosette()
    art.ring(0.63, 0.008, 190)
    for i in range(48): art.ring(0.022, 0.006, 170, (0.61, 7.5 * i))
    for i in range(8):
        for half, end in ((0.13, 0.63), (0.1, 0.57)): art.petal(45 * i + 22.5, 0.25, end, half, 0.009, 215, half == 0.13, 0.55, 12 if half < 0.12 else 0)
    for i in range(8):
        for half, end in ((0.125, 0.6), (0.1, 0.55), (0.06, 0.47)): art.petal(45 * i, 0.2, end, half, 0.01, 250, half == 0.125, 0.52, 11 if half < 0.07 else 0)
    for radius in (0.25, 0.23): art.ring(radius, 0.009, 250, over=0.012)
    for i in range(16): art.petal(22.5 * i, 0.09, 0.225, 0.027, 0.008, 240, False, 0.6, 3)
    for radius in (0.085, 0.045): art.ring(radius, 0.009)
    art.dots(0.065, 14, 0.006)
    return art.field()

def dunes():
    """Dune: a sun over ranks of wind-blown sand."""
    art = Rosette()
    for radius, wide in ((0.64, 0.013), (0.6, 0.007)): art.ring(radius, wide)
    turn = np.linspace(0, 360, 721)
    wave = lambda t, n, lean: np.abs(((t * n / 360 + lean) % 1) * 2 - 1) ** 0.7
    for i, radius in enumerate((0.55, 0.5, 0.45, 0.4)):
        for shift, tone in ((0, 245), (-0.014, 170)): art.line([(radius + shift + 0.045 * wave(t, 12, i / 2), t) for t in turn], 0.009, tone)
    for radius in (0.36, 0.335): art.ring(radius, 0.01, 250, over=0.012)
    for i in range(24): art.petal(15 * i, 0.17, 0.325 if i % 2 else 0.29, 0.02, 0.008, 240, False, 0.35, 3 if i % 2 else 0)
    for radius in (0.155, 0.13): art.ring(radius, 0.01)
    for i in range(3): art.ring(0.09 - 0.025 * i, 0.008, 230)
    return art.field()

def border(kind):
    """What is engraved round the rim: a Greek key, or curls."""
    art = Rosette()
    if kind == 'bmr':
        key = [(0, 0), (0, 1), (0.85, 1), (0.85, 0.28), (0.4, 0.28), (0.4, 0.62)]
        for i in range(60): art.line([(0.978 - 0.075 * v, 6 * i + 5 * u) for u, v in key], 0.012)
        art.ring(0.985, 0.006); art.ring(0.892, 0.006)
    elif kind == 'dune':
        turn = np.linspace(0, 360, 1441)
        for i in range(4): art.line([(0.9 + 0.024 * i + 0.012 * np.sin(np.radians(t * 40 + 70 * i)) + 0.006 * np.sin(np.radians(t * 13)), t) for t in turn], 0.009)
    elif kind == 'snv':
        for i in range(40):
            t = np.linspace(0, 1, 40)
            size, spin = 0.042 * (1 - t * 0.85), 700 * t * (1 if i % 2 else -1) + 90
            middle = np.radians(9 * i)
            px = 0.932 * np.sin(middle) + size * np.sin(np.radians(spin) + middle); py = 0.932 * np.cos(middle) + size * np.cos(np.radians(spin) + middle)
            art.line(list(zip(np.hypot(px, py), np.degrees(np.arctan2(px, py)))), 0.009)
    else:
        turn = np.linspace(0, 360, 1441)
        for phase in (0, 180): art.line([(0.935 + 0.034 * np.sin(np.radians(t * 28 + phase)), t) for t in turn], 0.012, 255, 0.012)
        art.ring(0.982, 0.006); art.ring(0.888, 0.006)
    return art.field()

def scratches(seed, count, low):
    """Fine fibres lying every way, closer together towards the rim."""
    dice, art = np.random.default_rng(seed), Image.new('L', (N, N), 0)
    pen = ImageDraw.Draw(art)
    for _ in range(count):
        radius, a, turn, long = 1 - (1 - low) * dice.random() ** 1.5, dice.uniform(0, 2 * np.pi), dice.uniform(0, np.pi), dice.uniform(0.03, 0.13)
        t = np.linspace(-0.5, 0.5, 9)
        bend = dice.uniform(-0.25, 0.25) * long
        px = radius * np.cos(a) + long * t * np.cos(turn) - bend * t * t * 4 * np.sin(turn)
        py = radius * np.sin(a) + long * t * np.sin(turn) + bend * t * t * 4 * np.cos(turn)
        pen.line([((1 + u) * N / 2, (1 + v) * N / 2) for u, v in zip(px, py)], fill=int(dice.uniform(60, 220)), width=1 if dice.random() < 0.75 else 2)
    return np.asarray(art.filter(ImageFilter.GaussianBlur(0.7)), float) / 255

def parchment(kind, rosette):
    """Colours were measured on photographs of the printed tokens, ring by ring."""
    clouds, blotch, grain, fibre = noise(1, 1.8, 1, 30), noise(2, 1.2, 4, 90), noise(3, 0.3, 80), noise(4, 0.9, 8, 260, (3.2, 1))
    base = np.ones((N, N, 3)) * (220, 205, 174)
    base = mix(base, (233, 223, 199), step(-0.2, 2, clouds) * 0.7)
    base = mix(base, (206, 186, 150), step(0, 2.2, -clouds) * 0.6)
    base = mix(base, (229, 219, 195), step(0.6, 2.4, blotch) * 0.45)
    # The rosette: a khaki ground with pale lines, thinner in places.
    worn = 0.72 + 0.28 * np.tanh(noise(11, 1.5, 2, 24))
    base = mix(base, (204, 181, 141), step(0.655, 0.635, r) * worn * 0.72)
    base = mix(base, (236, 226, 201), rosette() * worn * 0.95)
    # The rim: ochre, then olive and red-brown patches, worked through with pale fibres.
    ragged = r + 0.03 * noise(7, 1.5, 3, 50) + 0.022 * noise(8, 0.9, 12, 220)
    base = mix(base, (187, 153, 101), step(0.74, 0.99, ragged) * 0.8)
    base = mix(base, (152, 134, 78), step(0.1, 1.6, noise(14, 1.5, 3, 60)) * step(0.8, 0.95, ragged) * 0.3)
    base = mix(base, (146, 88, 48), step(0.1, 1.7, noise(9, 1.3, 4, 110)) * step(0.8, 0.97, ragged) * 0.72)
    base = mix(base, (108, 72, 42), step(0.955, 1.035, ragged) * 0.6)
    base = mix(base, (232, 215, 174), border(kind) * step(0.86, 0.92, r) * step(-1.1, 0.9, noise(15, 1.6, 2, 20)) * 0.42)
    base = mix(base, (236, 222, 188), scratches(16, 5200, 0.62) * step(0.66, 0.94, r) * 0.55)
    base = mix(base, (122, 84, 48), scratches(17, 2200, 0.76) * step(0.8, 0.96, r) * 0.45)
    base = mix(base, (150, 126, 88), scratches(18, 500, 0.0) * 0.16)
    base += (relief(noise(12, 1.25, 4, 170)) * 18 + grain * 3 + fibre * 2.4)[..., None]
    # Worn, lit edge on the upper left.
    edge = step(0.972, 0.994, r)
    lit = -(x * 0.6 + y * 0.8)
    return base + (edge * lit * 34)[..., None]

def creases(seed, waves):
    """Thin wandering ridges, like crumpled skin."""
    return np.exp(-np.abs(noise(seed, 1.9, 2, waves)) * 9)

def purple():
    clouds, blotch, grain, fibre = noise(21, 1.6, 1, 60), noise(22, 1.05, 5, 140), noise(23, 0.4, 60), noise(24, 0.8, 10, 260, (1, 2.6))
    base = np.ones((N, N, 3)) * (64, 40, 92)
    base = mix(base, (92, 62, 122), step(-0.2, 2.2, clouds) * 0.75)
    base = mix(base, (42, 24, 66), step(0, 2.2, -clouds) * 0.7)
    base = mix(base, (108, 66, 124), step(0.8, 2.6, blotch) * 0.42)
    base = mix(base, (34, 20, 54), step(0.8, 2.6, -blotch) * 0.45)
    crease = creases(25, 26) * step(-0.3, 1.2, noise(26, 2, 1, 10))
    base += (relief(noise(27, 1.2, 4, 200)) * 22 + relief(blur(crease, 1)) * 42 + grain * 2.4 + fibre * 2.4)[..., None]
    base = mix(base, (24, 13, 40), step(0.7, 1.04, r + 0.035 * noise(28, 1.4, 2, 60)) * 0.62)
    edge = step(0.962, 0.99, r)
    return base + (edge * (26 - 34 * (x * 0.6 + y * 0.8)))[..., None]

FINE = 14
"""Pixels to a token unit (a token is 200 across) while drawing sprigs; they are saved at half that."""

def smooth(points, closed=True, steps=10):
    """A curve through the points; a point with a third value is a sharp corner."""
    sharp = [len(p) > 2 for p in points]
    pts = [np.array(p[:2], float) for p in points]
    count, out = len(pts), []
    for i in range(count if closed else count - 1):
        a, b = pts[i], pts[(i + 1) % count]
        before = a if sharp[i] or (not closed and i == 0) else pts[i - 1]
        after = b if sharp[(i + 1) % count] or (not closed and i + 2 >= count) else pts[(i + 2) % count]
        for t in np.arange(steps) / steps:
            out.append(tuple(0.5 * (2 * a + (b - before) * t + (2 * before - 5 * a + 4 * b - after) * t * t + (3 * a - before - 3 * b + after) * t ** 3)))
    return out if closed else out + [tuple(pts[-1])]

class Sprig:
    """Ink and washes on a clear sheet, in token units; `origin` is the sheet's upper left corner."""
    def __init__(self, width, height, origin, seed):
        self.size, self.origin = (width * FINE, height * FINE), origin
        self.colour, self.alpha = np.zeros((height * FINE, width * FINE, 3)), np.zeros((height * FINE, width * FINE))
        w, h = self.size
        self.dice = np.random.default_rng(seed)
        self.cloud = np.asarray(Image.fromarray(noise(seed, 1.2, 6, 160).astype('float32')).resize((2 * N, 2 * N), Image.BICUBIC))[:h, :w]
        self.grain = np.asarray(Image.fromarray(noise(seed + 1, 0.4, 60).astype('float32')).resize((2 * N, 2 * N), Image.BICUBIC))[:h, :w]

    def pixels(self, points): return [((x - self.origin[0]) * FINE, (y - self.origin[1]) * FINE) for x, y in points]

    def mask(self, points, soft=0.0):
        sheet = Image.new('L', self.size)
        if points: ImageDraw.Draw(sheet).polygon(self.pixels(smooth(points)), fill=255)
        return np.asarray(sheet.filter(ImageFilter.GaussianBlur(soft * FINE + 0.6)), float) / 255

    def lay(self, cover, colour):
        rows, columns = np.nonzero((cover > 0.002).any(1))[0], np.nonzero((cover > 0.002).any(0))[0]
        if not len(rows): return
        # Only the part it touches.
        part = np.s_[rows[0]:rows[-1] + 1, columns[0]:columns[-1] + 1]
        cover, under = np.clip(cover[part], 0, 1)[..., None], self.alpha[part][..., None]
        out = cover + under * (1 - cover)
        self.colour[part] = (np.array(colour, float) * cover + self.colour[part] * under * (1 - cover)) / np.maximum(out, 1e-6)
        self.alpha[part] = out[..., 0]

    def wash(self, shape, colour, strength=1.0, soft=0.5, within=None):
        """A pool of colour with a wandering edge, kept inside `within`."""
        pool = step(0.3, 0.7, self.mask(shape, soft) + self.cloud * 0.09) * strength
        self.lay(pool if within is None else pool * within, colour)

    def ink(self, points, colour, wide=0.8, strength=0.9, taper=False, even=False):
        """A pen line that swells and thins."""
        line = np.array(self.pixels(smooth(points, False, 24)))
        sheet = Image.new('L', self.size)
        pen = ImageDraw.Draw(sheet)
        phase = self.dice.uniform(0, 6)
        for i, (x, y) in enumerate(line):
            t = i / max(1, len(line) - 1)
            r = wide * FINE / 2 * (1 if even else 0.82 + 0.3 * np.sin(phase + t * 9)) * ((0.25 + 0.75 * np.sin(np.pi * min(1, t + 0.15))) if taper else 1)
            pen.ellipse((x - r, y - r, x + r, y + r), fill=255)
        self.lay(np.asarray(sheet.filter(ImageFilter.GaussianBlur(1.6)), float) / 255 * strength * np.clip(0.95 + self.cloud * 0.12, 0, 1), colour)

    def save(self, name):
        # The parchment shows through: its stains, its tooth and the weave of the print.
        h, w = self.alpha.shape
        tooth = np.asarray(Image.fromarray((relief(noise(12, 0.95, 8, 260)) * 1.0).astype('float32')).resize((2 * N, 2 * N), Image.BICUBIC))[:h, :w]
        weight = 0.55 + 0.45 * np.clip(self.colour.mean(-1) / 150, 0, 1)
        self.colour = mix(self.colour, (150, 104, 58), step(0.2, 2, self.cloud) * 0.14)
        rgba = np.dstack([np.clip(self.colour + ((self.grain * 7 + tooth / tooth.std() * 6) * weight)[..., None], 0, 255), np.clip(self.alpha, 0, 1) * 255]).round().astype('uint8')
        art = Image.fromarray(rgba, 'RGBA')
        art.resize((art.width // 2, art.height // 2), Image.LANCZOS).save(OUT / f'token-{name}.webp', quality=86, method=6)

HALF, LONG = 11, 28
"""A leaf's sheet reaches this far to either side of where it hangs, and this far in from the rim."""

def shadow(art, cover, strength=0.5):
    """What the art lies on is darker round it, as if it were laid on the parchment."""
    under = np.asarray(Image.fromarray((cover * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.1 * FINE)), float) / 255
    art.lay(np.roll(under, (int(0.4 * FINE), int(0.3 * FINE)), (0, 1)) * strength, (92, 74, 50))

def hanging(points, tilt=0.0, scale=1.0, origin=(0, 0), move=(0, 0)):
    """Measured points turned to hang straight down from the rim."""
    c, s = np.cos(np.radians(tilt)), np.sin(np.radians(tilt))
    out = []
    for p in points:
        x, y = (p[0] - origin[0]) / scale, (p[1] - origin[1]) / scale
        out.append((x * c - y * s + move[0], x * s + y * c + move[1], *p[2:]))
    return out

def bat():
    """Bad Moon Rising: folded bat wings, matt charcoal with pencil grain and white stitches."""
    shapes = {
        'one': ([(-4.4, -3), (-4, 6.5), (-3.3, 10), (-2, 15.4), (-0.3, 20.8), (0.1, 23.8, 1), (1.7, 20.8), (4.1, 15), (5.6, 9.6), (7.5, 5), (7.8, -3)], [((0.6, -1), (0.4, 0.6)), ((-0.1, 3.9), (-0.6, 6.5)), ((-0.1, 11.1), (-0.1, 11.8))]),
        'left': ([(-0.5, -3), (-4.2, 1), (-5.8, 7), (-5.4, 13.5), (-5.6, 19), (-6.8, 23.8, 1), (-4.2, 22.2), (-2.6, 19), (0, 15.4), (3.6, 11.5), (5.6, 9), (6.4, -3)], [((3.3, 1.2), (2, 4.2)), ((0.8, 5.6), (-0.3, 7.9)), ((-2.4, 10.8), (-3.3, 14.2))]),
        'right': ([(-5.6, -3), (-5.4, 9.6), (-3.6, 15.4), (-2.4, 20.8), (-1.9, 23.5, 1), (-0.5, 20.8), (1.4, 14.6), (3.8, 8.5), (6, 3.5), (6.8, -3)], [((-1.4, 4), (-2.1, 6.9)), ((-2, 11), (-2, 11.5))]),
        'side': ([(-8.7, -3), (-8.4, 0), (-8.8, 5), (-7, 10), (-5.2, 15), (-4.4, 19), (-4, 23.8), (-2.5, 25.1, 1), (-0.5, 20), (0.8, 15), (2.4, 10), (4.4, 5), (6.3, 0), (6.6, -3)], [((0.8, -1), (0.8, 0.6)), ((0, 3.8), (0, 6.5)), ((-0.3, 11.8), (-0.4, 12.3))])
    }
    for i, (name, (outline, stitches)) in enumerate(shapes.items()):
        art = Sprig(2 * HALF, LONG, (-HALF, 0), 71 + i)
        shape, inner = art.mask(outline), art.mask(outline, 0.8)
        shadow(art, shape)
        art.lay(shape, (66, 63, 66))
        # Pencil strokes along the wing, darker to the edge.
        rub = np.asarray(Image.fromarray(noise(90 + i, 0.55, 12, 400, (0.35, 1)).astype('float32')).resize((2 * N, 2 * N), Image.BICUBIC))[:shape.shape[0], :shape.shape[1]]
        art.lay(shape * step(0.1, 1.6, rub) * 0.34, (112, 108, 110))
        art.lay(shape * step(0.1, 1.5, -rub) * 0.5, (40, 37, 41))
        art.lay(shape * step(0.97, 0.6, inner) * 0.7, (40, 37, 40))
        art.ink([*outline, outline[0]], (38, 35, 38), 0.5, 0.85)
        for start, end in stitches: art.ink([start, ((start[0] + end[0]) / 2 + 0.06, (start[1] + end[1]) / 2), end], (238, 234, 224), 0.95, 0.95, even=True)
        art.save(f'leaf-bmr-{name}')

def green(name, seed, outline, parts, ribs, glints, edge=(66, 66, 38)):
    """An inked leaf: `parts` are washes of (outline, colour), `ribs` dark strokes, `glints` pale ones."""
    art = Sprig(2 * HALF, LONG, (-HALF, 0), seed)
    shape = art.mask(outline)
    shadow(art, shape)
    for i, (part, colour) in enumerate(parts):
        cover = shape * art.mask(part) if i else shape
        art.lay(cover, colour)
        art.lay(cover * step(0.2, 1.8, art.cloud) * 0.4, tuple(min(255, v * 1.12 + 8) for v in colour))
        art.lay(cover * step(0.2, 1.8, -art.cloud) * 0.45, tuple(v * 0.84 for v in colour))
        if i: art.ink([*part, part[0]], edge, 0.42, 0.8)
    for g in glints: art.ink(g, (240, 239, 200), 0.75, 0.85, True)
    for l in ribs: art.ink(l, edge, 0.42, 0.85, True)
    art.ink([*outline, outline[0]], edge, 0.8, 0.95)
    art.save(f'leaf-{name}')

def lime():
    """Trouble Brewing: bright leaves with a few quick ribs."""
    body, dark = (199, 204, 42), (116, 126, 58)
    turn = lambda points: hanging(points, 32, 11.7, (290, 860), (3, 1.5))
    green('tb-one', 81, [(-7.4, -3), (-7.8, 6), (-7.4, 9.7), (-6.8, 16), (-6.6, 22.5), (-5.6, 25.6, 1), (-4, 24.2), (0, 20), (4.2, 15.2), (7.6, 10), (8.4, 5.8), (7.7, 1.5), (7, -3)], [([], body)],
          [[(-1, 1.6), (-3.2, 4.8)], [(2.4, -1), (2.3, 2), (1.9, 5)], [(1.3, 5.5), (-1.3, 7.6)], [(2.7, 2), (4.5, 3.2), (5.1, 7.6)], [(0.8, 9), (0.5, 13.5)], [(-0.2, 11.3), (-2.1, 15.8)]],
          [[(-0.6, 2.4), (-2.6, 5.1)], [(1.8, 6.6), (-0.6, 8.2)], [(3.2, 3), (4.4, 5)], [(0, 13), (-1.6, 16.4), (-3.2, 17.6)]])
    left = [(185, 935), (205, 900), (320, 820), (345, 838), (380, 905), (377, 1000), (345, 1140, 1), (300, 1100), (250, 1045), (200, 975)]
    green('tb-left', 82, turn([(170, 900), (300, 790), *left[3:]]), [([], body)],
          [turn(l) for l in ([(275, 850), (300, 930), (330, 990)], [(235, 880), (230, 935)], [(320, 860), (335, 900)], [(330, 990), (320, 1040)], [(300, 930), (270, 960)])],
          [turn(l) for l in ([(292, 870), (308, 925)], [(242, 885), (240, 930)], [(318, 985), (330, 1055)])])
    turn = lambda points: hanging(points, 40, 11.7, (395, 780), (0, 0))
    outline = [(300, 800), (400, 730, 1), (465, 860), (490, 912), (550, 962), (557, 1005, 1), (520, 990), (488, 932), (440, 915), (385, 910), (355, 860)]
    green('tb-right', 83, turn(outline), [([], body), (turn([(476, 885), (490, 912), (550, 962), (557, 1005, 1), (520, 990), (488, 932)]), dark)],
          [turn(l) for l in ([(370, 830), (420, 850), (470, 905)], [(395, 815), (410, 845)], [(400, 885), (440, 890)])], [turn(l) for l in ([(380, 842), (425, 862), (462, 905)], [(420, 820), (440, 850)])])
    green('tb-side', 84, [(-10, -3), (-9.2, 1.2), (-10.2, 4.8), (-9.7, 8.6), (-7.6, 15.1), (-4.4, 21.5), (0.5, 25.6, 1), (0.5, 22.5), (-1.1, 19), (-1.1, 15.1), (0.2, 10.6), (2.1, 6.1), (3.7, 1.5), (4.6, -3)], [([], body)],
          [[(-2.7, -1), (-4, 5), (-4.7, 10), (-4.4, 14.1), (-2.1, 20)], [(-4.8, 10.5), (-6.4, 12)], [(-7, 2), (-5, 4.5)], [(-4.6, 14), (-5.4, 16)]],
          [[(-3.4, 6), (-3.4, 10), (-3.6, 14), (-2.2, 18.5)], [(-6.4, 11), (-4.4, 9)], [(-5.6, 2.5), (-4.6, 4)], [(-0.4, 1), (-1, 2.4)]])

def buds():
    """Sects & Violets: pale half-open buds."""
    strap, bud, dark, edge = (196, 190, 88), (202, 190, 66), (126, 132, 70), (70, 72, 42)
    side = lambda points: [((p[1] - 325) / 15, (1850 - p[0]) / 15, *p[2:]) for p in points]
    green('snv-side', 85, side([(1895, 262), (1842, 262), (1790, 238), (1720, 222), (1640, 230), (1560, 258), (1505, 285, 1), (1508, 330), (1530, 365), (1545, 395), (1590, 430), (1650, 425), (1720, 390), (1790, 350), (1850, 335), (1895, 335)]),
          [([], dark), (side([(1505, 285, 1), (1600, 245), (1720, 222), (1845, 262), (1895, 262), (1895, 290), (1790, 292), (1740, 292), (1700, 275), (1620, 276), (1560, 288)]), strap),
           (side([(1553, 322, 1), (1600, 295), (1660, 278), (1720, 285), (1745, 300), (1690, 350), (1640, 365), (1590, 370)]), bud),
           (side([(1533, 372, 1), (1590, 385), (1650, 375), (1710, 330), (1770, 292), (1895, 290), (1895, 340), (1850, 335), (1780, 350), (1720, 390), (1650, 425), (1595, 430), (1550, 400)]), strap)],
          [side(l) for l in ([(1690, 290), (1670, 320), (1640, 350)], [(1720, 295), (1690, 335)])],
          [side(l) for l in ([(1515, 283), (1600, 252), (1710, 230), (1790, 245)], [(1560, 324), (1600, 303), (1650, 288)], [(1545, 378), (1600, 390), (1655, 378), (1715, 335), (1775, 298), (1845, 294)], [(1610, 415), (1650, 410)])], edge)
    turn = lambda points, origin: hanging(points, 38, 9.6, origin, (0, 0))
    o = (1522, 812)
    green('snv-left', 86, turn([(1480, 800), (1530, 760), (1552, 812), (1582, 890), (1600, 955), (1592, 1022, 1), (1558, 985), (1528, 912), (1504, 850)], o),
          [([], strap), (turn([(1512, 895), (1545, 905), (1562, 950), (1580, 1012), (1558, 985), (1528, 925)], o), dark), (turn([(1530, 912), (1556, 935), (1575, 985), (1590, 1015, 1), (1556, 975)], o), bud)],
          [turn([(1535, 830), (1560, 890), (1580, 950)], o)], [turn(l, o) for l in ([(1512, 850), (1535, 905)], [(1562, 1000), (1585, 1008)], [(1550, 830), (1575, 895)])], edge)
    o = (1604, 754)
    green('snv-one', 87, turn([(1570, 730), (1612, 700), (1632, 765), (1628, 835), (1664, 868), (1692, 945, 1), (1640, 922), (1602, 890), (1590, 800)], o),
          [([], dark), (turn([(1570, 730), (1612, 700), (1632, 765), (1622, 830), (1605, 890, 1), (1592, 850), (1590, 790)], o), strap), (turn([(1632, 848), (1662, 876), (1682, 930), (1650, 912), (1618, 896)], o), bud)],
          [turn([(1640, 865), (1665, 910)], o)], [turn(l, o) for l in ([(1626, 765), (1618, 825), (1606, 870)], [(1625, 893), (1660, 915)])], edge)
    o = (1645, 728)
    green('snv-right', 88, turn([(1605, 730), (1655, 680), (1722, 752), (1772, 810), (1797, 865, 1), (1732, 857), (1682, 812), (1650, 765)], o),
          [([], dark), (turn([(1605, 730), (1655, 680), (1700, 740), (1722, 762), (1712, 790), (1660, 755)], o), strap), (turn([(1672, 785), (1712, 798), (1752, 822), (1775, 852), (1730, 846), (1690, 815)], o), bud)],
          [turn([(1700, 805), (1740, 830)], o)], [turn(l, o) for l in ([(1655, 748), (1705, 778)], [(1695, 822), (1735, 850), (1780, 858)])], edge)

def lotus():
    """The setup flower. Traced at eighteen to a token unit from (150, 115) on a photograph of the printed Godfather."""
    art = Sprig(54, 68, (148, 114), 95)
    put = lambda points: [(150 + p[0] / 18, 115 + p[1] / 18, *p[2:]) for p in points]
    line = (58, 32, 30)
    yellow, orange, deep, red, light = (238, 166, 62), (232, 136, 52), (212, 96, 42), (184, 68, 42), (249, 208, 142)
    # Outline, colour, what it deepens to and where, ticks of hatching (start, end, length and lean, count).
    petals = [
        ([(389, 106, 1), (440, 108), (530, 150), (595, 215), (636, 330), (590, 350), (520, 330), (448, 300), (430, 205)], orange, red, [(470, 230), (560, 215), (640, 330), (560, 340), (480, 320)], []),
        ([(752, 180, 1), (792, 235), (860, 280), (820, 390), (730, 440), (680, 440), (638, 352), (655, 318), (700, 250)], (234, 120, 42), red, [(660, 330), (720, 330), (760, 420), (690, 440)], []),
        ([(238, 260, 1), (330, 256), (440, 268), (540, 310), (560, 380), (500, 520), (430, 520), (270, 440), (242, 345)], orange, red, [(380, 390), (470, 400), (500, 500), (440, 510)], []),
        ([(303, 326, 1), (370, 304), (470, 297), (540, 320), (582, 420), (540, 520), (492, 500), (470, 430), (420, 380), (350, 345)], orange, deep, [(430, 320), (550, 340), (550, 480), (490, 450)], [((400, 312), (520, 325), (4, 34), 9)]),
        ([(524, 250, 1), (590, 300), (650, 360), (674, 410), (665, 490), (632, 572), (600, 500), (570, 400), (540, 310)], orange, red, [(600, 370), (660, 400), (650, 500), (625, 545), (595, 460)], []),
        ([(505, 384, 1), (550, 400), (585, 470), (618, 560), (620, 612), (590, 680), (556, 722), (538, 650), (530, 520), (512, 430)], orange, red, [(560, 520), (600, 560), (600, 650), (560, 700), (545, 620)], []),
        ([(695, 398, 1), (720, 425), (790, 500), (760, 600), (640, 730), (580, 705), (600, 640), (640, 570), (668, 490)], orange, deep, [(690, 470), (730, 520), (640, 660), (600, 680), (650, 580)], []),
        # The heart, behind the stamens.
        ([(420, 570), (470, 520), (530, 510), (548, 640), (560, 725), (470, 712), (380, 690)], (214, 112, 60), (170, 72, 44), [(470, 560), (540, 560), (545, 700), (450, 690)], []),
        ([(260, 725), (330, 700), (400, 680), (480, 700), (450, 765), (360, 772), (300, 758)], (232, 120, 46), deep, [(380, 700), (470, 700), (440, 760), (370, 760)], [((340, 712), (450, 712), (0, 34), 8)]),
        ([(74, 636, 1), (110, 621), (165, 622), (200, 660), (275, 728), (200, 722), (120, 668)], (222, 116, 50), red, [(150, 640), (210, 680), (250, 722), (180, 700)], []),
        ([(106, 718), (185, 765), (200, 790), (145, 797), (122, 760)], (190, 96, 62), red, [(140, 750), (190, 780), (150, 790)], []),
        ([(68, 482, 1), (110, 458), (190, 440), (290, 445), (390, 480), (457, 522), (420, 575), (390, 662), (340, 700), (285, 718), (240, 695), (160, 600), (110, 530)], yellow, orange, [(260, 455), (380, 480), (450, 525), (410, 560), (330, 510)], [((225, 456), (440, 530), (5, 46), 17), ((180, 560), (215, 620), (22, 26), 3)]),
        ([(82, 701, 1), (110, 695), (200, 720), (280, 740), (420, 770), (445, 792), (412, 832), (330, 842), (230, 810), (150, 742)], yellow, orange, [(270, 750), (430, 780), (410, 830), (320, 830)], [((250, 752), (420, 782), (4, 44), 15)]),
        ([(45, 832, 1), (100, 810), (180, 780), (260, 820), (340, 845), (412, 850), (418, 900), (370, 922), (300, 936), (200, 890), (120, 855)], yellow, deep, [(330, 850), (415, 855), (410, 905), (320, 930)], [((262, 828), (400, 858), (4, 52), 13)]),
        ([(480, 711), (520, 715), (560, 745), (620, 800), (520, 940), (430, 917), (417, 880), (425, 820), (445, 750)], yellow, orange, [(520, 730), (570, 770), (470, 900), (440, 880), (500, 800)], [((455, 790), (430, 880), (26, 6), 7)]),
        ([(154, 1082, 1), (200, 1045), (270, 990), (310, 945), (400, 910), (450, 930), (470, 1000), (340, 1130), (200, 1130), (166, 1104)], yellow, deep, [(330, 940), (420, 920), (400, 960), (320, 980)], [((300, 975), (240, 1040), (30, 22), 7)])
    ]
    whole = np.zeros_like(art.alpha)
    for petal in petals: whole = np.maximum(whole, art.mask(put(petal[0])))
    shadow(art, whole, 0.6)
    for outline, colour, shade, pool, hatching in petals:
        shape, inner = art.mask(put(outline)), art.mask(put(outline), 0.7)
        art.lay(shape, colour)
        art.lay(art.mask(put(pool), 1.1) * shape * np.clip(0.9 + art.cloud * 0.12, 0, 1) * 0.85, shade)
        # A pale bevel just inside the line, brightest at the tip.
        tip = np.array(put(outline[:1])[0][:2])
        v, u = np.mgrid[0:shape.shape[0], 0:shape.shape[1]] / FINE
        near = np.exp(-np.hypot(u + 148 - tip[0], v + 114 - tip[1]) / 5)
        art.lay(shape * step(0.93, 0.72, inner) * (0.18 + 0.75 * near), light)
        art.lay(shape * step(0.5, 1.9, art.cloud) * 0.22, light)
        for start, end, (dx, dy), count in hatching:
            for i in range(count):
                t = (i + art.dice.uniform(-0.25, 0.25)) / max(1, count - 1)
                hx, hy, long = start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t, art.dice.uniform(0.55, 1.1)
                art.ink(put([(hx, hy), (hx + dx * long * 0.5 + 2, hy + dy * long * 0.5), (hx + dx * long, hy + dy * long)]), shade, 0.3, 0.75, True)
        art.ink(put([*outline, outline[0]]), line, 0.62, 0.95)
    for bend, end in (((490, 590), (502, 516)), ((476, 590), (470, 520)), ((460, 620), (440, 590)), ((440, 640), (405, 606)), ((450, 660), (392, 660)), ((450, 685), (372, 702)), ((500, 600), (522, 545)), ((450, 672), (420, 688))):
        art.ink(put([(520, 690), bend, end]), (110, 50, 34), 0.32, 0.85)
        art.ink(put([(end[0] - 4, end[1] - 3), (end[0] + 1, end[1] + 1), (end[0] + 5, end[1] + 4)]), (236, 206, 186), 0.7, 0.95)
    # A heavier line round the whole flower.
    rim = np.asarray(Image.fromarray((whole * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.35 * FINE)), float) / 255
    art.lay(step(0.12, 0.5, rim) * step(0.98, 0.72, rim), line)
    art.save('flower')

def disc(name, colour, sizes):
    cover = np.clip((0.999 - r) * N / 2, 0, 1)
    rgba = np.dstack([np.clip(colour, 0, 255), cover * 255]).round().astype('uint8')
    for suffix, size, quality in sizes: Image.fromarray(rgba, 'RGBA').resize((size, size), Image.LANCZOS).save(OUT / f'token-{name}{suffix}.webp', quality=quality, method=6)

def face(kind, rosette): disc(kind, parchment(kind, rosette), [('', 1000, 78)] + ([('-small', 200, 84)] if kind == 'tb' else []))

JOBS = {
    'tb': lambda: face('tb', knotwork), 'bmr': lambda: face('bmr', compass), 'snv': lambda: face('snv', blossom), 'dune': lambda: face('dune', dunes),
    'reminder': lambda: disc('reminder', purple(), [('', 600, 80)]), 'bat': bat, 'lime': lime, 'buds': buds, 'lotus': lotus
}
for name in sys.argv[1:] or JOBS: JOBS[name]()
