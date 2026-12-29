"""페이지마다 공유 그림(1200x630)을 만든다: app/frontend/public/og/*.png"""
import json, pathlib, re, sys
from PIL import Image, ImageDraw, ImageFont
from fetch_genrank import ROOT

sys.stdout.reconfigure(encoding="utf-8")
D = json.loads((ROOT / "app/frontend/src/data/cars.json").read_text(encoding="utf-8"))
OUT = ROOT / "app/frontend/public/og"; OUT.mkdir(parents=True, exist_ok=True)
FONT = next((p for p in ("C:/Windows/Fonts/malgunbd.ttf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf") if pathlib.Path(p).exists()), None) or sys.exit("한글 글꼴이 없음")
F = lambda s: ImageFont.truetype(FONT, s)
BRAND = str(ROOT / "app/frontend/public/fonts/newsreader-genrank.ttf")  # GenRank.com은 그 사이트 로고와 같은 글씨체로 적는다
km = lambda r: f"{r[0]:.0f}km" if r[0] == r[1] else f"{r[0]:.0f}~{r[1]:.0f}km"


def card(name, head, rows, foot, val=lambda c: c["cold"][1], text=lambda c: km(c["cold"])):
    im = Image.new("RGB", (1200, 630), "#fff"); d = ImageDraw.Draw(im); d.rectangle((0, 0, 1200, 210), fill="#00623d")
    size = 64
    while max(d.textlength(l, font=F(size)) for l in head) > 1080: size -= 2
    for i, l in enumerate(head): d.text((60, 38 + i * 76), l, font=F(size), fill="#fff")
    top = max([val(c) for _, c in rows] + [1])
    for i, (label, c) in enumerate(rows):
        y = 246 + i * 62; w = 520 * val(c) / top
        d.text((60, y), label, font=F(34), fill="#17211c"); d.rounded_rectangle((400, y + 6, 400 + w, y + 40), 4, fill="#3b4340"); d.text((418 + w, y), text(c), font=F(32), fill="#17211c")
    x = 60
    for t in re.split(r"(GenRank\.com)", foot):
        f = ImageFont.truetype(BRAND, 29) if t == "GenRank.com" else F(25)
        d.text((x, 600), t, font=f, fill="#56635c", anchor="ls"); x += d.textlength(t, font=f)
    im.save(OUT / f"{name}.png", optimize=True)


every = D["cars"] + list({c["key"]: c for l in D["lists"] for c in l["cars"] if c["key"] not in {x["key"] for x in D["cars"]}}.values())
by = {c["key"]: c for c in every}; foot = f"출처: GenRank.com {D['week']} · 막대는 겨울(저온) 인증 거리"
# 첫 화면의 공유 그림 home.png는 로고 그림이라 여기서 만들지 않는다
for c in every:
    others = [o for o in D["cars"] if o is not c][:3]
    card(c["key"], [c["name"], f"겨울에 {km(c['cold'])} 갑니다"], [(o["name"], o) for o in [c, *others]], foot)
for q in D["questions"]: card(q["slug"], [f"“{q['text']}”", "AI 답에 겨울 거리를 붙이면"], [(by[c["key"]]["name"], by[c["key"]]) for c in q["cars"][:5]], foot)
for k, n in (("ev", "전기차"), ("cars", "승용차"), ("suvs", "SUV")):
    head = [f"AI 추천 {n}", "출퇴근 거리별 총 예상비용"]
    if k == "ev": card("c-ev", head, [(c["name"], c) for c in D["cars"][:5]], foot)
    else: card(f"c-{k}", head, [(c["name"], c) for c in D["fuel"] if c["cat"].endswith("-" + k)][:5], f"출처: GenRank.com {D['week']} · 막대는 표시연비", lambda c: c["eff"], lambda c: f"{c['eff']}km/L")
print("공유 그림", len(list(OUT.glob("*.png"))))
