import { settings } from './settings.svelte'

export interface ConfirmRequest {
  title: string
  message: string
  confirmLabel: string
  cancelLabel: string
  danger: boolean
}

interface PendingConfirm extends ConfirmRequest {
  resolve: (confirmed: boolean) => void
}

const state = $state<{ pending: PendingConfirm | null }>({ pending: null })

export const confirmState = {
  get pending(): PendingConfirm | null {
    return state.pending
  },
}

// Resolves immediately with `true` when confirmations are disabled

export const confirmAction = (request: Partial<ConfirmRequest> & { message: string }): Promise<boolean> => {
  if (!settings.confirmDestructive) return Promise.resolve(true)
  // Only one dialog at a time; a second request cancels the first.
  state.pending?.resolve(false)

  return new Promise<boolean>((resolve) => {
    state.pending = {
      title: request.title ?? 'Are you sure?',
      message: request.message,
      confirmLabel: request.confirmLabel ?? 'Confirm',
      cancelLabel: request.cancelLabel ?? 'Cancel',
      danger: request.danger ?? true,
      resolve,
    }
  })
}

export const settleConfirm = (confirmed: boolean): void => {
  state.pending?.resolve(confirmed)
  state.pending = null
}
