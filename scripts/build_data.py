"""화면에 쓸 자료(app/frontend/src/data/cars.json)를 만든다. 주 1회 실행.
GenRank 전기차 순위 앞쪽 몇 대에 인증 거리와 표시연비를 붙인다. 순위와 점수는 GenRank 값을 그대로 둔다."""
import collections, datetime, json, re, statistics, sys, urllib.request
from fetch_genrank import RAW, ROOT, env, get
from fetch_public import ev_all, fuel_all

sys.stdout.reconfigure(encoding="utf-8")
SHOW = 10
# 화면 이름, 순위·답변의 이름을 찾는 규칙, 인증·연비 자료의 모델명을 찾는 규칙
EV = [("캐스퍼 일렉트릭", r"캐스퍼|casper", r"캐스퍼|casper"), ("EV3", r"ev3", r"\bev3|ev3\b"), ("레이 EV", r"(?<![가-힣])레이|\bray\b", r"(?<![가-힣])레이|\bray\b"),
      ("돌핀", r"dolphin|돌핀", r"dolphin"), ("모델 Y", r"model\s*y|모델\s*y", r"model\s*y"), ("모델 3", r"model\s*3|모델\s*3", r"model\s*3"),
      ("아이오닉 5", r"(아이오닉|ioniq)\s*5", r"(아이오닉|ioniq)\s*5"), ("아이오닉 6", r"(아이오닉|ioniq)\s*6", r"(아이오닉|ioniq)\s*6"), ("아이오닉 9", r"(아이오닉|ioniq)\s*9", r"(아이오닉|ioniq)\s*9"),
      ("EX30", r"ex\s?30", r"ex\s?30"), ("EV6", r"ev6", r"\bev6|ev6\b"), ("EV5", r"ev5", r"\bev5|ev5\b"), ("EV9", r"ev9", r"\bev9|ev9\b"), ("EV4", r"\bev4", r"\bev4\b|\bev4\("),
      ("iX3", r"ix3", r"ix3"), ("코나 일렉트릭", r"코나|kona", r"코나|kona"), ("니로 EV", r"니로|niro", r"니로|niro"), ("토레스 EVX", r"토레스|torres", r"토레스|torres"), ("씨라이언 7", r"(sealion|씨라이언)\s*7", r"sealion\s*7"), ("아토 3", r"(atto|아토)\s*3", r"atto\s*3")]
KEY = {'캐스퍼 일렉트릭': 'casper-electric', 'EV3': 'ev3', '레이 EV': 'ray-ev', '돌핀': 'dolphin', '모델 Y': 'model-y', '모델 3': 'model-3', '아이오닉 5': 'ioniq-5', '아이오닉 6': 'ioniq-6', '아이오닉 9': 'ioniq-9', 'EX30': 'ex30', 'EV6': 'ev6', 'EV5': 'ev5', 'EV9': 'ev9', 'EV4': 'ev4', 'iX3': 'ix3', '코나 일렉트릭': 'kona-electric', '니로 EV': 'niro-ev', '토레스 EVX': 'torres-evx', '씨라이언 7': 'sealion-7', '아토 3': 'atto-3'}
num = lambda v: float(v) if re.fullmatch(r"\d+(\.\d+)?", v or "") else None
OUT = ROOT / "app/frontend/src/data/cars.json"
SPEC = ROOT / "data/specs.json"
FUELS = [("products-vehicles-cars", "아반떼 휘발유", r"아반떼", r"아반떼", "내연기관"), ("products-vehicles-cars", "아반떼 하이브리드", r"아반떼 하이브리드", r"아반떼", "하이브리드"), ("products-vehicles-suvs", "쏘렌토 하이브리드", r"쏘렌토", r"쏘렌토", "하이브리드")]


def ranges(p):
    """가장 최근 인증 연도의 트림별 (저온, 상온) 거리."""
    h = [(r["emiscertidate"][:4], num(r["dstchrrdistlowtmpcpx"]), num(r["dstchrrdistrtempcpx"])) for r in CERT if re.search(p, r["vehnm"], re.I)]
    h = [x for x in h if x[1] and x[2]]
    if not h: return None
    y = max(x[0] for x in h); t = [(c, w) for d, c, w in h if d == y]
    return {"year": y, "cold": [min(c for c, _ in t), max(c for c, _ in t)], "warm": [min(w for _, w in t), max(w for _, w in t)]}


def eff(p, kind):
    h = [r for r in FUEL if r["CAR_KIND"] != "화물차" and r["CAR_TYPE"] == kind and re.search(p, r["MODEL_NM"], re.I) and (kind == "전기" or "휘발유" in r["FUEL_NM"])]
    if not h: return None
    y = max(r["YEAR"] for r in h)
    return {"year": y, "value": round(statistics.mean(float(r["DISPLAY_EFF"]) for r in h if r["YEAR"] == y), 1)}


