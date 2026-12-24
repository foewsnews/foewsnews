import type { Product } from '../domain'

export const tools = {
  quotidiano: {
    alt: 'Quotidiano’s q surrounded by pink and blue cherry blossoms',
    label: 'For your terminal',
    description:
      'A fast, keyboard-first window into the latest Foews stories. Browse by region, follow a topic and open the full text without leaving your terminal.'
  },
  giornalista: {
    alt: 'Giornalista’s g framed by magenta and cyan ginkgo leaves',
    label: 'For Python workflows',
    description:
      'Your newsroom in Python. Read stories, publish posts and submit fact-checks using the same permissions as your Foews account.'
  }
} satisfies Record<Product, { alt: string; label: string; description: string }>
