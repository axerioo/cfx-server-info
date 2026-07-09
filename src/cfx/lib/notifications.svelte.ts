import { settings } from './settings.svelte'

export type ToastKind = 'info' | 'success' | 'warning' | 'error'

export interface Toast {
  id: number
  kind: ToastKind
  message: string
  detail?: string
  sticky: boolean
}

let nextId = 1
const timers = new Map<number, ReturnType<typeof setTimeout>>()

export const toasts = $state<Toast[]>([])

export const dismissToast = (id: number): void => {
  const timer = timers.get(id)
  if (timer) {
    clearTimeout(timer)
    timers.delete(id)
  }
  const index = toasts.findIndex((toast) => toast.id === id)
  if (index !== -1) toasts.splice(index, 1)
}

export const notify = (
  kind: ToastKind,
  message: string,
  options: { detail?: string; sticky?: boolean } = {},
): number => {
  const sticky = options.sticky ?? (kind === 'error' && settings.errorsPersist)
  const toast: Toast = { id: nextId++, kind, message, detail: options.detail, sticky }

  // Collapse exact duplicates (e.g. repeated auto-refresh failures)
  const existing = toasts.find(
    (candidate) => candidate.kind === kind && candidate.message === message && candidate.detail === options.detail,
  )
  if (existing) {
    dismissToast(existing.id)
  }

  toasts.push(toast)
  if (toasts.length > 6) {
    dismissToast(toasts[0].id)
  }

  if (!sticky) {
    timers.set(
      toast.id,
      setTimeout(() => dismissToast(toast.id), settings.toastDuration * 1000),
    )
  }
  return toast.id
}

export const clearToasts = (): void => {
  for (const toast of [...toasts]) dismissToast(toast.id)
}
