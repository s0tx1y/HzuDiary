"""누운 그림을 몸·귀·눈으로 나눈다: python cut-usagi-lie.py 원본"""
import sys, os, json
from PIL import Image, ImageDraw, ImageChops
src = Image.open(sys.argv[1]).convert('RGBA'); src = src.resize((1932, round(src.height * 1932 / src.width)), Image.LANCZOS)
print('corner', src.getpixel((10, 10)), 'cream', src.getpixel((800, 1100)), file=sys.stderr)
if src.getpixel((10, 10))[3] > 200:  # 배경이 흰색이면 바깥쪽만 투명하게
    f = src.convert('RGB'); ImageDraw.floodfill(f, (0, 0), (255, 0, 255), thresh=12)
    src.putalpha(ImageChops.invert(Image.composite(Image.new('L', src.size, 255), Image.new('L', src.size, 0), f.convert('RGB').point(lambda v: v).split()[1].point(lambda v: 255 if v == 0 else 0))))
CREAM = src.getpixel((800, 1100)); INK = (5, 3, 4, 255)
EAR = [(560, 240), (980, 240), (980, 760), (936, 792), (930, 832), (700, 836), (690, 800), (648, 798), (560, 700)]
ear = Image.new('L', src.size, 0); ImageDraw.Draw(ear).polygon(EAR, fill=255)
eye = Image.new('L', src.size, 0); d = ImageDraw.Draw(eye)
for x, y, rx, ry in ((564, 1272, 70, 72), (924, 1282, 71, 70)): d.ellipse([x-rx, y-ry, x+rx, y+ry], fill=255)
def cut(m): o = src.copy(); o.putalpha(ImageChops.multiply(src.getchannel('A'), m)); return o
body = src.copy(); body.putalpha(ImageChops.multiply(src.getchannel('A'), ImageChops.invert(ear)))
under = Image.new('RGBA', src.size, (0, 0, 0, 0)); d = ImageDraw.Draw(under)
d.polygon([(660, 806), (960, 790), (1000, 900), (640, 900)], fill=CREAM); under.alpha_composite(body); body = under; d = ImageDraw.Draw(body)
for i in range(200):
    t = i / 199; x = 670 + 290 * t; y = 812 - 20 * t - 6 * (4 * t * (1 - t)); d.ellipse([x-9, y-9, x+9, y+9], fill=INK)
from PIL import ImageFilter
body.paste(CREAM, (0, 0), eye.filter(ImageFilter.MaxFilter(7)))
S = .064; box = {}
for n, im in {'lie': body, 'lie-ear': cut(ear), 'lie-eyes': cut(eye)}.items():
    b = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); c = im.crop(b); c = c.resize((c.width * 2 // 5, c.height * 2 // 5), Image.LANCZOS)
    c.save(os.path.join(os.path.dirname(__file__), '..', 'src', 'usagi', n + '.png'), optimize=True)
    box[n] = [round(60 + (b[0]-966)*S, 2), round(117 + (b[1]-1662)*S, 2), round((b[2]-b[0])*S, 2), round((b[3]-b[1])*S, 2)]
print(json.dumps(box))
