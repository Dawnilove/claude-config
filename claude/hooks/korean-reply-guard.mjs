// Stop hook: if this turn's chat prose was mostly English, send Claude back to restate it in Korean.
// Code, commands, paths, links and quoted public text (issue/PR bodies) are allowed to stay English.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const HANGUL = /[가-힣]/g
const LATIN_WORD = /\b[A-Za-z]{2,}\b/g
// A block shorter than this many English words is a label or a name, not a sentence.
const MIN_ENGLISH_WORDS = 4
// Below this share of Hangul among letters, a block reads as English.
const MAX_HANGUL_SHARE = 0.2

/** Remove the parts of a message that may legitimately be English. */
export function stripAllowedEnglish(text) {
  return text
    .replace(/```[\s\S]*?```/g, ' ') // fenced code
    .replace(/`[^`\n]*`/g, ' ') // inline code
    .replace(/^\s*>.*$/gm, ' ') // quoted public text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, ' ') // markdown links and images: titles are often English PR names
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\S*[\\/]\S*/g, ' ') // paths
    .replace(/\S+\.[A-Za-z0-9]{1,5}\b/g, ' ') // file names
    .replace(/#\d+/g, ' ')
}

/** True when the prose left after stripping is mostly English. */
export function isMostlyEnglish(text) {
  const prose = stripAllowedEnglish(text)
  const words = prose.match(LATIN_WORD) ?? []
  if (words.length < MIN_ENGLISH_WORDS) {
    return false
  }
  const hangul = (prose.match(HANGUL) ?? []).length
  const latin = words.join('').length
  return hangul / (hangul + latin) < MAX_HANGUL_SHARE
}

function isUserPrompt(entry) {
  if (entry.type !== 'user' || entry.isMeta || entry.isSidechain) {
    return false
  }
  const content = entry.message?.content
  return typeof content === 'string' || (Array.isArray(content) && content.some((c) => c.type === 'text'))
}

/** The assistant text blocks written since the user's last prompt. */
export function currentTurnTexts(transcriptLines) {
  const entries = transcriptLines.flatMap((line) => {
    try {
      return [JSON.parse(line)]
    } catch {
      return []
    }
  })
  let start = 0
  entries.forEach((entry, index) => {
    if (isUserPrompt(entry)) {
      start = index + 1
    }
  })
  return entries
    .slice(start)
    .filter((entry) => entry.type === 'assistant' && !entry.isSidechain)
    .flatMap((entry) => (Array.isArray(entry.message?.content) ? entry.message.content : []))
    .filter((part) => part.type === 'text' && part.text)
    .map((part) => part.text)
}

export function decide(hookInput, transcriptLines) {
  // Let the restated reply through, or the hook would loop.
  if (hookInput.stop_hook_active) {
    return null
  }
  const english = currentTurnTexts(transcriptLines).filter(isMostlyEnglish)
  if (english.length === 0) {
    return null
  }
  return {
    decision: 'block',
    reason:
      '이번 턴의 대화 글 일부가 영어였다. 사과 1줄을 쓰고, 영어로 쓴 내용을 한국어로 다시 써라. ' +
      '코드·명령·파일 이름·인용한 공개 글(이슈·PR 원문)은 영어 그대로 둔다. ' +
      `영어였던 글의 시작: "${english[0].trim().slice(0, 80)}"`
  }
}

function main() {
  const hookInput = JSON.parse(readFileSync(0, 'utf8') || '{}')
  if (!hookInput.transcript_path) {
    return
  }
  let lines
  try {
    lines = readFileSync(hookInput.transcript_path, 'utf8').split('\n')
  } catch {
    // An unreadable transcript must never block a reply.
    return
  }
  const result = decide(hookInput, lines)
  if (result) {
    process.stdout.write(JSON.stringify(result))
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main()
}
