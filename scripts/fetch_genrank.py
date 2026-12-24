"""GenRank 순위와 질문을 받아 data/raw에 저장한다. 이미 받은 것은 다시 부르지 않는다."""
import json, os, pathlib, sys, time, urllib.error, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
BASE = "https://www.genrank.com/api/v2/"
CATS = ["products-food-snacks", "products-food-chocolate", "products-food-frozen",
        "products-food-breakfast", "products-food-softdrinks", "products-food-energy-drinks"]


FRESH = os.environ.get("FRESH") == "1"


def env(name):
    if os.environ.get(name.upper()):
        return os.environ[name.upper()].strip()
    if not (ROOT / ".env").exists():
        sys.exit(f"{name} 이(가) 없음")
    for line in (ROOT / ".env").read_text(encoding="utf-8-sig").splitlines():
        k, _, v = line.partition("=")
        if k.strip() == name:
            return v.strip().strip("\"'")
    sys.exit(f".env에 {name} 이(가) 없음")


def get(name, path, **params):
    f = RAW / f"{name}.json"
    if f.exists() and not FRESH:
        return json.loads(f.read_text(encoding="utf-8"))
    url = BASE + path + "?" + urllib.parse.urlencode({"language": "ko", **params})
    req = urllib.request.Request(url, headers={"Authorization": "Bearer " + env("genrank_key"),
                                               "User-Agent": "contest-entry/0.1"})
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            body, h = json.load(r), r.headers
    except urllib.error.HTTPError as e:
        sys.exit(f"{path}: HTTP {e.code} {e.read()[:300].decode('utf8', 'replace')}")
    print(f"{name}: 남은 횟수 하루 {h['X-Quota-Remaining']}/{h['X-Quota-Limit']}, 분당 한도 {h['X-RateLimit-Limit']}")
    RAW.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(body, ensure_ascii=False), encoding="utf-8")
    time.sleep(2.2)
    return body


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    RAW.mkdir(parents=True, exist_ok=True)
    for c in CATS:
        r = get(f"rank_{c}", f"categories/{c}/rankings", limit=100)
        q = get(f"questions_{c}", f"categories/{c}/questions")
        print(f"\n## {r['category']['name_ko']} {r['week_start']} 전체 {r['total']}")
        print(", ".join(f"{x['rank']}.{x['name']}" for x in r["rankings"][:40]))
        for x in q["questions"]:
            print("  Q", x["slug"], "|", x["text"], "|", x.get("signals"))
