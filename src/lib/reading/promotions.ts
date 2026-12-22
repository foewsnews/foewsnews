import { deck, type Art } from '../art'

const messages = [
  'Wanna get rid of me?',
  'Tired of seeing me?',
  'I can take a hint.',
  'Want this spot back?',
  'I’m one click from retirement.',
  'I’d rather be a footnote.',
  'Your scroll could be shorter.',
  'Can I interest you in my absence?',
  'You can skip our next meeting.',
  'I’m a removable feature.',
  'I know when to leave.',
  'Let’s see less of each other.',
  'You had me at “hide”.',
  'I could be a story instead.',
  'Give your thumb a day off.',
  'There’s a feed without me.',
  'I’m optional, by the way.',
  'Time for my disappearing act?'
] as const

type Promotion = { image: Art; message: string }

function randomIndex(seed: number) {
  let state = Math.imul(seed, 0x9e3779b1)
  return (length: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 2 ** 32) * length)
  }
}

function draw<T>(items: readonly T[], pick: (length: number) => number) {
  const available: T[] = []
  let previous: T | undefined
  return () => {
    if (!available.length) available.push(...items)
    let index = pick(available.length)
    if (available[index] === previous) index = (index + 1) % available.length
    previous = available.splice(index, 1)[0]
    return previous
  }
}

export function promotions(count: number, seed: number) {
  const slots = new Map<number, Promotion>()
  if (count < 2) return slots
  const pick = randomIndex(seed)
  const message = draw(messages, pick)
  const image = draw(deck, pick)
  function add(after: number) {
    slots.set(after, { image: image(), message: message() })
  }

  let after = Math.min(count - 1, 2 + pick(2))
  add(after)
  if (count < 6) return slots
  const minimumGap = 2
  const maxGap = Math.min(4, count - 1 - after)
  after += minimumGap + pick(maxGap - minimumGap + 1)
  while (after < count) {
    add(after)
    after += 4 + pick(3)
  }
  return slots
}
