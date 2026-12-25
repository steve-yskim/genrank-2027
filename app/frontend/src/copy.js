// 결과를 표나 그림으로 복사한다. 화면을 찍지 않고 같은 숫자로 새로 그린다
import { esc } from './render.js'

// 표: 엑셀은 html을, 메모장이나 CSV 편집기는 탭으로 나눈 글을 붙인다. 숫자 칸은 단위 없이 숫자만 넣는다
export function table(head, rows) {
  const all = [head, ...rows].map(r => r.map(v => v ?? '')), cell = (t, v) => `<${t}>${esc(v)}</${t}>`
  return {
    text: all.map(r => r.map(v => String(v).replace(/\s+/g, ' ')).join('\t')).join('\r\n'),
    html: `<table>${all.map((r, i) => `<tr>${r.map(v => cell(i ? 'td' : 'th', v)).join('')}</tr>`).join('')}</table>`,
  }
}
export const copyTable = ({ text, html }) => navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([text], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })])
// 사파리는 누른 즉시 write를 불러야 해서, 그림은 다 그려질 때까지의 약속(Promise)으로 넘긴다
export const copyImage = p => navigator.clipboard.write([new ClipboardItem({ 'image/png': new Promise((ok, no) => paint(p).toBlob(b => b ? ok(b) : no(new Error('그림')))) })])

const INK = '#1a1f1c', DIM = '#56635c', STOP = '#c0261c', OUT = '#e67700', LINE = '#e3e7e5', BAND = '#dde2df'
// title은 [글, 색]의 목록. cols는 {h, w}, 칸은 {t, s, c, b} 또는 막대 {bar, w, c, mark, turn}. s는 옆에 붙는 회색 글
export function paint({ title, sub, cols, rows, foot }) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), P = 32, W = cols.reduce((a, x) => a + x.w, 0) + P * 2
  const font = (w, s) => { g.font = `${w} ${s}px "Pretendard Variable","Malgun Gothic",sans-serif` }
  // 낱말 단위로 줄을 나눈다
  const wrap = (runs, max) => {
    const lines = [[]]; let x = 0
    for (const [t, col] of runs) for (const w of t.split(/(?<= )/)) {
      const n = g.measureText(w).width
      if (x && x + g.measureText(w.trimEnd()).width > max) { lines.push([]); x = 0 }
      lines.at(-1).push([w, col, x]); x += n
    }
    return lines
  }
  const put = (lines, y, h) => { for (const l of lines) { for (const [t, col, x] of l) { g.fillStyle = col ?? INK; g.fillText(t, P + x, y) } y += h } }
  font(700, 26); const a = wrap(title, W - P * 2); font(400, 15); const b = wrap([[sub, DIM]], W - P * 2); font(400, 13); const f = wrap([[foot, DIM]], W - P * 2)
  const top = 30 + a.length * 35 + b.length * 23 + 14, R = 40, H = top + 30 + rows.length * R + 20 + f.length * 20 + 14
  c.width = W * 2; c.height = H * 2; g.scale(2, 2); g.textBaseline = 'middle'
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H)
  font(700, 26); put(a, 44, 35); font(400, 15); put(b, 30 + a.length * 35 + 12, 23)
  let x = P; font(400, 13); g.fillStyle = DIM; for (const k of cols) { g.fillText(k.h, x, top + 15); x += k.w }
  rows.forEach((r, i) => {
    const y = top + 30 + i * R, m = y + R / 2 + 1; x = P
    if (r.band) { g.fillStyle = BAND; g.fillRect(P - 10, y, W - P * 2 + 20, R) } else { g.fillStyle = LINE; g.fillRect(P, y, W - P * 2, 1) }
    r.cells.forEach((d, k) => {
      const w = cols[k].w
      if (d.w != null) {
        const full = w - (d.t ? 90 : 24), len = Math.max(2, full * d.w)
        if (d.track) { g.fillStyle = '#edf0ee'; g.fillRect(x, m - 5, full, 10) }
        g.fillStyle = d.c; g.fillRect(x, m - 5, len, 10)
        if (d.turn) { g.fillStyle = '#fff'; g.fillRect(x + full * d.turn - 1, m - 5, 2, 10) }
        if (d.mark) { g.fillStyle = d.out ? OUT : STOP; g.fillRect(x + full * d.mark - 3, m - 9, 7, 18); if (d.maybe) { g.fillStyle = '#fff'; g.fillRect(x + full * d.mark - 1, m - 7, 3, 14) } }
        if (d.t) { font(700, 15); g.fillStyle = INK; g.fillText(d.t, x + len + 8, m) }
      } else {
        font(d.b ? 700 : 400, 15); g.fillStyle = d.c ?? INK; g.fillText(d.t ?? '', x, m); const n = g.measureText(d.t ?? '').width
        if (d.s) { font(400, 13); g.fillStyle = DIM; g.fillText(d.s, x + n + 7, m, Math.max(20, w - n - 14)) }
      }
      x += w
    })
  })
  font(400, 13); put(f, top + 30 + rows.length * R + 28, 20)
  return c
}
