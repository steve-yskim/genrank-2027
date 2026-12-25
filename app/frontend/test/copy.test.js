import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../src/copy.js'
test('표 복사: 탭으로 나눈 글과 html 표', () => {
  const t = table(['차', '유지비(원)'], [['EV\t3', 436000], ['<b>', null]])
  assert.equal(t.text, '차\t유지비(원)\r\nEV 3\t436000\r\n<b>\t')
  assert.equal(t.html.match(/<tr>/g).length, 3); assert.ok(!t.html.includes('<b>'))
})
