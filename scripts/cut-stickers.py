"""흰 배경 그림을 스티커로 오린다. 테두리에 틈이 있어도 흰 몸이 뚫리지 않게 선을 이어 붙인 뒤 바깥만 지운다.
python cut-stickers.py 원본폴더 (9.png부터 NAMES 순서, 있는 것만)"""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'chiikawa'); os.makedirs(OUT, exist_ok=True)
NAMES = 'santa tree parka cocoa hachi-lens usagi-lens glasses books nurse hachi-nurse chii-nurse heart lying cry rest clover momo-clover momo-smile momo-sweat pout cool melt hachi-calm hachi-drop hachi-look sofa momo-tail momo-cry pillow peace headphone shark-hachi shark-chii orca sunfish dolphin chicken shrimp'.split()
# 선이 크게 비어 있는 곳을 막는 선 (740px 기준 좌표)
WALL = {'momo-tail': [[(127, 276), (112, 292), (92, 324), (78, 370), (72, 400), (92, 462)], [(150, 566), (147, 592)]],
        'momo-cry': [[(166, 392), (152, 432), (150, 462), (156, 492), (163, 530)], [(550, 392), (562, 432), (560, 462), (552, 492), (556, 526)], [(208, 575), (200, 602)], [(518, 588), (516, 610)]]}
TIGHT = {'dolphin': .86, 'shrimp': .84}  # 틈에 남은 배경까지 바짝 오릴 것
FULL = ('sofa', 'peace', 'cool', 'momo-tail')  # 그림이 가장자리에 닿는 것
THR = {'momo-smile': 7, 'momo-sweat': 12}
def grow(m, r):  # 정사각형 팽창을 누적합으로 빠르게
    for ax in (0, 1):
        c = np.cumsum(np.pad(m.astype(np.int32), [(r + 1, r) if i == ax else (0, 0) for i in (0, 1)]), axis=ax); n = m.shape[ax]
        m = (np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), ax) - np.take(c, np.arange(n), ax)) > 0
    return m
def flood(free):
    im = Image.fromarray((free * 255).astype('uint8')); im = im.point(lambda v: 255 if v else 0); ImageDraw.floodfill(im, (0, 0), 128); return np.array(im) == 128
def job(p):
    i, name = p
    im = Image.open(os.path.join(sys.argv[1], f'{9 + i}.png'))
    clear = 'A' in im.getbands() and im.getchannel('A').getextrema()[0] < 40
    if clear: w = Image.new('RGB', im.size, 'white'); w.paste(im, mask=im.getchannel('A')); im = w
    im = im.convert('RGB'); k = 740 / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    a = np.array(im).astype(int); bg = np.median(np.concatenate([a[4:12].reshape(-1, 3), a[:, 4:12].reshape(-1, 3)]), axis=0); P = 40
    if name in FULL: bg = np.array([255., 255, 255])
    a = np.pad(a, ((P, P), (P, P), (0, 0)), constant_values=0); pad = np.ones(a.shape[:2], bool); pad[P:-P, P:-P] = False; a[pad] = bg
    diff = np.abs(a - bg).max(2); fg = diff > THR.get(name, 20)
    e = P + 26; edge = np.ones_like(fg); edge[e:-e, e:-e] = False
    if name in FULL: edge[:] = pad  # 가장자리의 점과 잡티
    core = fg & ~edge; near = grow(core, 9); fg &= ~edge | near
    if name in ('parka', 'cocoa', 'hachi-calm', 'pillow', 'shrimp'): fg[P + 672:, P + 515:] = False
    # 점처럼 떨어진 잡음 제거: 진한 픽셀 근처만 남긴다
    if name not in FULL: fg &= grow(diff > (28 if name in ('momo-cry', 'dolphin') else THR.get(name, 0) and 9 or 45), 7)
    if name in WALL:
        wall = Image.new('L', fg.shape[::-1], 0); d = ImageDraw.Draw(wall)
        for l in WALL[name]: d.line([(x + P, y + P) for x, y in l], fill=255, width=5)
        fg |= np.array(wall) > 0
    shut = lambda r: grow(flood(~grow(fg, r)), r) & ~fg
    out = shut(13); body = (~out).sum()
    for r in (2, 4, 7, 10):  # 몸이 뚫리지 않는 가장 작은 틈 메우기를 쓴다
        o = shut(r)
        if (~o).sum() > body * TIGHT.get(name, .955): out = o; break
    band = grow(out, 2) & ~out; al = np.where(out, 0., 1.); t = np.clip(diff / 150, 0, 1); soft = band & (np.min(a, 2) < 252); al[soft] = np.maximum(t[soft], .0)
    if name in ('momo-smile', 'momo-sweat'): al[band & (diff < 40)] = .6
    c = a.astype(float); m = (al > .02) & (al < 1); c[m] = np.clip((a[m] - (1 - al[m])[:, None] * bg) / al[m][:, None], 0, 255)
    res = Image.fromarray(np.dstack([c, al * 255]).astype('uint8'), 'RGBA'); 
    # 얇은 흰 테두리: 둥글게 넓힌 모양을 뒤에 깐다
    m = Image.fromarray((np.where(al > .5, 255, 0)).astype('uint8')).filter(ImageFilter.GaussianBlur(5)).point(lambda v: max(0, min(255, (v - 28) * 9)))
    base = Image.new('RGBA', res.size, (255, 255, 255, 0)); base.putalpha(m); base.alpha_composite(res); res = base; al = np.array(res)[..., 3] / 255
    b = Image.fromarray(((al > .3) * 255).astype('uint8')).getbbox(); res = res.crop((b[0] - 3, b[1] - 3, b[2] + 3, b[3] + 3))
    z = 460 / max(res.size); res = res.resize((round(res.width * z), round(res.height * z)), Image.LANCZOS); res.save(os.path.join(OUT, name + '.webp'), quality=90, method=6); return name, res.size
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(6) as pool: print(json.dumps(dict(pool.map(job, [p for p in enumerate(NAMES) if os.path.exists(os.path.join(sys.argv[1], f'{9 + p[0]}.png'))]))))
