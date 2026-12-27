"""AI가 어떤 차를 추천하면서 그 차의 겨울 거리를 km로 알려 주었는지 센다. build_data.py가 매주 최근 4주의 답으로 부른다.
셀 때마다 아래 예문으로 규칙부터 확인한다. 따로 확인하려면: python scripts/told.py"""
import re

SENT = r"(?<=[.!?])\s+|(?<=[다요]\.)"
WINTER = re.compile(r"겨울|저온|영하|한파|추운|추위|동절기")
KM = re.compile(r"\d{2,3}(\.\d+)?\s*(km|㎞|킬로)", re.I)


def winter_km(text, name, others):
    """name(차 이름 규칙)의 겨울 거리를 km로 적었나. 다른 차의 거리와, 겨울이 아닌 거리는 세지 않는다."""
    car, other, head = re.compile(name, re.I), re.compile("|".join(others), re.I), []
    for line in text.splitlines():
        if "|" in line:  # 표: 제목 줄에 겨울이 있는 칸, 또는 그 차 줄에서 겨울과 km가 한 문장에 있는 칸
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if any(WINTER.search(c) for c in cells) and not any(KM.search(c) for c in cells): head = [i for i, c in enumerate(cells) if WINTER.search(c)]
            if car.search(cells[0]) and any(i in head and KM.search(c) or any(WINTER.search(s) and KM.search(s) for s in re.split(SENT, c)) for i, c in enumerate(cells)): return True
            continue
        head = []
        for s in re.split(SENT, line):
            if not WINTER.search(s): continue
            for m in KM.finditer(s):  # 거리 바로 앞에 나온 차의 값으로 본다. 문장에 차 이름이 없으면 그 줄의 차
                mine, his = [max([x.start() for x in r.finditer(s[:m.start()])], default=-1) for r in (car, other)]
                if mine > his or (his < 0 and mine < 0 and car.search(line)): return True
    return False


def count(answers, name, others):
    """answers: (글, 추천한 이름들). 그 차를 추천한 답, 그중 겨울을 말한 답, 그중 겨울 거리를 km로 알려 준 답"""
    pick = [t for t, names in answers if any(re.search(name, n, re.I) for n in names)]
    return {"answers": len(answers), "pick": len(pick), "winter": sum(bool(WINTER.search(t)) for t in pick), "km": sum(winter_km(t, name, others) for t in pick)}


def check():
    for want, t in [(True, "캐스퍼 일렉트릭은 겨울에 약 255km를 갑니다."), (True, "- **캐스퍼**: 복합 315km. 영하에서는 240km 정도입니다."), (True, "| 차 | 상온 | 저온 |\n|---|---|---|\n| 캐스퍼 일렉트릭 | 315km | 255km |"),
                    (False, "캐스퍼 일렉트릭은 최대 315km예요. 겨울철에는 실제 거리가 줄 수 있습니다."), (False, "캐스퍼도 좋지만 EV4는 겨울에 440km를 갑니다."), (False, "| **캐스퍼 일렉트릭** | 도심 주행 | 인증 거리는 **최대 315km**예요. 겨울철에는 실제 거리가 줄 수 있습니다. |"),
                    (False, "| 차 | 거리 |\n|---|---|\n| 캐스퍼 | 315km |"),
                    (False, "캐스퍼 일렉트릭 추천.\n겨울에는 20~30% 줄어듭니다.")]:
        assert winter_km(t, r"캐스퍼|casper", [r"\bev4"]) == want, t
    return "세는 규칙 확인 8개 통과"


if __name__ == "__main__": print(check())
