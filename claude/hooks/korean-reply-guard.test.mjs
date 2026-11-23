// Run: node --test claude/hooks/korean-reply-guard.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { currentTurnTexts, decide, isMostlyEnglish } from './korean-reply-guard.mjs'

test('flags an English status reply', () => {
  assert.equal(isMostlyEnglish('Nothing has changed since yesterday. All three are waiting on the maintainers.'), true)
})

test('flags a short English progress note before a tool call', () => {
  assert.equal(isMostlyEnglish('Now I will update the PR description.'), true)
})

test('allows Korean prose with English names, commands and paths', () => {
  const text =
    'PR [stablyai/orca#46937](https://github.com/stablyai/orca/pull/46937)은 CodeRabbit 검사를 통과했습니다. ' +
    '`pnpm lint`를 다시 돌렸고 `src/main/telemetry/client.ts`를 고쳤습니다.'
  assert.equal(isMostlyEnglish(text), false)
})

test('allows quoted English issue text and code blocks inside a Korean reply', () => {
  const text = [
    '이슈 초안입니다.',
    '> I keep the experimental Agent Dashboard open while I work so I can see which agents need me.',
    '```',
    'feat(dashboard): dock the Agent Dashboard in the right sidebar',
    '```',
    '결재: 이 내용으로 이슈를 만들까요?'
  ].join('\n')
  assert.equal(isMostlyEnglish(text), false)
})

test('allows a table of English names with Korean cells', () => {
  const text = '| 항목 | 상태 |\n|---|---|\n| Dashboard PR | 열림 |\n| Branch row issue | 열림 |'
  assert.equal(isMostlyEnglish(text), false)
})

test('keeps Korean words joined by a slash in the Hangul count', () => {
  // Dropping "확인/검토/수정/정리" as a path would leave 2 Hangul against 31 Latin letters and flag it.
  assert.equal(isMostlyEnglish('확인/검토/수정/정리 review the remaining comments today 완료'), false)
})

test('ignores one or two English words', () => {
  assert.equal(isMostlyEnglish('Done.'), false)
  assert.equal(isMostlyEnglish('OK, merged'), false)
})

const line = (o) => JSON.stringify(o)
const assistant = (text) => line({ type: 'assistant', message: { content: [{ type: 'text', text }] } })

test('only checks the turn after the last user prompt', () => {
  const lines = [
    assistant('This old English reply belongs to an earlier turn and should not count.'),
    line({ type: 'user', message: { content: '또 영어' } }),
    line({ type: 'user', message: { content: [{ type: 'tool_result', content: 'x' }] } }),
    assistant('죄송합니다. 한국어로 다시 씁니다.')
  ]
  assert.deepEqual(currentTurnTexts(lines), ['죄송합니다. 한국어로 다시 씁니다.'])
  assert.equal(decide({}, lines), null)
})

test('blocks an English turn and lets the restated reply through', () => {
  const lines = [
    line({ type: 'user', message: { content: '현황 확인' } }),
    assistant('Nothing has changed since yesterday, and there is nothing for us to do now.')
  ]
  assert.equal(decide({}, lines)?.decision, 'block')
  assert.equal(decide({ stop_hook_active: true }, lines), null)
})

test('skips malformed transcript lines', () => {
  assert.equal(decide({}, ['not json', '']), null)
})
