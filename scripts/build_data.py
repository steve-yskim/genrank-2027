"""화면에 쓸 자료(app/frontend/src/data/cars.json)를 만든다. 주 1회 실행.
GenRank 전기차 순위 앞쪽 몇 대에 인증 거리와 표시연비를 붙인다. 순위와 점수는 GenRank 값을 그대로 둔다."""
import collections, datetime, json, math, re, statistics, sys, urllib.request
from fetch_genrank import RAW, ROOT, env, get
from fetch_public import ev_all, fuel_all
from told import check, count

sys.stdout.reconfigure(encoding="utf-8")
SHOW = 10
DEEP = 20  # 질문마다 순위의 앞 20위까지만 본다
# 화면 이름, 순위·답변의 이름을 찾는 규칙, 인증·연비 자료의 모델명을 찾는 규칙
EV = [("캐스퍼 일렉트릭", r"캐스퍼|casper", r"캐스퍼|casper"), ("EV3", r"ev3", r"\bev3|ev3\b"), ("레이 EV", r"(?<![가-힣])레이|\bray\b", r"(?<![가-힣])레이|\bray\b"),
      ("돌핀", r"dolphin|돌핀", r"dolphin"), ("모델 Y", r"model\s*y|모델\s*y", r"model\s*y"), ("모델 3", r"model\s*3|모델\s*3", r"model\s*3"),
      ("아이오닉 5", r"(아이오닉|ioniq)\s*5", r"(아이오닉|ioniq)\s*5"), ("아이오닉 6", r"(아이오닉|ioniq)\s*6", r"(아이오닉|ioniq)\s*6"), ("아이오닉 9", r"(아이오닉|ioniq)\s*9", r"(아이오닉|ioniq)\s*9"),
      ("EX30", r"ex\s?30", r"ex\s?30"), ("EV6", r"ev6", r"\bev6|ev6\b"), ("EV5", r"ev5", r"\bev5|ev5\b"), ("EV9", r"ev9", r"\bev9|ev9\b"), ("EV4", r"\bev4", r"\bev4\b|\bev4\("),
      ("iX3", r"ix3", r"ix3"), ("코나 일렉트릭", r"코나|kona", r"코나|kona"), ("니로 EV", r"니로|niro", r"니로|niro"), ("토레스 EVX", r"토레스|torres", r"토레스|torres"), ("씨라이언 7", r"(sealion|씨라이언)\s*7", r"sealion\s*7"), ("아토 3", r"(atto|아토)\s*3", r"atto\s*3"),
      ("폴스타 4", r"(polestar|폴스타)\s*4", r"polestar\s*4"), ("폴스타 2", r"(polestar|폴스타)\s*2", r"polestar\s*2"), ("모델 X", r"model\s*x|모델\s*x", r"model\s*x"), ("i5", r"\bi5\b", r"\bi5\b"), ("i4", r"\bi4\b", r"\bi4\b"), ("iX", r"\bix\b", r"\bix\b"), ("ID.4", r"\bid\.?\s*4", r"\bid\.?\s*4"), ("ID.5", r"\bid\.?\s*5", r"\bid\.?\s*5"), ("Q4 e-트론", r"\bq4\b", r"\bq4\b"), ("GV60", r"gv60", r"gv60"), ("EQB", r"eqb", r"eqb"),
      ("iX1", r"\bix1\b", r"\bix1\b"), ("EQA", r"eqa", r"eqa"), ("EQE", r"\beqe\b(?!.*suv)", r"\beqe 350 ?\+ *$"), ("EQS", r"\beqs\b(?!.*suv)", r"\beqs 400"), ("씰", r"\bseal\b|씰", r"\bseal\b"), ("일렉트리파이드 G80", r"electrified\s*g80|일렉트리파이드\s*g80", r"^G80 Electrified"),
      ("무쏘 EV", r"(무쏘|musso)\s*ev", r"musso\s*ev"), ("미니 쿠퍼 SE", r"(mini|미니)\s*(cooper|쿠퍼)\s*se", r"mini\s*cooper\s*se")]
