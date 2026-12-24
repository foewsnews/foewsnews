import { createContext } from 'svelte'

export type Note = { text: string; tone: 'success' | 'error' | 'warning' }

export function createFeedback() {
  let message = $state<Note>()

  function clear() {
    message = undefined
  }

  $effect(() => {
    if (!message) return
    const timer = setTimeout(clear, 3600)
    return () => clearTimeout(timer)
  })

  return {
    get message() {
      return message
    },
    show(text: string, tone: Note['tone'] = 'success') {
      message = { text, tone }
    },
    clear
  }
}

export const [getPageFeedback, setPageFeedback] = createContext<ReturnType<typeof createFeedback>>()
