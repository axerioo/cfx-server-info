<script lang="ts">
  import { onMount } from 'svelte'
  import { background } from '../lib/background.svelte'
  import BackgroundPicker from '../lib/components/BackgroundPicker.svelte'
  import { parseServerId } from './lib/api'
  import { server, loadServer, restoreInitialId, pauseAutoRefresh, resumeAutoRefresh } from './lib/server.svelte'
  import { settings } from './lib/settings.svelte'
  import { notify } from './lib/notifications.svelte'
  import { favorites, addFavorite, removeFavorite } from './lib/favorites.svelte'
  import { confirmAction } from './lib/confirm.svelte'
  import { stripCfxCodes } from './lib/cfxText'

  import GitHubButton from '../lib/components/GitHubButton.svelte'
  import Icon from './components/Icon.svelte'
  import Toasts from './components/Toasts.svelte'
  import ConfirmDialog from './components/ConfirmDialog.svelte'
  import SettingsModal from './components/SettingsModal.svelte'
  import ServerSummary from './components/ServerSummary.svelte'
  import PlayersTable from './components/PlayersTable.svelte'
  import ResourcesView from './components/ResourcesView.svelte'
  import FavoritesDrawer from './components/FavoritesDrawer.svelte'

  let searchInput = $state('')
  let filter = $state('')
  let view = $state<'players' | 'resources'>('players')
  let favoritesOpen = $state(false)
  let settingsOpen = $state(false)

  let now = $state(new Date())
  $effect(() => {
    if (!settings.showClock) return
    const timer = setInterval(() => (now = new Date()), 1000)
    return () => clearInterval(timer)
  })

  const clockText = $derived(
    `${now.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })} · ${now.toLocaleTimeString()}`,
  )

  const players = $derived(server.data?.players ?? [])
  const resources = $derived(server.data?.resources ?? [])
  const currentIsFavorite = $derived(server.id !== null && favorites.some((entry) => entry.id === server.id))

  $effect(() => {
    if (!settings.showResources && view === 'resources') view = 'players'
  })

  const search = async () => {
    const id = parseServerId(searchInput)
    if (!id) {
      notify('warning', 'Invalid server ID.', {
        detail: 'Use the alphanumeric ID or paste a cfx.re/join link.',
      })
      return
    }
    searchInput = id
    const ok = await loadServer(id, { reason: 'manual' })
    if (ok) notify('success', `Loaded server "${id}".`)
  }

  const selectServer = async (id: string) => {
    searchInput = id
    await loadServer(id, { reason: 'manual' })
  }

  const toggleFavorite = async () => {
    if (!server.id) return
    if (currentIsFavorite) {
      const confirmed = await confirmAction({
        title: 'Remove favorite',
        message: `Remove "${server.id}" from your favorites?`,
        confirmLabel: 'Remove',
      })
      if (!confirmed) return
      removeFavorite(server.id)
      notify('info', 'Removed from favorites.')
    } else {
      const name = server.data?.hostname ? stripCfxCodes(server.data.hostname) : server.id
      addFavorite(server.id, name)
      notify('success', 'Added to favorites.', { detail: 'Edit its name and note in the favorites panel.' })
    }
  }

  const refreshNow = () => {
    if (server.id) void loadServer(server.id, { reason: 'manual' })
  }

  const toggleAutoRefresh = () => {
    if (!settings.autoRefresh) {
      notify('info', 'Auto-refresh is disabled in settings.')
      return
    }
    if (server.autoRefreshPaused) {
      resumeAutoRefresh()
      notify('info', 'Auto-refresh resumed.')
    } else {
      pauseAutoRefresh()
      notify('info', 'Auto-refresh paused.')
    }
  }

  onMount(() => {
    const initial = restoreInitialId()
    const id = initial ? parseServerId(initial) : null
    if (id) {
      searchInput = id
      void loadServer(id, { reason: 'restore' })
    }
  })
