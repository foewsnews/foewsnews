import { prefersReducedMotion } from 'svelte/motion'
import { slide } from 'svelte/transition'

export function unfold(node: Element) {
  return slide(node, { duration: prefersReducedMotion.current ? 0 : 210 })
}

export function enterPage(node: HTMLElement) {
  if (prefersReducedMotion.current) return
  return node.animate(
    [
      { opacity: 0.62, transform: 'translateY(5px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ],
    { duration: 180, easing: getComputedStyle(node).getPropertyValue('--ease').trim() }
  )
}
