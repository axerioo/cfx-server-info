<script lang="ts">
  import {
    settings,
    persistSettings,
    resetSettings,
    MIN_REFRESH_INTERVAL,
  } from '../lib/settings.svelte'
  import { restartAutoRefresh, pauseAutoRefresh, server } from '../lib/server.svelte'
  import { confirmAction } from '../lib/confirm.svelte'
  import { notify } from '../lib/notifications.svelte'
  import { lockScroll, unlockScroll } from '../../lib/scrollLock'
  import Icon from './Icon.svelte'

  let { open = $bindable() }: { open: boolean } = $props()

  const close = () => {
    persistSettings()
    if (server.id) {
      if (settings.autoRefresh && !server.autoRefreshPaused) restartAutoRefresh()
      if (!settings.autoRefresh) pauseAutoRefresh()
    }
    open = false
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (open && event.key === 'Escape') close()
  }

  $effect(() => {
    if (!open) return
    lockScroll()
    return unlockScroll
  })

  const clearAllData = async () => {
    const confirmed = await confirmAction({
      title: 'Clear all data',
      message:
        'This removes your favorites, settings and the remembered server from this browser. This cannot be undone.',
      confirmLabel: 'Clear everything',
    })
    if (!confirmed) return
    try {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith('axer:players:') || key === 'ids' || key === 'serverId') {
          localStorage.removeItem(key)
        }
      }
    } catch {
      notify('error', 'Could not access browser storage.')
      return
    }
    const url = new URL(window.location.href)
    url.searchParams.delete('server')
    url.searchParams.delete('serverId')
    window.history.replaceState(null, '', url)
    window.location.reload()
  }
</script>

<svelte:window onkeydown={onKeyDown} />

{#if open}
  <div class="overlay" onclick={(e) => e.target === e.currentTarget && close()} role="presentation">
    <div class="modal glass-strong" role="dialog" aria-modal="true" aria-label="Settings">
      <header>
        <h2><Icon name="settings" size={15} /> Settings</h2>
        <button class="close" aria-label="Close settings" onclick={close}><Icon name="x" size={16} /></button>
      </header>

      <div class="body">
        <section>
          <h3>Auto-refresh</h3>
          <label class="row">
            <span>Refresh server data automatically</span>
            <input class="switch" type="checkbox" bind:checked={settings.autoRefresh} />
          </label>
          <div class="row range" class:disabled={!settings.autoRefresh}>
            <span class="range-label">Interval <strong>{settings.refreshInterval}s</strong></span>
            <input
              type="range"
              min={MIN_REFRESH_INTERVAL}
              max="300"
              step="5"
              bind:value={settings.refreshInterval}
              disabled={!settings.autoRefresh}
            />
          </div>
          <p class="hint">Minimum {MIN_REFRESH_INTERVAL}s - keeps the Cfx API happy and avoids rate limits.</p>
        </section>

        <section>
          <h3>Notifications</h3>
          <div class="row range">
            <span class="range-label">Auto-dismiss after <strong>{settings.toastDuration}s</strong></span>
            <input type="range" min="2" max="20" step="1" bind:value={settings.toastDuration} />
          </div>
          <label class="row">
            <span>Errors stay until dismissed</span>
            <input class="switch" type="checkbox" bind:checked={settings.errorsPersist} />
          </label>
        </section>

        <section>
          <h3>Interface</h3>
          <label class="row">
            <span>Show date &amp; time in the header</span>
            <input class="switch" type="checkbox" bind:checked={settings.showClock} />
          </label>
          <label class="row">
            <span>Show connect endpoints</span>
            <input class="switch" type="checkbox" bind:checked={settings.showEndpoints} />
          </label>
          <label class="row">
            <span>Show the resources tab</span>
            <input class="switch" type="checkbox" bind:checked={settings.showResources} />
          </label>
          <label class="row">
            <span>Reopen last server on startup</span>
            <input class="switch" type="checkbox" bind:checked={settings.restoreLastServer} />
          </label>
        </section>

        <section>
          <h3>Privacy &amp; safety</h3>
          <label class="row">
            <span>Hide identifiers behind a reveal</span>
            <input class="switch" type="checkbox" bind:checked={settings.hideSensitive} />
          </label>
          <label class="row">
            <span>Confirm destructive actions</span>
            <input class="switch" type="checkbox" bind:checked={settings.confirmDestructive} />
          </label>
        </section>
      </div>

      <footer>
        <button class="btn" onclick={() => { resetSettings(); notify('info', 'Settings reset to defaults.') }}>
          <Icon name="refresh" size={13} /> Reset
        </button>
        <button class="btn danger" onclick={clearAllData}>
          <Icon name="trash" size={13} /> Clear all data
        </button>
      </footer>
    </div>
  </div>
{/if}

<style>
  .overlay {
    position: fixed;
    inset: 0;
    z-index: 80;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(0, 0, 0, 0.4);
  }

  .modal {
    width: min(460px, 100%);
    max-height: min(88dvh, 720px);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    animation: pop 0.18s var(--ease-out);
  }

  @keyframes pop {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }

  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-shrink: 0;
    padding: 16px 18px;
    border-bottom: 1px solid var(--g-border);
  }

  h2 {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    font-size: 15px;
    color: var(--g-text-1);
  }

  .close {
    display: flex;
    padding: 6px;
    border: none;
    border-radius: 8px;
    background: none;
    color: var(--g-text-3);
    transition: color 0.15s, background 0.15s;
  }

  .close:hover {
    color: var(--g-text-1);
    background: var(--g-chip);
  }

  .body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  section {
    padding: 14px 18px;
    border-bottom: 1px solid var(--g-border);
  }

  section:last-child {
    border-bottom: none;
  }

  h3 {
    margin: 0 0 6px;
    font-size: 11.5px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--g-text-3);
  }

  .row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 8px 0;
    font-size: 14px;
    color: var(--g-text-1);
    cursor: pointer;
  }

  .row.range {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    cursor: default;
  }

  .row.range.disabled {
    opacity: 0.45;
  }

  .range-label {
    display: flex;
    justify-content: space-between;
    font-size: 13.5px;
    color: var(--g-text-2);
  }

  .range-label strong {
    color: var(--g-text-1);
    font-variant-numeric: tabular-nums;
  }

  input[type='range'] {
    width: 100%;
    accent-color: #fff;
  }

  .switch {
    appearance: none;
    -webkit-appearance: none;
    position: relative;
    width: 38px;
    height: 22px;
    flex-shrink: 0;
    border-radius: var(--radius-full);
    border: 1px solid var(--g-border);
    background: var(--g-l2);
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
  }

  .switch::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--g-text-2);
    transition: transform 0.18s var(--ease-out), background 0.15s;
  }

  .switch:checked {
    background: var(--g-l3);
    border-color: var(--g-border-strong);
  }

  .switch:checked::after {
    transform: translateX(16px);
    background: #fff;
  }

  .hint {
    margin: 6px 0 0;
    font-size: 12px;
    color: var(--g-text-3);
  }

  footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    flex-shrink: 0;
    padding: 12px 18px;
    border-top: 1px solid var(--g-border);
  }

  .btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 14px;
    border-radius: var(--radius-full);
    border: 1px solid var(--g-border);
    background: var(--g-chip);
    color: var(--g-text-2);
    font-size: 13px;
    transition: color 0.15s, background 0.15s, border-color 0.15s;
  }

  .btn:hover {
    color: var(--g-text-1);
    background: var(--g-chip-hover);
  }

  .btn.danger:hover {
    color: var(--g-error);
    border-color: var(--g-error);
  }
</style>
