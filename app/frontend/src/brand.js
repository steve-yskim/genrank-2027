// GenRank.com은 그 사이트 로고와 같은 글씨체(Newsreader 500, opsz 16)로 적는다. 그림이 아니라 글자다
// 글꼴 파일에는 이 이름에 쓰는 열 글자만 있다. 다른 규칙(span, i)에 걸리지 않게 따로 이름 지은 태그로 감싼다
export const NAME = /GenRank(?:\.com)?/
const SKIP = 'option,script,style,title,textarea,gen-rank,svg'
// 처음 HTML: 태그 안(속성)과 고르기 칸은 그대로 두고 글자만 감싼다
export const brand = html => { const i = html.indexOf('<body'); return html.slice(0, i) + html.slice(i).replace(/<(option|script|style|title|textarea|gen-rank|svg)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->|<[^>]*>|GenRank(?:\.com)?/g, m => m[0] === '<' ? m : `<gen-rank>${m}</gen-rank>`) }
// 화면이 새로 그리는 글도 보이기 전에 감싼다
export function watchBrand() {
  const wrap = t => { let m; while (t.isConnected && !t.parentElement?.closest(SKIP) && (m = NAME.exec(t.data))) { const w = t.splitText(m.index), rest = w.splitText(m[0].length), e = document.createElement('gen-rank'); w.replaceWith(e); e.append(w); t = rest } }
  const each = n => {
    if (n.nodeType === 3) return wrap(n)
    if (n.nodeType !== 1 || !n.textContent.includes('GenRank')) return
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), all = []; while (w.nextNode()) all.push(w.currentNode); all.forEach(wrap)
  }
  new MutationObserver(l => { for (const r of l) for (const n of r.addedNodes) each(n) }).observe(document.body, { childList: true, subtree: true }); each(document.body)
}
// 복사하는 그림(canvas)에서도 같은 글씨체로 적는다. font는 지금 글꼴에서 글꼴 이름만 바꾼다
const cut = t => String(t).split(/(GenRank(?:\.com)?)/).filter(Boolean)
const as = (g, s, f) => { if (!NAME.test(s)) return f(); const was = g.font; g.font = was.replace(/("Pretendard)/, 'GenRankName,$1'); const r = f(); g.font = was; return r }
export const wide = (g, t) => cut(t).reduce((a, s) => a + as(g, s, () => g.measureText(s).width), 0)
export const pen = (g, t, x, y, max) => { if (!NAME.test(t)) return g.fillText(t, x, y, max); for (const s of cut(t)) { as(g, s, () => g.fillText(s, x, y)); x += wide(g, s) } }
