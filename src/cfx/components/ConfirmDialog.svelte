<script lang="ts">
  import { confirmState, settleConfirm } from '../lib/confirm.svelte'

  let confirmButton: HTMLButtonElement | undefined = $state()

  $effect(() => {
    if (confirmState.pending) confirmButton?.focus()
  })

  const onKeyDown = (event: KeyboardEvent) => {
    if (!confirmState.pending) return
    if (event.key === 'Escape') settleConfirm(false)
  }
</script>

<svelte:window onkeydown={onKeyDown} />

{#if confirmState.pending}
  <div class="overlay" onclick={(e) => e.target === e.currentTarget && settleConfirm(false)} role="presentation">
    <div class="dialog glass-strong" role="alertdialog" aria-modal="true" aria-label={confirmState.pending.title}>
      <h2>{confirmState.pending.title}</h2>
      <p>{confirmState.pending.message}</p>
      <div class="actions">
        <button class="cancel" onclick={() => settleConfirm(false)}>{confirmState.pending.cancelLabel}</button>
        <button
          class="confirm"
          class:danger={confirmState.pending.danger}
          bind:this={confirmButton}
          onclick={() => settleConfirm(true)}
        >
          {confirmState.pending.confirmLabel}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .overlay {
    position: fixed;
    inset: 0;
    z-index: 90;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(0, 0, 0, 0.4);
  }

  .dialog {
    width: min(420px, 100%);
    padding: 20px;
    animation: pop 0.18s var(--ease-out);
  }

  @keyframes pop {
    from {
      opacity: 0;
      transform: scale(0.96);
    }
  }

  h2 {
    margin: 0 0 8px;
    font-size: 16px;
    color: var(--g-text-1);
  }

  p {
    margin: 0 0 18px;
    font-size: 14px;
    color: var(--g-text-2);
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  button {
    padding: 8px 16px;
    border-radius: var(--radius-full);
    border: 1px solid var(--g-border);
    font-size: 13.5px;
    font-weight: 500;
    transition: background 0.15s, border-color 0.15s;
  }

  .cancel {
    background: transparent;
    color: var(--g-text-2);
  }

  .cancel:hover {
    background: var(--g-chip);
    color: var(--g-text-1);
  }

  .confirm {
    background: var(--g-solid);
    border-color: var(--g-border-strong);
    color: var(--g-text-1);
  }

  .confirm:hover {
    background: var(--g-solid-hover);
  }

  .confirm.danger {
    background: var(--g-error-bg);
    border-color: var(--g-error);
    color: var(--g-error);
  }

  .confirm.danger:hover {
    background: rgba(255, 140, 134, 0.28);
  }
</style>
