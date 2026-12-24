"""공공데이터 호출. 키는 .env의 DATA_GO_KR_KEY에서만 읽고 출력하지 않는다."""
import json, sys, urllib.error, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from fetch_genrank import FRESH, RAW, env

HACCP = "https://apis.data.go.kr/B553748/CertImgListServiceV3/getCertImgListServiceV3"
EV = "https://apis.data.go.kr/1480523/KencisEV/getEVCert"


def call(url, **p):
    key = urllib.parse.unquote(env("DATA_GO_KR_KEY"))
    try:
        with urllib.request.urlopen(url + "?" + urllib.parse.urlencode({"serviceKey": key, **p}), timeout=40) as r:
            return r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"HTTP {e.code} " + " ".join(e.read().decode("utf-8", "replace").replace(key, "<키>").split())[:250]) from None


def ev_all():
    """국산(2)과 수입(1) 전기차 인증 자료 전체."""
    f = RAW / "ev_cert.json"
    if f.exists() and not FRESH:
        return json.loads(f.read_text(encoding="utf-8"))
    rows = []
    for g in ("2", "1"):
        page = 1
        while True:
            root = ET.fromstring(call(EV, pageNo=page, numOfRows=500, gubun=g))
            items = [{c.tag: (c.text or "").strip() for c in i} | {"gubun": g} for i in root.iter("item")]
            rows += items
            total = int(root.findtext(".//totalCount") or 0)
            print("전기차 구분", g, "쪽", page, "받음", len(items), "전체", total)
            page += 1
            if not items or sum(r["gubun"] == g for r in rows) >= total or page > 20:
                break
    if rows:
        f.write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
    return rows


def fuel_all():
    """한국에너지공단 표시연비 전체. 한 번에 100건까지만 온다."""
    f = RAW / "fuel_eff.json"
    if f.exists() and not FRESH:
        return json.loads(f.read_text(encoding="utf-8"))
    rows, page, total = [], 1, 1
    while len(rows) < total and page < 100:
        b = json.loads(call("https://apis.data.go.kr/B553530/CAREFF/CAREFF_LIST", pageNo=page, numOfRows=100, apiType="json"))["response"]["body"]
        total, page = int(b["totalCount"]), page + 1
        rows += b["items"]["item"]
    f.write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
    return rows


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    try:
        t = call(HACCP, prdlstNm="새우깡", returnType="json", numOfRows=2, pageNo=1)
        print("식품", t[:2500])
    except RuntimeError as e:
        print("식품 실패", e)
    try:
        ev = ev_all()
        print("전기차", len(ev), "건 |", ev[:2])
    except RuntimeError as e:
        print("전기차 실패", e)