KEY = {'캐스퍼 일렉트릭': 'casper-electric', 'EV3': 'ev3', '레이 EV': 'ray-ev', '돌핀': 'dolphin', '모델 Y': 'model-y', '모델 3': 'model-3', '아이오닉 5': 'ioniq-5', '아이오닉 6': 'ioniq-6', '아이오닉 9': 'ioniq-9', 'EX30': 'ex30', 'EV6': 'ev6', 'EV5': 'ev5', 'EV9': 'ev9', 'EV4': 'ev4', 'iX3': 'ix3', '코나 일렉트릭': 'kona-electric', '니로 EV': 'niro-ev', '토레스 EVX': 'torres-evx', '씨라이언 7': 'sealion-7', '아토 3': 'atto-3',
       '폴스타 4': 'polestar-4', '폴스타 2': 'polestar-2', '모델 X': 'model-x', 'i5': 'bmw-i5', 'i4': 'bmw-i4', 'iX': 'bmw-ix', 'ID.4': 'id-4', 'ID.5': 'id-5', 'Q4 e-트론': 'q4-e-tron', 'GV60': 'gv60', 'EQB': 'eqb', 'iX1': 'bmw-ix1', 'EQA': 'eqa', 'EQE': 'eqe', 'EQS': 'eqs', '씰': 'byd-seal', '일렉트리파이드 G80': 'g80-electrified', '무쏘 EV': 'musso-ev', '미니 쿠퍼 SE': 'mini-cooper-se'}
num = lambda v: float(v) if re.fullmatch(r"\d+(\.\d+)?", v or "") else None
OUT = ROOT / "app/frontend/src/data/cars.json"
SPEC = ROOT / "data/specs.json"
PRICES = json.loads((ROOT / "data/prices.json").read_text(encoding="utf-8"))  # 차값은 손으로 확인해 적는다
EN = {"싼타페": "santa fe", "팰리세이드": "palisade", "쏘렌토": "sorento", "투싼": "tucson", "코나": "kona", "니로": "niro", "스포티지": "sportage", "셀토스": "seltos", "쏘나타": "sonata", "그랜저": "grandeur", "아반떼": "avante"}
# 휘발유와 하이브리드: 순위 카테고리, 화면 이름, 차 이름, 연비 자료의 종류
FUELS = [("products-vehicles-" + cat, n, n.replace(" 하이브리드", ""), "하이브리드" if "하이브리드" in n else "내연기관") for cat in ("cars", "suvs") for n in PRICES[cat]]
HEV = re.compile(r"하이브리드|hybrid|hev", re.I)


def is_car(name, base, kind):
    """순위의 이름이 이 차인가. 전기차와 다른 종류의 같은 차는 거른다."""
    if re.search(r"일렉트릭|electric|\bev\b|\bN\b", name, re.I) or bool(HEV.search(name)) != (kind == "하이브리드"): return False
    return bool(re.search(rf"(?<![가-힣A-Za-z]){base}(?![가-힣A-Za-z0-9])" + (rf"|\b{EN[base]}\b" if base in EN else ""), name, re.I))


def ranges(p, only=None):
    """가장 최근 인증 연도의 트림별 (저온, 상온) 거리. 변경인증에는 거리가 비어 있으므로, 같은 인증번호의 원래 값을 그해 것으로 본다."""
    new = {}
    for r in CERT: new[r["emiscertino"]] = max(new.get(r["emiscertino"], ""), r["emiscertidate"][:4])
    h = [(new[r["emiscertino"]], num(r["dstchrrdistlowtmpcpx"]), num(r["dstchrrdistrtempcpx"]), r["vehnm"].strip()) for r in CERT if re.search(p, r["vehnm"], re.I)]
    h = [x for x in h if x[1] and x[2]]
    if not h: return None
    y = max(x[0] for x in h); t = [(c, w) for d, c, w, n in h if d == y and (not only or re.search(only, n, re.I))]  # only: 차값을 적은 트림의 모델명만
    if not t: return None
    return {"year": y, "cold": [min(c for c, _ in t), max(c for c, _ in t)], "warm": [min(w for _, w in t), max(w for _, w in t)]}


