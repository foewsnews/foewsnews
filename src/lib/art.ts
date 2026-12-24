export const artwork = [
  'sakura',
  'cherry',
  'maple',
  'ginkgo',
  'willow',
  'chestnut',
  'pine',
  'camellia',
  'spider-lily',
  'beech',
  'blossom',
  'fir',
  'oak',
  'peony',
  'anemone',
  'dogtooth',
  'trout-lily',
  'bleeding-heart',
  'magnolia',
  'iris',
  'bellflower',
  'kanzan',
  'acacia',
  'alder',
  'cypress',
  'cedar',
  'burr',
  'bamboo',
  'bellflower-blue',
  'poppy',
  'hellebore',
  'tiger-lily',
  'rose',
  'lycoris',
  'orchid',
  'fern',
  'olives',
  'olive-gold',
  'capacitor',
  'resistor',
  'diode',
  'photoresistor',
  'led',
  'transistor',
  'ceramic',
  'coil'
] as const
export type Art = (typeof artwork)[number]
export function cycle<T>(items: readonly T[], index: number): T {
  return items[((index % items.length) + items.length) % items.length]
}
export const artPath = (id: Art, size?: 128 | 480) => '/art/' + id + (size ? '-' + size : '') + '.webp'
export const galleries: Record<string, Art[]> = {
  global: ['sakura', 'maple', 'coil', 'ginkgo'],
  na: ['pine', 'cherry', 'resistor', 'alder'],
  sa: ['orchid', 'tiger-lily', 'cypress', 'led'],
  eu: ['ginkgo', 'olive-gold', 'kanzan', 'ceramic'],
  af: ['acacia', 'magnolia', 'photoresistor', 'camellia'],
  asia: ['maple', 'sakura', 'transistor', 'bamboo'],
  oc: ['cedar', 'iris', 'willow', 'capacitor'],
  originals: ['lycoris', 'coil', 'bellflower-blue', 'fern'],
  writers: ['magnolia', 'fir', 'diode', 'oak'],
  membership: ['ginkgo', 'transistor', 'cypress', 'sakura']
}
export const deck: Art[] = [
  'maple',
  'resistor',
  'iris',
  'transistor',
  'bleeding-heart',
  'cypress',
  'coil',
  'orchid',
  'diode',
  'pine',
  'sakura',
  'led',
  'ginkgo',
  'capacitor',
  'spider-lily',
  'fern',
  'ceramic',
  'rose',
  'alder',
  'photoresistor',
  'cherry',
  'fir',
  'bamboo',
  'tiger-lily'
]
export function promotion(count: number, seed: number, kind: 'join' | 'membership') {
  const signup = kind === 'join'
  const messages = signup
    ? [
        'Your byline would look good here.',
        'Got a story of your own?',
        'Mind if we save you a seat?',
        'One more voice? Yours.',
        'Let’s put a name to that idea.'
      ]
    : [
        'Tired of seeing me?',
        'I can take a hint.',
        'Want this spot back?',
        'One less interruption?',
        'Even I skip the ads.'
      ]
  if (count < 2) return null
  return {
    after: Math.min(count - 1, 2 + (seed % Math.min(3, count))),
    message: cycle(messages, seed),
    kicker: signup ? 'Join Foews' : 'Foews Originals',
    text: signup
      ? 'Create a free profile to write stories and like the ones you love.'
      : 'Go ad-free from €1.99 a month.',
    action: signup ? 'Sign up' : 'See plans',
    href: signup ? '/account' : '/membership',
    image: cycle(deck, seed + 7)
  }
}
