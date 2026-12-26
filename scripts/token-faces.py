"""Paints the token faces (parchment for characters, purple for reminders), their leaves and the setup flower into src/ui.
Run with Python, numpy and Pillow: python scripts/token-faces.py. Only needed after changing this file."""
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

def creases(seed, waves):
    """Thin wandering ridges, like crumpled skin."""
    return np.exp(-np.abs(noise(seed, 1.9, 2, waves)) * 9)

def medallion():
    """An interlaced rosette, to be pressed into the parchment: white is raised."""
    k = 2
    img = Image.new('L', (N * k, N * k), 0)
    d = ImageDraw.Draw(img)
    c = N * k / 2
    at = lambda radius, a: (c + radius * c * np.cos(a), c + radius * c * np.sin(a))
    def ring(radius, w, tone=255):
        d.ellipse([c - radius * c, c - radius * c, c + radius * c, c + radius * c], outline=tone, width=int(w * c))
    def band(points, w, tone=255):
        """A strap with a groove down its middle."""
        pts = [at(*p) for p in points] + [at(*points[0]), at(*points[1])]
        d.line(pts, fill=0, width=int(w * 1.7 * c), joint='curve')
        d.line(pts, fill=tone, width=int(w * c), joint='curve')
        d.line(pts, fill=60, width=int(w * 0.34 * c), joint='curve')
    ring(0.625, 0.02); ring(0.585, 0.007, 170)
    for i in range(32):
        a = i * np.pi / 16
        px, py = at(0.605, a); s = 0.006 * c
        d.ellipse([px - s, py - s, px + s, py + s], fill=200)
    turn = np.linspace(0, 2 * np.pi, 361)[:-1]
    for phase in (0, np.pi / 8):
        band([(0.44 + 0.125 * np.cos(8 * (t + phase)), t) for t in turn], 0.024, 230)
    for phase in (0, np.pi / 4):
        band([(0.55, phase + i * np.pi / 2 + np.pi / 4) for i in range(4)], 0.034)
    ring(0.3, 0.03); ring(0.3, 0.008, 60)
    band([(0.185 + 0.07 * np.cos(8 * t), t) for t in turn], 0.02, 220)
    ring(0.09, 0.02)
    return np.asarray(img.resize((N, N), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.6)), float) / 255

