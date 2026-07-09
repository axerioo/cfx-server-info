<script lang="ts">
  import { favorites, removeFavorite, updateFavorite, exportFavorites, importFavorites } from '../lib/favorites.svelte'
  import { confirmAction } from '../lib/confirm.svelte'
  import { notify } from '../lib/notifications.svelte'
  import { lockScroll, unlockScroll } from '../../lib/scrollLock'
  import Icon from './Icon.svelte'

  let { open = $bindable(), onSelect }: { open: boolean; onSelect: (id: string) => void } = $props()

  let editingId = $state<string | null>(null)
  let editName = $state('')
  let editNote = $state('')

  const close = () => {
    editingId = null
    open = false
  }

  const startEdit = (id: string) => {
    const entry = favorites.find((favorite) => favorite.id === id)
    if (!entry) return
    editingId = id
    editName = entry.name
    editNote = entry.note
  }

  const saveEdit = () => {
    if (!editingId) return
    updateFavorite(editingId, { name: editName, note: editNote })
    notify('success', 'Favorite updated.')
    editingId = null
  }

  const remove = async (id: string, name: string) => {
    const confirmed = await confirmAction({
      title: 'Remove favorite',
      message: `Remove "${name}" (${id}) from your favorites?`,
      confirmLabel: 'Remove',
    })
    if (!confirmed) return
    removeFavorite(id)
    notify('info', `Removed "${name}" from favorites.`)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (open && event.key === 'Escape') close()
  }

  $effect(() => {
    if (!open) return
    lockScroll()
    return unlockScroll
  })

  let fileInput: HTMLInputElement | undefined = $state()

  const exportToFile = () => {
    const blob = new Blob([exportFavorites()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'cfx-favorites.json'
    link.click()
    URL.revokeObjectURL(url)
    notify('success', `Exported ${favorites.length} favorite${favorites.length === 1 ? '' : 's'}.`)
  }

  const importFromFile = async (event: Event) => {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return

    const result = importFavorites(await file.text())
    if (!result) {
      notify('error', 'This file is not a valid favorites export.')
      return
    }
    notify('success', `Imported ${result.added} favorite${result.added === 1 ? '' : 's'}.`, {
      detail: result.skipped > 0 ? `${result.skipped} skipped (already on the list).` : undefined,
    })
  }
</script>

<svelte:window onkeydown={onKeyDown} />

{#if open}
  <div class="overlay" onclick={(e) => e.target === e.currentTarget && close()} role="presentation">
    <aside class="drawer glass-strong" aria-label="Favorite servers">
      <header>
        <h2><Icon name="star" size={15} /> Favorites</h2>
        <button class="close" aria-label="Close favorites" onclick={close}><Icon name="x" size={16} /></button>
      </header>

      {#if favorites.length === 0}
        <p class="empty">No favorites yet.<br />Load a server and press the star to save it here.</p>
      {:else}
        <ul>
          {#each favorites as favorite (favorite.id)}
            <li>
              {#if editingId === favorite.id}
                <form class="edit" onsubmit={(e) => { e.preventDefault(); saveEdit() }}>
                  <input class="field" bind:value={editName} placeholder="Name" aria-label="Favorite name" />
                  <input class="field" bind:value={editNote} placeholder="Note (optional)" aria-label="Favorite note" />
                  <div class="edit-actions">
                    <button type="submit" class="btn primary">Save</button>
                    <button type="button" class="btn" onclick={() => (editingId = null)}>Cancel</button>
                  </div>
                </form>
              {:else}
                <button class="entry" onclick={() => { onSelect(favorite.id); close() }} title="Load this server">
                  <span class="name">{favorite.name}</span>
                  <span class="meta">
                    <code class="id">{favorite.id}</code>
                    {#if favorite.note}<span class="note">{favorite.note}</span>{/if}
                  </span>
                </button>
                <div class="actions">
                  <button class="icon-action" title="Edit name and note" aria-label="Edit favorite" onclick={() => startEdit(favorite.id)}>
                    <Icon name="edit" size={14} />
                  </button>
                  <button class="icon-action danger" title="Remove from favorites" aria-label="Remove favorite" onclick={() => remove(favorite.id, favorite.name)}>
                    <Icon name="trash" size={14} />
                  </button>
                </div>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}

      <div class="io">
        <button class="btn" onclick={() => fileInput?.click()}>
          <Icon name="upload" size={13} /> Import
        </button>
        <button class="btn" disabled={favorites.length === 0} onclick={exportToFile}>
          <Icon name="download" size={13} /> Export
        </button>
        <input
          class="file-input"
          type="file"
          accept="application/json,.json"
          bind:this={fileInput}
          onchange={importFromFile}
        />
      </div>
    </aside>
  </div>
{/if}

<style>
  .overlay {
    position: fixed;
    inset: 0;
    z-index: 70;
    background: rgba(0, 0, 0, 0.35);
  }

  .drawer {
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    width: min(400px, 100vw);
    display: flex;
    flex-direction: column;
    border-radius: 0;
    border-top: none;
    border-left: none;
    border-bottom: none;
    overflow: hidden;
    animation: slide 0.25s var(--ease-out);
  }

  @keyframes slide {
    from {
      transform: translateX(-40px);
      opacity: 0;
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

  .empty {
    flex: 1;
    margin: 0;
    padding: 32px 18px;
    text-align: center;
    color: var(--g-text-3);
    font-size: 13.5px;
    line-height: 1.7;
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  li {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .entry {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    min-width: 0;
    padding: 10px 12px;
    border-radius: var(--g-radius);
    border: 1px solid var(--g-border);
    background: var(--g-inset);
    color: var(--g-text-1);
    text-align: left;
    transition: background 0.15s, border-color 0.15s;
  }

  .entry:hover {
    background: var(--g-chip-hover);
    border-color: var(--g-border-strong);
  }

  .name {
    max-width: 100%;
    font-size: 14px;
    font-weight: 550;
    overflow-wrap: anywhere;
  }

  .meta {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-width: 0;
  }

  .id {
    flex-shrink: 0;
    white-space: nowrap;
    font-size: 11.5px;
    font-family: var(--mono);
    color: var(--g-text-3);
    background: var(--g-field);
    padding: 1px 6px;
    border-radius: 5px;
  }

  .note {
    font-size: 12px;
    color: var(--g-text-3);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 4px;
    flex-shrink: 0;
  }

  .icon-action {
    display: flex;
    padding: 6px;
    border-radius: 8px;
    border: 1px solid var(--g-border);
    background: var(--g-chip);
    color: var(--g-text-2);
    transition: color 0.15s, background 0.15s;
  }

  .icon-action:hover {
    color: var(--g-text-1);
    background: var(--g-chip-hover);
  }

  .icon-action.danger:hover {
    color: var(--g-error);
    border-color: var(--g-error);
  }

  .edit {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .field {
    padding: 8px 11px;
    border-radius: var(--g-radius);
    border: 1px solid var(--g-border);
    background: var(--g-field);
    color: var(--g-text-1);
    font-size: 13px;
  }

  .field::placeholder {
    color: var(--g-text-3);
  }

  .edit-actions {
    display: flex;
    gap: 6px;
  }

  .io {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    flex-shrink: 0;
    padding: 12px;
    border-top: 1px solid var(--g-border);
  }

  .file-input {
    display: none;
  }

  .btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 14px;
    border-radius: var(--radius-full);
    border: 1px solid var(--g-border);
    background: var(--g-chip);
    color: var(--g-text-2);
    font-size: 12.5px;
    transition: color 0.15s, background 0.15s;
  }

  .btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .btn:hover {
    color: var(--g-text-1);
    background: var(--g-chip-hover);
  }

  .btn.primary {
    background: var(--g-solid);
    border-color: var(--g-border-strong);
    color: var(--g-text-1);
  }

  .btn.primary:hover {
    background: var(--g-solid-hover);
  }
</style>
