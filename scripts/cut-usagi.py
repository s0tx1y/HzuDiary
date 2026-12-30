"""보내준 토끼 그림 한 장을 움직일 수 있는 조각(src/usagi)으로 나눈다: python cut-usagi.py 원본"""
import sys, os, json
from PIL import Image, ImageDraw, ImageChops
src = Image.open(sys.argv[1]).convert('RGBA'); k = src.width / 1932
src = src.resize((1932, round(src.height / k)), Image.LANCZOS)
out = os.path.join(os.path.dirname(__file__), '..', 'src', 'usagi'); os.makedirs(out, exist_ok=True)
CREAM, INK, SS = (253, 238, 204, 255), (5, 5, 9, 255), 2
def mask(*polys):
    m = Image.new('L', src.size, 0); d = ImageDraw.Draw(m)
    for p in polys: d.polygon(p, fill=255)
    return m
def cut(m):
    o = src.copy(); o.putalpha(ImageChops.multiply(src.getchannel('A'), m)); return o
def erase(im, m): im.putalpha(ImageChops.multiply(im.getchannel('A'), ImageChops.invert(m)))
def stroke(im, pts, w):  # 부드러운 곡선(Catmull-Rom)을 둥근 붓으로 긋는다
    d = ImageDraw.Draw(im); p = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(p) - 2):
        for s in range(60):
            t = s / 60; q = [.5 * (2*p[i][a] + (p[i+1][a]-p[i-1][a])*t + (2*p[i-1][a]-5*p[i][a]+4*p[i+1][a]-p[i+2][a])*t*t + (3*p[i][a]-p[i-1][a]-3*p[i+1][a]+p[i+2][a])*t**3) for a in (0, 1)]
            d.ellipse([q[0]-w/2, q[1]-w/2, q[0]+w/2, q[1]+w/2], fill=INK)
EAR = [(820, 60), (1290, 60), (1290, 420), (1112, 609), (1030, 640), (840, 625), (838, 592)]
ARML = [(410, 1330), (466, 1340), (540, 1352), (575, 1380), (566, 1400), (545, 1440), (536, 1475), (410, 1475)]
ARMR = [(1436, 1400), (1540, 1400), (1540, 1530), (1440, 1532), (1380, 1524), (1376, 1500), (1420, 1470), (1356, 1450), (1356, 1428), (1385, 1420)]
FOOTL = [(700, 1700), (770, 1706), (850, 1680), (850, 1768), (870, 1840), (700, 1850)]
FOOTR = [(1330, 1700), (1390, 1720), (1395, 1830), (1290, 1810), (1262, 1770)]
FACE = [(610, 704), (1300, 690), (1345, 1130), (1310, 1240), (1000, 1240), (480, 1190), (480, 1010), (590, 960)]
EYEL = (735, 998, 74, 70); EYER = (1080, 1025, 76, 70)
fm = mask(FACE)
# 얼굴: 살색과 다른 만큼만 남긴다
diff = ImageChops.difference(src.convert('RGB'), Image.new('RGB', src.size, CREAM[:3])).split()
a = ImageChops.lighter(ImageChops.lighter(*diff[:2]), diff[2]).point(lambda v: 0 if v < 5 else min(255, (v - 4) * 12))
face = src.copy(); face.putalpha(ImageChops.multiply(a, fm))
em = Image.new('L', src.size, 0); d = ImageDraw.Draw(em)
for x, y, rx, ry in (EYEL, EYER): d.ellipse([x-rx, y-ry, x+rx, y+ry], fill=255)
# 눈과 볼이 닿은 곳: 볼 색은 눈에서 뺀다
pink = src.convert('HSV').split()[1].point(lambda v: 255 if 35 < v < 90 else 0); bright = src.convert('L').point(lambda v: 255 if 170 < v < 232 else 0)
em = ImageChops.subtract(em, ImageChops.multiply(pink, bright))
eyes = face.copy(); eyes.putalpha(ImageChops.multiply(face.getchannel('A'), em)); erase(face, em)
# 몸: 귀·팔·발·얼굴을 뺀 자리를 메운다
body = src.copy(); body.paste(CREAM, (0, 0), fm)
top = Image.new('RGBA', src.size, (0, 0, 0, 0))
for m in (mask(EAR), mask(FOOTL), mask(FOOTR), mask(ARML), mask(ARMR)): erase(body, m)
under = Image.new('RGBA', src.size, (0, 0, 0, 0)); d = ImageDraw.Draw(under)
d.polygon([(845, 604), (960, 596), (1060, 598), (1165, 618), (1165, 800), (845, 800)], fill=CREAM)
d.polygon([(480, 1320), (700, 1320), (700, 1600), (563, 1480), (520, 1400)], fill=CREAM); d.polygon([(1400, 1405), (1200, 1400), (1200, 1650), (1370, 1580), (1425, 1450)], fill=CREAM)
d.polygon([(745, 1690), (900, 1600), (900, 1800), (800, 1745)], fill=CREAM); d.polygon([(1350, 1650), (1200, 1650), (1180, 1790), (1300, 1735)], fill=CREAM)
under.alpha_composite(body); body = under
stroke(body, [(842, 594), (930, 585), (1010, 584), (1090, 592), (1168, 616)], 20)
stroke(body, [(470, 1322), (506, 1385), (536, 1432), (566, 1484)], 34); stroke(body, [(1440, 1400), (1420, 1460), (1398, 1525), (1368, 1590)], 34)
stroke(body, [(752, 1700), (800, 1735), (870, 1776)], 32); stroke(body, [(1210, 1795), (1280, 1762), (1345, 1690)], 34)
parts = {'body': body, 'ear': cut(mask(EAR)), 'arml': cut(mask(ARML)), 'armr': cut(mask(ARMR)), 'feet': cut(mask(FOOTL, FOOTR)), 'face': face, 'eyes': eyes}
S = .066; box = {}
for n, im in parts.items():
    b = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); c = im.crop(b); c = c.resize((max(1, c.width * 2 // 5), max(1, c.height * 2 // 5)), Image.LANCZOS)
    c.save(os.path.join(out, n + '.png'), optimize=True); box[n] = [round(60 + (b[0]-966)*S, 2), round(117 + (b[1]-1835)*S, 2), round((b[2]-b[0])*S, 2), round((b[3]-b[1])*S, 2)]
print(json.dumps(box))
