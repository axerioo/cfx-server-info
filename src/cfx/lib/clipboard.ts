import { notify } from './notifications.svelte'

export const copyText = async (text: string, what = 'Value'): Promise<void> => {
  try {
    await navigator.clipboard.writeText(text)
    notify('success', `${what} copied to clipboard.`)
  } catch {
    notify('error', 'Clipboard access was denied by the browser.')
  }
}