def eff(p, kind):
    h = [r for r in FUEL if r["CAR_TYPE"] == kind and re.search(p, r["MODEL_NM"], re.I) and (kind == "전기" or "휘발유" in r["FUEL_NM"])]
    h = [r for r in h if r["CAR_KIND"] != "화물차"] or h  # 레이 밴 같은 화물 트림은 빼고, 무쏘 EV처럼 화물차뿐이면 그대로 쓴다
    if not h: return None
    n = collections.Counter(r["YEAR"] for r in h)
    y = max([y for y in n if n[y] >= 3] or n)  # 최신 연도에 한두 트림만 있으면 치우치므로 3개 이상인 해를 쓴다
    cc = [int(r["ENGINE_DISPLACEMENT"]) for r in h if r["YEAR"] == y and (r["ENGINE_DISPLACEMENT"] or "").isdigit() and int(r["ENGINE_DISPLACEMENT"])]
    return {"year": y, "value": round(statistics.mean(float(r["DISPLAY_EFF"]) for r in h if r["YEAR"] == y), 1), **({"cc": min(cc)} if cc else {})}  # 배기량은 자동차세에 쓴다. 엔진이 여럿이면 차값을 적은 작은 엔진


# 공공데이터가 막히면(해외 서버 등) 지난번에 뽑아 둔 값을 쓴다
try:
    CERT = [r for r in ev_all() if r["cartype"] != "이륜"]
    FUEL = fuel_all()
    if len(CERT) < 1000 or len(FUEL) < 3000: raise RuntimeError("자료가 너무 적음")
    spec = {"ev": {m[0]: [ranges(m[2]), eff(m[2], "전기"), [ranges(m[2], x["cert"]) for x in PRICES["ev"].get(KEY[m[0]], [])]] for m in EV}, "fuel": {**{n: eff(rf"(?<![가-힣A-Za-z]){p}", k) for _, n, p, k in FUELS}, **{m["name"]: eff(m["eff"], m["type"]) for m in PRICES["more"]}}}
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
    done.add(m[0]); g, f = spec["ev"][m[0]][:2]
    if not g or not f: skipped.append((e["rank"], e["name"], "자료 없음")); gaps.append({"rank": e["rank"], "full": e["name"]}); continue
    by = seen[m[0]]; best = max(by, key=lambda s: len(by[s]), default=None)
    cars.append({"key": KEY[m[0]], "name": m[0], "full": e["name"], "slug": e["slug"], "rank": e["rank"], "prev": e.get("previous_rank"), **g, "eff": f["value"], "effYear": f["year"],
                 "ais": sorted({a for s in by.values() for a in s}), "q": best and {"slug": best, "text": text[best], "ais": sorted(by[best])}})
