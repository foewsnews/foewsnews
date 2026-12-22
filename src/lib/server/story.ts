export function paragraphs(text: string) {
  return text
    .split(/[\r\n\u2028\u2029]+/)
    .map((line) => line.trim())
    .filter(Boolean)
}

const limit = 480
const graphemes = new Intl.Segmenter('en', { granularity: 'grapheme' })

export function preview(first = '') {
  if (first.length <= limit) return first
  let end = 0
  for (const { index, segment } of graphemes.segment(first)) {
    if (index + segment.length >= limit) break
    end = index + segment.length
  }
  const clipped = first.slice(0, end)
  const boundary = clipped.lastIndexOf(' ')
  const text = boundary > end * 0.8 ? clipped.slice(0, boundary) : clipped
  return text.trimEnd() + '…'
}