# 공공데이터가 막히면(해외 서버 등) 지난번에 뽑아 둔 값을 쓴다
try:
    CERT = [r for r in ev_all() if r["cartype"] != "이륜"]
    FUEL = fuel_all()
    if len(CERT) < 1000 or len(FUEL) < 3000: raise RuntimeError("자료가 너무 적음")
    spec = {"ev": {m[0]: [ranges(m[2]), eff(m[2], "전기")] for m in EV}, "fuel": {x[1]: eff(x[3], x[4]) for x in FUELS}}
    SPEC.write_text(json.dumps(spec, ensure_ascii=False, indent=1), encoding="utf-8")
except Exception as e:
    print("공공데이터를 못 받아 지난 값을 씀:", type(e).__name__, str(e)[:120])
    spec = json.loads(SPEC.read_text(encoding="utf-8"))

rank = get("rank_products-vehicles-ev", "categories/products-vehicles-ev/rankings", limit=100)
qs = [q["slug"] for q in get("questions_products-vehicles-ev", "categories/products-vehicles-ev/questions")["questions"] if q["status"] == "active"]
res = get("bulk_ev", "questions/results", slugs=",".join(qs))["results"]
seen = collections.defaultdict(lambda: collections.defaultdict(set)); n = winter = 0; Q = []
for r in res:
    n0, w0 = n, winter; ai = {m["model_id"]: m["name"] for m in r["models"]}
    for x in r["responses"]:
        t = x["response_text"] or ""
        if x["status"] != "ok" or not t: continue
        n += 1; winter += bool(re.search(r"겨울|저온|영하|한파|추운", t))
        for e in x["entities"] or []:
            for label, a, _ in EV:
                if e["role"] == "answer" and re.search(a, e["name"], re.I): seen[label][r["question"]["slug"]].add(ai[x["model_id"]])
    Q.append({"slug": r["question"]["slug"], "text": r["question"]["text"], "answers": n - n0, "winter": winter - w0})
text = {r["question"]["slug"]: r["question"]["text"] for r in res}
cars, done, skipped, gaps = [], set(), [], []  # gaps: 순위에서 건너뛴 번호와 까닭
for e in rank["rankings"]:
    m = next((m for m in EV if re.search(m[1], e["name"], re.I)), None)
    if len(cars) >= SHOW: break
    if not m: skipped.append((e["rank"], e["name"])); gaps.append({"rank": e["rank"], "full": e["name"]}); continue
    if m[0] in done:
        same = next((c for c in cars if c["name"] == m[0]), None)
        gaps.append({"rank": e["rank"], "full": e["name"], **({"same": same["rank"]} if same else {})}); continue
    done.add(m[0]); g, f = spec["ev"][m[0]]
    if not g or not f: skipped.append((e["rank"], e["name"], "자료 없음")); gaps.append({"rank": e["rank"], "full": e["name"]}); continue
    by = seen[m[0]]; best = max(by, key=lambda s: len(by[s]), default=None)
    cars.append({"key": KEY[m[0]], "name": m[0], "full": e["name"], "slug": e["slug"], "rank": e["rank"], **g, "eff": f["value"], "effYear": f["year"],
                 "ais": sorted({a for s in by.values() for a in s}), "q": best and {"slug": best, "text": text[best], "ais": sorted(by[best])}})
fuel = []
for cat, label, a, p, kind in FUELS:
    e = next((e for e in get(f"rank_{cat}", f"categories/{cat}/rankings", limit=100)["rankings"] if re.search(a, e["name"])), None)
    v = spec["fuel"][label]
    if e and v: fuel.append({"name": label, "full": e["name"], "slug": e["slug"], "cat": cat, "rank": e["rank"], "eff": v["value"]})
for q in Q:
    q["cars"] = sorted(({"key": c["key"], "ais": sorted(seen[c["name"]][q["slug"]])} for c in cars if seen[c["name"]].get(q["slug"])), key=lambda c: -len(c["ais"]))
try:
    oil = json.loads(urllib.request.urlopen("https://www.opinet.co.kr/api/avgAllPrice.do?out=json&code=" + env("OPINET_KEY"), timeout=20).read())["RESULT"]["OIL"]
    gas = next(o for o in oil if o["PRODCD"] == "B027"); price = {"gas": float(gas["PRICE"]), "gasDate": gas["TRADE_DT"]}
except Exception as e:
    print("기름값을 못 받아 지난 값을 씀:", type(e).__name__); old = json.loads(OUT.read_text(encoding="utf-8"))["price"]; price = {k: old[k] for k in ("gas", "gasDate")}
if len(cars) < SHOW or not n: sys.exit(f"자료가 모자라 고치지 않음: 차 {len(cars)}대, 답변 {n}개")
out = {"week": rank["week_start"], "built": datetime.date.today().isoformat(), "total": rank["total"], "answers": n, "winter": winter, "questions": Q,
       "price": {**price, "slow": 295, "fast": 393.1}, "cars": cars, "gaps": gaps, "fuel": fuel}
OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(out["week"], "답변", n, "겨울 언급", winter, "| 앞쪽에서 빠진 이름", skipped[:8])
for c in cars: print(c["rank"], c["name"], c["year"], c["cold"], c["warm"], c["eff"], len(c["ais"]), c["q"])
print(fuel, out["price"])
