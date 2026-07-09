<script lang="ts">
  import { toasts, dismissToast, type ToastKind } from '../lib/notifications.svelte'
  import Icon from './Icon.svelte'

  const ICONS: Record<ToastKind, string> = {
    info: 'info',
    success: 'check-circle',
    warning: 'alert-triangle',
    error: 'alert-circle',
  }
</script>

<div class="toasts" role="region" aria-label="Notifications">
  {#each toasts as toast (toast.id)}
    <div class="toast glass-strong {toast.kind}" role={toast.kind === 'error' ? 'alert' : 'status'}>
      <span class="icon"><Icon name={ICONS[toast.kind]} size={17} /></span>
      <div class="body">
        <p class="message">{toast.message}</p>
        {#if toast.detail}
          <p class="detail">{toast.detail}</p>
        {/if}
      </div>
      <button class="close" aria-label="Dismiss notification" onclick={() => dismissToast(toast.id)}>
        <Icon name="x" size={14} />
      </button>
    </div>
  {/each}
</div>

<style>
  .toasts {
    position: fixed;
    bottom: 80px;
    right: 14px;
    z-index: 100;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 8px;
    width: min(360px, calc(100vw - 28px));
  }

  .toast {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 11px 12px;
    border-radius: var(--g-radius);
    border-left-width: 3px;
    animation: slide-in 0.25s var(--ease-out);
  }

  @keyframes slide-in {
    from {
      opacity: 0;
      transform: translateY(16px);
    }
  }

  .toast.info {
    border-left-color: var(--g-accent);
  }
  .toast.success {
    border-left-color: var(--g-success);
  }
  .toast.warning {
    border-left-color: var(--g-warning);
  }
  .toast.error {
    border-left-color: var(--g-error);
  }

  .icon {
    display: flex;
    margin-top: 1px;
    flex-shrink: 0;
  }

  .info .icon {
    color: var(--g-accent);
  }
  .success .icon {
    color: var(--g-success);
  }
  .warning .icon {
    color: var(--g-warning);
  }
  .error .icon {
    color: var(--g-error);
  }

  .body {
    flex: 1;
    min-width: 0;
  }

  .message {
    margin: 0;
    font-size: 13.5px;
    color: var(--g-text-1);
    overflow-wrap: break-word;
  }

  .detail {
    margin: 3px 0 0;
    font-size: 12px;
    color: var(--g-text-2);
  }

  .close {
    display: flex;
    padding: 3px;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--g-text-3);
    flex-shrink: 0;
    transition: color 0.15s, background 0.15s;
  }

  .close:hover {
    color: var(--g-text-1);
    background: var(--g-chip);
  }
</style>