# 질문 하나의 순위는 API에 없어 GenRank 방법론 3.2의 식으로 계산한다: 가중치 / (1 + log10(순위))의 4주 평균.
# 질문 점수를 모두 더하면 전기차 순위의 점수가 되므로 그 값과 맞춰 본다
# 같은 식을 한 주 앞으로 옮기면 지난주 순위가 된다
lists, total, said = [], collections.Counter(), []  # said: 최근 4주의 답 (주, 글, 추천한 이름들)
for r in res:
    slug, W, score, ent = r["question"]["slug"], {m["model_id"]: m["weight"] for m in r["models"]}, collections.Counter(), {}
    last = collections.Counter()
    for i in range(5):
        w = str(datetime.date.fromisoformat(r["week_start"]) - datetime.timedelta(7 * i))
        for x in get(f"q_{slug}_{w}", f"questions/{slug}/results", week=w)["responses"]:
            if i < 4 and x["status"] == "ok" and x["response_text"]: said.append((w, x["response_text"], [e["name"] for e in x["entities"] or [] if e["role"] == "answer"]))
            for e in x["entities"] or []:
                ent[e["id"]] = e
                if not e["rank"]: continue
                p = W.get(x["model_id"], 0) * 25 / (1 + math.log10(e["rank"]))
                if i < 4: score[e["id"]] += p
                if i > 0: last[e["id"]] += p
    before = {id: k for k, (id, _) in enumerate(last.most_common(), 1)}
    total.update(score); lc, lg = [], []
    for k, (id, _) in enumerate(score.most_common(DEEP), 1):
        e = ent[id]; m = next((m for m in EV if re.search(m[1], e["name"], re.I)), None)
        if re.search(r"슈퍼차저|supercharger", e["name"], re.I): continue  # 차가 아님
        if not m or not all(spec["ev"][m[0]][:2]): lg.append({"rank": k, "full": e["name"]}); continue
        same = next((c for c in lc if c["name"] == m[0]), None)
        if same: lg.append({"rank": k, "full": e["name"], "same": same["rank"]}); continue
        if len(lc) < SHOW: lc.append({"key": KEY[m[0]], "name": m[0], "full": e["name"], "slug": e["slug"], "rank": k, "prev": before.get(id), **spec["ev"][m[0]][0], "eff": spec["ev"][m[0]][1]["value"]})
    lists.append({"slug": slug, "text": text[slug], "cars": lc, "gaps": lg})
    print(text[slug], [(c["rank"], c["name"]) for c in lc], "| 자료 없음", [(g["rank"], g["full"]) for g in lg if "same" not in g])
off = [(e["name"], e["score"], round(total[e["id"]], 1)) for e in rank["rankings"][:30] if abs(e["score"] - total[e["id"]]) > .2]
print("전기차 순위 앞 30개 가운데 점수가 다른 이름", off)
# 종합 1위 차를 추천한 답 가운데 그 차의 겨울 거리를 km로 알려 준 답
print(check()); top = next(m for m in EV if m[0] == cars[0]["name"])
told = {"key": cars[0]["key"], "from": min(w for w, *_ in said), "to": max(w for w, *_ in said), **count([(t, names) for _, t, names in said], top[1], [m[1] for m in EV if m is not top])}
print("AI 답에서 센 값", told)
every = list({c["key"]: c for l in [{"cars": cars}, *lists] for c in reversed(l["cars"])}.values())
every = cars + [c for c in every if c["key"] not in {x["key"] for x in cars}]
fuel = []
for cat, label, base, kind in FUELS:
    e = next((e for e in get(f"rank_{cat}", f"categories/{cat}/rankings", limit=100)["rankings"] if is_car(e["name"], base, kind)), None)
    v = spec["fuel"].get(label)
    if e and v: fuel.append({"name": label, "full": e["name"], "slug": e["slug"], "cat": cat, "kind": "hev" if kind == "하이브리드" else "gas", "rank": e["rank"], "eff": v["value"], "cc": PRICES["cc"].get(label, v["cc"]), "lv": PRICES[cat.rsplit("-", 1)[1]][label]})
    else: print("비용 비교에서 빠짐:", label, "순위" if not e else "연비")
for m in PRICES["more"]:
    cat = "products-vehicles-" + m["cat"]
    e = next((e for e in get(f"rank_{cat}", f"categories/{cat}/rankings", limit=100)["rankings"] if re.search(m["find"], e["name"], re.I)), None)
    if m.get("wait") and (not e or e["rank"] > 10): continue  # 예비 차: 가격만 적어 두고, 순위가 10위 안에 들면 비교한다
    v = spec["fuel"].get(m["name"])
    if e and v: fuel.append({"name": m["name"], "full": e["name"], "slug": e["slug"], "cat": cat, "kind": m["kind"], "rank": e["rank"], "eff": v["value"], "cc": v["cc"], "lv": m["lv"]})
    else: print("비용 비교에서 빠짐:", m["name"], "순위" if not e else "연비")