</script>

<Toasts />
<ConfirmDialog />
<SettingsModal bind:open={settingsOpen} />
<FavoritesDrawer bind:open={favoritesOpen} onSelect={selectServer} />

<div class="backdrop" style="background-image: {background.gradient.image}"></div>
<div class="veil"></div>

<div class="app">
  <header class="topbar glass-strong">
    <div class="controls">
      <button
        class="icon-btn"
        title="Favorite servers"
        aria-label="Favorite servers"
        onclick={() => (favoritesOpen = true)}
      >
        <Icon name="list" size={16} />
        {#if favorites.length > 0}<span class="badge">{favorites.length}</span>{/if}
      </button>
      <button
        class="icon-btn"
        class:starred={currentIsFavorite}
        title={currentIsFavorite ? 'Remove from favorites' : 'Add to favorites'}
        aria-label="Toggle favorite"
        disabled={!server.id}
        onclick={toggleFavorite}
      >
        <Icon name="star" size={16} />
      </button>
      <button
        class="icon-btn"
        title="Refresh now"
        aria-label="Refresh now"
        disabled={!server.id || server.loading}
        onclick={refreshNow}
      >
        <Icon name="refresh" size={16} />
      </button>
      <button
        class="icon-btn"
        title={server.autoRefreshPaused ? 'Resume auto-refresh' : 'Pause auto-refresh'}
        aria-label="Toggle auto-refresh"
        disabled={!server.id || !settings.autoRefresh}
        onclick={toggleAutoRefresh}
      >
        <Icon name={server.autoRefreshPaused ? 'play' : 'pause'} size={16} />
      </button>
    </div>

    <span class="divider" aria-hidden="true"></span>

    <form class="search" onsubmit={(e) => { e.preventDefault(); void search() }}>
      <Icon name="search" size={15} />
      <input
        type="text"
        bind:value={searchInput}
        placeholder="Server ID"
        aria-label="Server ID"
        spellcheck="false"
        autocomplete="off"
      />
      <button type="submit" class="go" disabled={server.loading} aria-label="Load server">
        {server.loading ? '…' : 'Load'}
      </button>
    </form>

    <div class="right">
      {#if settings.showClock}
        <span class="clock" title="Local date and time">{clockText}</span>
      {/if}
      <button class="icon-btn" title="Settings" aria-label="Settings" onclick={() => (settingsOpen = true)}>
        <Icon name="settings" size={16} />
      </button>
      <BackgroundPicker />
    </div>
  </header>

  {#if server.loading && !server.data}
    <div class="placeholder glass">
      <span class="spinner"></span>
      Loading server data…
    </div>
  {:else if server.data && server.id}
    <ServerSummary id={server.id} data={server.data} />

    <div class="list-controls">
      <div class="tabs glass" role="tablist">
        <button role="tab" aria-selected={view === 'players'} class:active={view === 'players'} onclick={() => (view = 'players')}>
          <Icon name="users" size={14} /> Players ({players.length})
        </button>
        {#if settings.showResources}
          <button role="tab" aria-selected={view === 'resources'} class:active={view === 'resources'} onclick={() => (view = 'resources')}>
            <Icon name="package" size={14} /> Resources ({resources.length})
          </button>
        {/if}
      </div>

      <div class="list-right">
        {#if settings.autoRefresh && !server.autoRefreshPaused && server.countdown > 0}
          <span class="status-item" title="Next auto-refresh">
            <Icon name="refresh" size={12} />
            {server.countdown}s
          </span>
        {:else if server.autoRefreshPaused || !settings.autoRefresh}
          <span class="status-item paused" title="Auto-refresh is off">
            <Icon name="pause" size={12} />
            Paused
          </span>
        {/if}
        {#if server.lastUpdate}
          <span class="status-item" title="Last update">
            <Icon name="clock" size={12} />
            {server.lastUpdate.toLocaleTimeString()}
          </span>
        {/if}
        <input
          class="filter"
          type="text"
          bind:value={filter}
          placeholder={view === 'players' ? 'Filter players…' : 'Filter resources…'}
          aria-label="Filter list"
        />
      </div>
    </div>

    {#if view === 'players'}
      <PlayersTable {players} {filter} />
    {:else}
      <ResourcesView {resources} {filter} />
    {/if}
  {:else}
    <div class="placeholder glass">
      <Icon name="server" size={30} />
      <p>Enter a FiveM/RedM server ID above to open its live dashboard.</p>
      <p class="sub">
        Player list, identifiers, resources and server details.
      </p>
      {#if favorites.length > 0}
        <button class="hero-btn" onclick={() => (favoritesOpen = true)}>
          <Icon name="star" size={14} /> Open favorites ({favorites.length})
        </button>
      {/if}
    </div>
  {/if}

  <footer>
    <p class="disclaimer">
      Not affiliated with <a href="https://cfx.re/" target="_blank" rel="noopener">Cfx.re</a> in any way · Data is directly fetched by your browser and may not be available
    </p>
    <div class="github-slot">
      <GitHubButton />
    </div>
  </footer>
</div>

<style>
  .backdrop {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 100lvh;
    z-index: -2;
    background-size: 200% 200%;
    background-position: 0% 50%;
    animation: drift 30s ease-in-out infinite alternate;
    transition: background-image 0.4s var(--ease-out);
  }

  .veil {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 100lvh;
    z-index: -1;
    pointer-events: none;
    background:
      radial-gradient(120% 90% at 50% 40%, rgba(8, 11, 16, 0.24) 0%, rgba(8, 11, 16, 0.42) 100%);
  }

  @keyframes drift {
    from {
      background-position: 0% 50%;
    }
    to {
      background-position: 100% 50%;
    }
  }

  .app {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 100dvh;
    padding: 10px 10px 72px;
  }

  .topbar {
    position: sticky;
    top: 10px;
    z-index: 50;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border-radius: var(--radius-full);
    flex-wrap: wrap;
  }

  .search {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 0 1 300px;
    min-width: 200px;
    padding: 0 6px 0 12px;
    border-radius: var(--radius-full);
    background: var(--g-field);
    border: 1px solid var(--g-border);
    color: var(--g-text-3);
    transition: border-color 0.15s;
  }

  .search:focus-within {
    border-color: var(--g-border-strong);
  }

  .search input {
    flex: 1;
    min-width: 0;
    padding: 9px 0;
    border: none;
    background: transparent;
    color: var(--g-text-1);
    font-size: 14px;
  }

  .search input:focus {
    outline: none;
  }

  .search input::placeholder {
    color: var(--g-text-3);
  }

  .go {
    padding: 6px 14px;
    border-radius: var(--radius-full);
    border: 1px solid var(--g-border-strong);
    background: var(--g-solid);
    color: var(--g-text-1);
    font-size: 13px;
    font-weight: 600;
    transition: background 0.15s;
  }

  .go:hover:not(:disabled) {
    background: var(--g-solid-hover);
  }

  .go:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .controls {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .right {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
  }

  .divider {
    width: 1px;
    height: 22px;
    background: var(--g-border);
    margin: 0 2px;
  }

  .right :global(.popover .trigger) {
    width: 38px;
    height: 38px;
    background: var(--g-chip);
    border-color: var(--g-border);
    backdrop-filter: none;
    box-shadow: none;
    color: var(--g-text-2);
  }

  .right :global(.popover .trigger:hover) {
    background: var(--g-chip-hover);
    color: var(--g-text-1);
  }

  .clock {
    font-size: 13px;
    color: var(--g-text-2);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    padding: 0 4px;
  }

  .icon-btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    border-radius: var(--radius-full);
    border: 1px solid var(--g-border);
    background: var(--g-chip);
    color: var(--g-text-2);
    transition: color 0.15s, background 0.15s, border-color 0.15s;
  }

  .icon-btn:hover:not(:disabled) {
    color: var(--g-text-1);
    background: var(--g-chip-hover);
  }

  .icon-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .icon-btn.starred {
    color: var(--g-warning);
    border-color: rgba(255, 212, 121, 0.5);
  }

  .badge {
    position: absolute;
    top: -5px;
    right: -5px;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: var(--radius-full);
    background: rgba(255, 255, 255, 0.92);
    color: #101318;
    font-size: 10px;
    font-weight: 700;
    line-height: 16px;
  }

  .placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 64px 20px;
    color: var(--g-text-2);
    text-align: center;
  }

  .placeholder p {
    margin: 0;
    font-size: 15px;
    color: var(--g-text-1);
  }

  .placeholder .sub {
    font-size: 13px;
    color: var(--g-text-2);
    max-width: 480px;
  }

  .hero-btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    margin-top: 8px;
    padding: 8px 18px;
    border-radius: var(--radius-full);
    border: 1px solid var(--g-border);
    background: var(--g-chip);
    color: var(--g-text-1);
    font-size: 13.5px;
    transition: background 0.15s;
  }

  .hero-btn:hover {
    background: var(--g-chip-hover);
  }

  .spinner {
    width: 22px;
    height: 22px;
    border: 2.5px solid var(--g-border-strong);
    border-top-color: #fff;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .list-controls {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .tabs {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: var(--radius-full);
  }

  .tabs button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 14px;
    border: none;
    border-radius: var(--radius-full);
    background: transparent;
    color: var(--g-text-2);
    font-size: 13px;
    transition: color 0.15s, background 0.15s;
  }

  .tabs button:hover {
    color: var(--g-text-1);
  }

  .tabs button.active {
    background: var(--g-chip-hover);
    color: var(--g-text-1);
  }

  .list-right {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
    flex-wrap: wrap;
  }

  .filter {
    width: clamp(160px, 24vw, 240px);
    padding: 8px 14px;
    border-radius: var(--radius-full);
    border: 1px solid var(--g-border);
    background: var(--g-surface);
    color: var(--g-text-1);
    font-size: 13px;
  }

  .filter:focus {
    outline: none;
    border-color: var(--g-border-strong);
  }

  .filter::placeholder {
    color: var(--g-text-3);
  }

  .status-item {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 6px 12px;
    min-width: 86px;
    border-radius: var(--radius-full);
    background: var(--g-surface);
    border: 1px solid var(--g-border);
    font-size: 12.5px;
    color: var(--g-text-2);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .status-item.paused {
    color: var(--g-warning);
  }

  footer {
    display: flex;
    flex-direction: column;
    margin-top: auto;
    padding-top: 16px;
  }

  .disclaimer {
    max-width: 640px;
    margin: 0 auto;
    text-align: center;
    font-size: 12px;
    line-height: 1.6;
    color: var(--g-text-2);
    text-shadow: 0 1px 6px rgba(0, 0, 0, 0.4);
  }

  .disclaimer a {
    color: var(--g-text-2);
    text-decoration: none;
  }

  .disclaimer a:hover {
    color: var(--g-text-1);
  }

  .github-slot {
    position: fixed;
    right: 20px;
    bottom: 20px;
    z-index: 40;
  }

  @media (max-width: 760px) {
    .topbar {
      border-radius: var(--g-radius-lg);
    }

    .search {
      order: 3;
      flex: 1 1 100%;
    }

    .divider {
      display: none;
    }

    .clock {
      display: none;
    }

    .list-right {
      width: 100%;
      justify-content: flex-end;
    }

    .filter {
      flex: 1;
      width: auto;
    }
  }

  @media (max-width: 560px) {
    .github-slot {
      right: 12px;
      bottom: 12px;
    }
  }
</style>