def parchment():
    # Skin: broad clouds, blotches, fibres and creases.
    clouds, blotch, grain, fibre = noise(1, 1.7, 1, 40), noise(2, 1.15, 5, 90), noise(3, 0.35, 60), noise(4, 0.9, 8, 260, (3.2, 1))
    crease = creases(5, 22) * step(-0.6, 1.2, noise(6, 2, 1, 10))
    base = np.ones((N, N, 3)) * (229, 216, 190)
    base = mix(base, (243, 235, 217), step(-0.2, 1.8, clouds) * 0.75)
    base = mix(base, (202, 178, 140), step(0.1, 2.2, -clouds) * 0.6)
    base = mix(base, (196, 168, 126), step(0.7, 2.4, blotch) * 0.42)
    base = mix(base, (247, 240, 225), step(0.8, 2.4, -blotch) * 0.4)
    # The rim is scorched unevenly: a wide stain, darker islands in it, then a burnt edge.
    ragged = r + 0.026 * noise(7, 1.4, 3, 60) + 0.018 * noise(8, 0.9, 12, 200)
    stain = step(0.76, 1.02, ragged)
    base = mix(base, (190, 150, 98), stain * 0.78)
    islands = step(0.35, 1.5, noise(9, 1.25, 5, 120)) * step(0.74, 0.92, ragged)
    base = mix(base, (150, 108, 66), islands * 0.5)
    base = mix(base, (112, 74, 42), step(0.93, 1.04, ragged) * 0.72)
    base = mix(base, (236, 220, 188), step(1.0, 2.2, noise(10, 1.1, 8, 160)) * step(0.8, 0.95, r) * 0.5)
    # The rosette wears away in places.
    pressed = medallion() * (0.72 + 0.28 * np.tanh(noise(11, 1.4, 3, 40)))
    base = mix(base, (190, 166, 128), blur(step(0.64, 0.6, r) * (1 - pressed), 2) * 0.17)
    base = mix(base, (250, 244, 231), pressed * 0.3)
    light = relief(pressed) * 95 + relief(blur(crease, 1)) * 60 + relief(noise(12, 1.25, 4, 170)) * 26
    base += light[..., None] * (1, 0.96, 0.86) + (grain * 2.6 + fibre * 2.2)[..., None]
    base = mix(base, (120, 84, 50), crease * 0.13)
    specks = step(3.1, 3.7, noise(13, 0.45, 30, 160))
    base = mix(base, (110, 76, 46), specks * 0.6)
    # A lit edge on the upper left and a shaded one opposite, as on thick card.
    edge = step(0.968, 0.992, r)
    lit = -(x * 0.6 + y * 0.8)
    return base + (edge * lit * 46)[..., None]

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
        ImageDraw.Draw(sheet).polygon(self.pixels(smooth(points)), fill=255)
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

    def ink(self, points, colour, wide=0.8, strength=0.9, taper=False):
        """A pen line that swells and thins."""
        line = np.array(self.pixels(smooth(points, False, 24)))
        sheet = Image.new('L', self.size)
        pen = ImageDraw.Draw(sheet)
        phase = self.dice.uniform(0, 6)
        for i, (x, y) in enumerate(line):
            t = i / max(1, len(line) - 1)
            r = wide * FINE / 2 * (0.82 + 0.3 * np.sin(phase + t * 9)) * ((0.25 + 0.75 * np.sin(np.pi * min(1, t + 0.15))) if taper else 1)
            pen.ellipse((x - r, y - r, x + r, y + r), fill=255)
        self.lay(np.asarray(sheet.filter(ImageFilter.GaussianBlur(1.6)), float) / 255 * strength * np.clip(0.95 + self.cloud * 0.12, 0, 1), colour)

    def save(self, name, pieces=1):
        rgba = np.dstack([np.clip(self.colour + (self.grain * 4)[..., None], 0, 255), np.clip(self.alpha, 0, 1) * 255]).round().astype('uint8')
        art = Image.fromarray(rgba, 'RGBA')
        art = art.resize((art.width // 2, art.height // 2), Image.LANCZOS)
        wide = art.width // pieces
        for i in range(pieces):
            art.crop((i * wide, 0, (i + 1) * wide, art.height)).save(OUT / f"token-{name}{f'-{i + 1}' if pieces > 1 else ''}.webp", quality=88, method=6)

def thorns():
    """The dark spikes of a night edition: broad at the rim, near-black at the edges, dusty lilac inside, with pale glints. Four on one sheet, 16 units apart."""
    art = Sprig(64, 26, (0, 0), 71)
    dark, body, pale = (50, 39, 41), (134, 117, 119), (222, 211, 212)
    shapes = [
        # One alone: open and pale inside, its tip off to the left.
        ([(-5.6, -2), (-5.6, 5), (-4.9, 9.5), (-3.4, 16), (-2.2, 23, 1), (-0.4, 17.5), (2.4, 12), (4.9, 6), (5.8, 0), (5.8, -2)], 0.35, [[(-2.6, 7), (-1.2, 7.4), (0.6, 3), (-0.4, 1.8)]], [(-1.6, 1), (-3, 8), (-2.4, 16)]),
        # The left one of a pair: almost black, broken by glints.
        ([(-3.2, -2), (-5.2, 4), (-5.4, 9), (-4.6, 14.5), (-5.6, 23, 1), (-2.4, 17.5), (1.2, 12), (4.4, 7.4), (4.6, 0), (4.6, -2)], 0.9, [[(-0.4, 7.6), (1.2, 7), (3.2, 1.8), (1.6, 1.6)], [(-3.4, 13), (-1.9, 12.4), (-1.8, 9.8), (-3.3, 10.4)], [(-3.2, 4.6), (-2.5, 4.9), (-2.4, 3.9)]], [(0.4, 0), (-1.5, 6), (-3.4, 15)]),
        # The right one: dusky, one glint high up.
        ([(-5.2, -2), (-5, 5), (-3.6, 11), (-2, 17), (-1.2, 22, 1), (1.2, 16), (4, 9.4), (5.6, 3), (5.8, -2)], 0.6, [[(-3.2, 5.4), (-1.2, 5.8), (-0.4, 2.2), (-2.8, 1.6)], [(-1.7, 10), (-0.4, 10.2), (-0.2, 8.2), (-1.5, 8)]], [(1.6, 0), (1.5, 7), (-0.4, 15)]),
        # At the sides: broader, its lower edge heavy.
        ([(-7, -2), (-6.6, 4), (-4.6, 10), (-2.2, 16), (-1.6, 23.5, 1), (0.6, 18), (3.6, 11), (6.2, 5), (7, -2)], 0.5, [[(-1.2, 5.6), (1.3, 5.2), (1.4, 1.8), (-0.6, 2)], [(-0.7, 11), (0.7, 10.4), (0.5, 8.2), (-0.9, 8.6)]], [(-4, 1), (-2.6, 9), (-1.6, 17)])
    ]
    for i, (outline, depth, glints, rib) in enumerate(shapes):
        put = lambda points: [(p[0] + 8 + 16 * i, *p[1:]) for p in points]
        shape = art.mask(put(outline))
        inner = art.mask(put(outline), 0.9)
        art.lay(shape * 0.97, body)
        art.lay(shape * depth * step(-0.9, 0.7, art.cloud + depth - 0.4) * 0.85, dark)
        art.lay(shape * step(0.98, 0.55, inner) * 0.9, dark)
        art.ink(put(rib), dark, 1.1, 0.75, True)
        for g in glints:
            art.wash(put(g), body, 0.75, 0.8, shape)
            art.lay(art.mask(put(g), 0.32) * shape * np.clip(0.85 + art.cloud * 0.07, 0, 1), pale)
        art.ink(put(outline), (42, 31, 33), 0.7, 0.85)
    art.save('leaf-dark', 4)

def leaflets():
    """Yellow-green leaves with dark edges and a rib. Four on one sheet, 16 units apart."""
    art = Sprig(64, 26, (0, 0), 83)
    edge, deep, body, light = (62, 58, 26), (126, 128, 42), (178, 178, 66), (220, 214, 118)
    shapes = [
        ([(-3, -2), (-5.2, 3), (-5.4, 8.5), (-3.6, 14), (-1.4, 18.5), (-0.4, 22.5, 1), (1.4, 18), (4, 13), (5.2, 7), (4.2, 1), (2.6, -2)], [(0, -2), (0.4, 7), (-0.2, 21)]),
        ([(-2.4, -2), (-5, 3), (-5.8, 8.5), (-4.8, 14), (-3.4, 18), (-3.6, 22.5, 1), (-0.4, 18), (2.8, 12.6), (4.2, 7), (3.8, 1), (2.8, -2)], [(0.4, -2), (-0.2, 7), (-3.2, 21)]),
        ([(-2.8, -2), (-4.2, 2), (-4.4, 7), (-2.6, 12.8), (0.6, 18), (3.2, 22, 1), (3.8, 17.6), (5.2, 13), (5.8, 7.6), (4.8, 2), (2.6, -2)], [(-0.2, -2), (0.6, 7), (2.9, 20.5)]),
        ([(-3.4, -2), (-6, 3), (-5.8, 9), (-3.4, 14.6), (-1, 18.6), (0.8, 23.5, 1), (2, 18), (4.6, 12.4), (6, 6.6), (4.8, 1), (3, -2)], [(0, -2), (-0.4, 8), (0.6, 22)])
    ]
    for i, (outline, rib) in enumerate(shapes):
        put = lambda points: [(p[0] + 8 + 16 * i, *p[1:]) for p in points]
        shape, inner = art.mask(put(outline)), art.mask(put(outline), 1)
        art.lay(shape * 0.96, body)
        # The half right of the rib lies in shade.
        art.wash(put([*rib, (9, 20), (9, -2)]), deep, 0.75, 0.25, shape)
        art.wash(put([(-3.6, 3), (-1.6, 2), (-1.4, 9), (-2.6, 12), (-4, 8)]), light, 0.85, 0.5, shape)
        art.lay(shape * step(0.95, 0.6, inner) * 0.4, deep)
        for y in (4, 8.5, 12.5):
            for side in (-1, 1): art.ink(put([(0.1, y - 1.5), (side * 2, y + 0.6), (side * 3.2, y + 2.6)]), edge, 0.35, 0.5, True)
        art.ink(put(rib), edge, 0.7, 0.85)
        art.ink(put(outline), edge, 0.85, 0.92)
    art.save('leaf-green', 4)

def flower():
    """The setup flower: loose, uneven petals of a lily running off the rim, one bright yellow in the middle, dark brown lines."""
    art = Sprig(54, 80, (148, 102), 95)
    # Outlines were measured on an enlarged photograph, at ten to a token unit.
    def put(points):
        out = []
        for p in points:
            x, y = (655 + p[0] / 2.286) / 4.375 - 100, (465 + p[1] / 2.286) / 4.275 - 100
            c, s = np.cos(0.042), np.sin(0.042)
            out.append((100 + 1.03 * (c * x - s * y), 100 + 1.03 * (s * x + c * y), *p[2:]))
        return out
    line = (120, 76, 40)
    petals = [
        # outline, colour, deeper colour with its pool, open lines
        ([(195, 14, 1), (258, 20), (322, 66), (372, 128), (330, 160), (262, 122), (208, 82)], (240, 196, 158), (222, 138, 92), [(300, 90), (380, 130), (330, 165), (270, 130)], [[(225, 45), (285, 82), (335, 130)]]),
        ([(330, 240), (338, 150), (368, 82), (402, 34, 1), (436, 72), (470, 60), (520, 120), (470, 280), (390, 400), (330, 420), (320, 330)], (236, 164, 128), (212, 112, 76), [(335, 240), (345, 160), (385, 130), (390, 220), (360, 320)], [[(398, 62), (384, 130), (352, 215)]]),
        ([(150, 210), (240, 100), (335, 100), (362, 190), (335, 330), (250, 440), (150, 400), (120, 330)], (222, 138, 72), (194, 96, 48), [(230, 150), (330, 160), (335, 260), (300, 340), (230, 390), (200, 300)], [[(250, 130), (300, 185), (318, 250)], [(215, 330), (260, 345), (300, 320)], [(280, 130), (318, 180)]]),
        ([(250, 118, 1), (300, 104), (352, 140), (356, 215), (318, 236), (290, 180)], (228, 150, 92), (200, 102, 58), [(300, 130), (350, 160), (345, 220), (310, 200)], [[(275, 126), (318, 160), (334, 212)]]),
        ([(206, 268), (262, 222), (330, 214), (346, 262), (306, 300), (240, 306)], (226, 144, 74), (196, 98, 48), [(270, 235), (335, 230), (330, 275), (270, 290)], [[(225, 262), (275, 250), (325, 246)], [(235, 288), (290, 276)]]),
        ([(170, 352), (220, 312), (300, 300), (322, 336), (276, 372), (212, 380)], (228, 146, 78), (194, 98, 50), [(240, 320), (305, 312), (300, 350), (240, 365)], [[(192, 350), (250, 334), (305, 326)]]),
        ([(116, 112, 1), (190, 90), (262, 96), (316, 152), (300, 205), (215, 214), (134, 204), (118, 156)], (236, 178, 92), (214, 122, 58), [(215, 130), (290, 135), (310, 190), (230, 205), (190, 175)], [[(150, 124), (215, 126), (272, 156)], [(140, 150), (205, 166), (262, 188)]]),
        ([(44, 352, 1), (58, 304), (112, 300), (180, 330), (170, 372), (104, 366)], (214, 144, 70), (178, 100, 46), [(100, 320), (175, 330), (165, 370), (110, 355)], [[(70, 336), (120, 340)]]),
        ([(28, 416, 1), (82, 388), (92, 346), (160, 366), (238, 392), (232, 436), (150, 452), (86, 436)], (243, 202, 130), (220, 142, 76), [(130, 372), (235, 390), (230, 440), (170, 420)], [[(82, 390), (150, 396), (215, 412)], [(95, 352), (140, 378), (205, 386)]]),
        ([(28, 234, 1), (78, 202), (150, 198), (222, 226), (222, 288), (176, 330), (110, 312), (62, 276)], (246, 200, 104), (232, 160, 72), [(170, 215), (222, 232), (215, 290), (175, 325), (165, 270)], [[(75, 238), (130, 246), (180, 262)]]),
        ([(232, 436), (240, 350), (274, 324), (318, 342), (330, 400), (280, 440)], (250, 214, 160), (236, 172, 116), [(285, 345), (325, 350), (320, 420), (290, 430)], [[(268, 350), (258, 410)]]),
        ([(104, 534, 1), (168, 482), (236, 432), (300, 400), (340, 430), (270, 520), (190, 560), (130, 550)], (250, 216, 164), (236, 170, 112), [(200, 480), (280, 425), (310, 430), (240, 510)], [[(140, 528), (200, 490), (262, 452)]])
    ]
    for outline, colour, deep, pool, lines in petals:
        shape, inner = art.mask(put(outline)), art.mask(put(outline), 1.2)
        # The petals below are darker next to one that lies on them.
        art.lay(art.mask(put(outline), 0.9) * (art.alpha > 0.5) * 0.35, (150, 78, 36))
        art.lay(shape * 0.98, colour)
        art.lay(art.mask(put(pool), 1.7) * shape * np.clip(0.95 + art.cloud * 0.16, 0, 1), deep)
        art.lay(shape * step(0.6, 1.8, art.cloud) * 0.22, (250, 222, 168))
        art.lay(shape * step(0.95, 0.55, inner) * 0.3, deep)
        for l in lines: art.ink(put(l), line, 0.5, 0.6, True)
        art.ink(put([*outline, outline[0]]), line, 0.85, 0.8)
    art.save('flower')

thorns()
leaflets()
flower()

for name, paint in (('character', parchment), ('reminder', purple)):
    colour = np.clip(paint(), 0, 255)
    # Cut round, with a soft edge.
    alpha = np.clip((1 - r) * N / 2, 0, 1) * 255
    face = Image.fromarray(np.dstack([colour, alpha]).round().astype('uint8'), 'RGBA')
    big = 1064 if name == 'character' else 600
    face.resize((big, big), Image.LANCZOS).save(OUT / f'token-{name}.webp', quality=82, method=6)
    if name == 'character': face.resize((200, 200), Image.LANCZOS).save(OUT / f'token-{name}-small.webp', quality=86, method=6)