fuel.sort(key=lambda f: f["rank"])
def top10(cat):
    """첫 화면 팝업의 1~10위. 비용을 계산하지 않는 차도 빠뜨리지 않는다. 이름은 화면에서 쓰는 짧은 이름, 같은 차의 다른 트림은 트림까지 적는다"""
    known, out = {f["slug"]: f["name"] for f in fuel if f["cat"] == cat}, []
    for e in get(f"rank_{cat}", f"categories/{cat}/rankings", limit=100)["rankings"][:10]:
        m = next((m for m in EV if re.search(m[1], e["name"], re.I)), None)
        name = known.get(e["slug"]) or (m and m[0]) or e["name"].split(" ", 1)[-1]
        if m and any(x["name"] == name for x in out): name = f"{name} {(re.sub(m[1], '', e['name'], flags=re.I).split() or [e['name']])[-1]}"
        out.append({"rank": e["rank"], "name": name, "slug": e["slug"]})
    return {"cat": cat, "cars": out}
tops = [top10("products-vehicles-" + c) for c in ("ev", "cars", "suvs")]
for t in tops: print(t["cat"], [(c["rank"], c["name"]) for c in t["cars"]])
overall = {}  # 전기차 종합 순위(100위까지). 이름이 여럿이면 가장 앞선 것
for e in rank["rankings"]:
    m = next((m for m in EV if re.search(m[1], e["name"], re.I)), None)
    if m: overall.setdefault(KEY[m[0]], e["rank"])
for l in [{"cars": cars}, *lists]:
    for c in l["cars"]:
        c["all"] = overall.get(c["key"])
        # 트림마다 차값, 보조금, 인증 거리. 그 트림의 인증 자료를 못 찾으면 차 전체의 거리를 쓴다
        if c["key"] in PRICES["ev"]: c["lv"] = [{**{k: x[k] for k in ("trim", "price", "aid", "swap")}, **{k: (r or c)[k] for k in ("cold", "warm")}} for x, r in zip(PRICES["ev"][c["key"]], spec["ev"][c["name"]][2])]
print("차값 없는 전기차", sorted({c["name"] for l in [{"cars": cars}, *lists] for c in l["cars"] if "lv" not in c}))
print("트림 거리를 못 찾은 차", [k for k, v in spec["ev"].items() if None in v[2]])
for q in Q:
    q["cars"] = sorted(({"key": c["key"], "ais": sorted(seen[c["name"]][q["slug"]])} for c in every if seen[c["name"]].get(q["slug"])), key=lambda c: -len(c["ais"]))
try:
    oil = json.loads(urllib.request.urlopen("https://www.opinet.co.kr/api/avgAllPrice.do?out=json&code=" + env("OPINET_KEY"), timeout=20).read())["RESULT"]["OIL"]
    gas = next(o for o in oil if o["PRODCD"] == "B027"); price = {"gas": float(gas["PRICE"]), "gasDate": gas["TRADE_DT"]}
except Exception as e:
    print("기름값을 못 받아 지난 값을 씀:", type(e).__name__); old = json.loads(OUT.read_text(encoding="utf-8"))["price"]; price = {k: old[k] for k in ("gas", "gasDate")}
if len(cars) < SHOW or not n: sys.exit(f"자료가 모자라 고치지 않음: 차 {len(cars)}대, 답변 {n}개")
out = {"week": rank["week_start"], "built": datetime.date.today().isoformat(), "total": rank["total"], "answers": n, "winter": winter, "told": told, "questions": Q,
       "price": {**price, "slow": 295, "fast": 393.1, "checked": PRICES["checked"]}, "cars": cars, "gaps": gaps, "lists": lists, "fuel": fuel, "tops": tops}
OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(out["week"], "답변", n, "겨울 언급", winter, "| 앞쪽에서 빠진 이름", skipped[:8])
for c in cars: print(c["rank"], c["name"], c["year"], c["cold"], c["warm"], c["eff"], len(c["ais"]), c["q"])
print(fuel, out["price"])
