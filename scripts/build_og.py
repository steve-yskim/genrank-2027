"""페이지마다 공유 그림(1200x630)을 만든다: app/frontend/public/og/*.png"""
import json, pathlib, sys
from PIL import Image, ImageDraw, ImageFont
from fetch_genrank import ROOT

sys.stdout.reconfigure(encoding="utf-8")
D = json.loads((ROOT / "app/frontend/src/data/cars.json").read_text(encoding="utf-8"))
OUT = ROOT / "app/frontend/public/og"; OUT.mkdir(parents=True, exist_ok=True)
FONT = next((p for p in ("C:/Windows/Fonts/malgunbd.ttf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf") if pathlib.Path(p).exists()), None) or sys.exit("한글 글꼴이 없음")
F = lambda s: ImageFont.truetype(FONT, s)
km = lambda r: f"{r[0]:.0f}km" if r[0] == r[1] else f"{r[0]:.0f}~{r[1]:.0f}km"


def card(name, head, rows, foot):
    im = Image.new("RGB", (1200, 630), "#fff"); d = ImageDraw.Draw(im); d.rectangle((0, 0, 1200, 210), fill="#00623d")
    size = 64
    while max(d.textlength(l, font=F(size)) for l in head) > 1080: size -= 2
    for i, l in enumerate(head): d.text((60, 38 + i * 76), l, font=F(size), fill="#fff")
    top = max([c["cold"][1] for _, c in rows] + [1])
    for i, (label, c) in enumerate(rows):
        y = 246 + i * 62; w = 520 * c["cold"][1] / top
        d.text((60, y), label, font=F(34), fill="#17211c"); d.rounded_rectangle((400, y + 6, 400 + w, y + 40), 4, fill="#3b4340"); d.text((418 + w, y), km(c["cold"]), font=F(32), fill="#17211c")
    d.text((60, 575), foot, font=F(25), fill="#56635c"); im.save(OUT / f"{name}.png", optimize=True)


every = D["cars"] + list({c["key"]: c for l in D["lists"] for c in l["cars"] if c["key"] not in {x["key"] for x in D["cars"]}}.values())
by = {c["key"]: c for c in every}; foot = f"출처: GenRank.com {D['week']} · 막대는 겨울(저온) 인증 거리"
card("home", ["AI가 추천한 전기차,", "나의 출근길에도 맞을까?"], [(c["name"], c) for c in D["cars"][:5]], foot)
for c in every:
    others = [o for o in D["cars"] if o is not c][:3]
    card(c["key"], [c["name"], f"겨울에 {km(c['cold'])} 갑니다"], [(o["name"], o) for o in [c, *others]], foot)
for q in D["questions"]: card(q["slug"], [f"“{q['text']}”", "AI 답에 겨울 거리를 붙이면"], [(by[c["key"]]["name"], by[c["key"]]) for c in q["cars"][:5]], foot)
print("공유 그림", len(list(OUT.glob("*.png"))))
