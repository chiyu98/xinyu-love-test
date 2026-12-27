# -*- coding: utf-8 -*-
"""生成心屿 PWA 图标（Pillow，4x 超采样）。
用法：python tests/make-icons.py
输出：assets/icons/icon-512.png, icon-192.png, icon-maskable-512.png, apple-touch-icon.png, favicon-32.png
"""
import math
import os
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "assets", "icons")
os.makedirs(OUT, exist_ok=True)

PAPER = (246, 240, 230, 255)
CARD = (255, 253, 248, 255)
INK = (36, 27, 34, 255)
CORAL = (241, 91, 74, 255)
GOLD = (243, 198, 90, 255)
SAGE = (47, 111, 94, 255)
SS = 4  # supersample


def heart_point(t):
    return (16 * math.sin(t) ** 3,
            -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) - 2.55)


def sparkle_points(cx, cy, r, pinch=0.3, rot_deg=0.0, n=4):
    pts = []
    for i in range(n * 2):
        ang = math.radians(rot_deg) + i * math.pi / n
        rad = r if i % 2 == 0 else r * pinch
        pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
    return pts


def draw_heart(d, cx, cy, width, rot_deg, fill, outline, outline_w):
    """cx/cy/width 为超采样画布像素；outline_w 为设计像素。"""
    s = width / 32.0
    r = math.radians(rot_deg)
    cr, sr = math.cos(r), math.sin(r)

    def mapped(t):
        x, y = heart_point(t)
        return (cx + (x * cr - y * sr) * s, cy + (x * sr + y * cr) * s)

    n = 240
    pts = [mapped(2 * math.pi * i / n) for i in range(n)]
    d.line(pts + [pts[0]], fill=outline, width=int(outline_w), joint="curve")
    d.polygon(pts, fill=fill)
    # 左上方一段奶白高光
    hl = [mapped(2 * math.pi * i / n) for i in range(46, 76)]
    d.line(hl, fill=(255, 248, 236, 175), width=int(max(4, width * 0.026)), joint="curve")


def draw_icon(size, maskable=False):
    S = 512 * SS
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if maskable:
        d.rectangle([0, 0, S, S], fill=PAPER)
        k = 0.74
        cx0 = cy0 = S / 2
    else:
        pad = 10 * SS
        d.rounded_rectangle([pad, pad, S - pad, S - pad], radius=116 * SS, fill=PAPER, outline=INK, width=20 * SS)
        d.rounded_rectangle([pad + 26 * SS, pad + 26 * SS, S - pad - 26 * SS, S - pad - 26 * SS],
                            radius=94 * SS, outline=(36, 27, 34, 26), width=3 * SS)
        k = 1.0
        cx0 = cy0 = S / 2

    def PX(v):
        return cx0 + (v - 256) * k * SS

    def PY(v):
        return cy0 + (v - 256) * k * SS

    def R(v):
        return v * k * SS

    # 背景装饰点阵（左上 + 右下）
    for gx, gy in [(86, 92), (368, 372)]:
        for r in range(2):
            for c in range(3):
                px, py = PX(gx + c * 20), PY(gy + r * 20)
                rr = R(3.2)
                d.ellipse([px - rr, py - rr, px + rr, py + rr], fill=(36, 27, 34, 56))

    # 金色圆盘（略偏右下），带墨色错位投影
    dcx, dcy = PX(262), PY(272)
    dr = R(140)
    d.ellipse([dcx - dr, dcy - dr + R(10), dcx + dr, dcy + dr + R(10)], fill=INK)
    d.ellipse([dcx - dr, dcy - dr, dcx + dr, dcy + dr], fill=GOLD)
    # 圆盘内圈虚线小点
    n = 26
    for i in range(n):
        ang = 2 * math.pi * i / n
        px = dcx + math.cos(ang) * (dr - R(22))
        py = dcy + math.sin(ang) * (dr - R(22))
        rr = R(3.4)
        d.ellipse([px - rr, py - rr, px + rr, py + rr], fill=(36, 27, 34, 66))

    # 爱心
    draw_heart(d, PX(250), PY(258), R(236), rot_deg=-7, fill=CORAL, outline=INK, outline_w=17 * k * SS)

    # 右上角四角星
    scx, scy = PX(398), PY(116)
    star = [(x, y) for x, y in sparkle_points(scx, scy, R(48), pinch=0.3, rot_deg=8)]
    d.line(star + [star[0]], fill=INK, width=int(12 * k * SS), joint="curve")
    d.polygon(star, fill=CARD)
    rr = R(6.5)
    d.ellipse([scx - rr, scy - rr, scx + rr, scy + rr], fill=CORAL)

    # 左下角两枚小圆点
    for dx, dy, rad, col in [(92, 384, 15, SAGE), (124, 410, 8, CORAL)]:
        px, py = PX(dx), PY(dy)
        rr = R(rad)
        d.ellipse([px - rr, py - rr, px + rr, py + rr], fill=INK)
        rr2 = max(1.0, rr - R(4.5))
        d.ellipse([px - rr2, py - rr2, px + rr2, py + rr2], fill=col)

    return img.resize((size, size), Image.LANCZOS)


def main():
    icon512 = draw_icon(512)
    icon512.save(os.path.join(OUT, "icon-512.png"), optimize=True)
    draw_icon(192).save(os.path.join(OUT, "icon-192.png"), optimize=True)
    draw_icon(180).save(os.path.join(OUT, "apple-touch-icon.png"), optimize=True)
    draw_icon(512, maskable=True).save(os.path.join(OUT, "icon-maskable-512.png"), optimize=True)
    draw_icon(32).save(os.path.join(OUT, "favicon-32.png"), optimize=True)
    print("icons written to", OUT)


if __name__ == "__main__":
    main()
