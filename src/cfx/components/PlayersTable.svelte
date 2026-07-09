<script lang="ts">
  import type { CfxPlayer } from '../lib/types'
  import { parseIdentifiers, type ParsedIdentifier } from '../lib/identifiers'
  import { pingColor } from '../lib/format'
  import { settings } from '../lib/settings.svelte'
  import ColoredText from './ColoredText.svelte'
  import Icon from './Icon.svelte'

  let { players, filter }: { players: CfxPlayer[]; filter: string } = $props()

  type SortKey = 'id' | 'name' | 'ping'
  let sortKey = $state<SortKey>('id')
  let sortAsc = $state(true)

  let expanded = $state<Set<number>>(new Set())
  let revealed = $state<Set<number>>(new Set())

  $effect(() => {
    // Collapse expanded rows when the player list refreshes with new data.
    void players
    expanded = new Set()
    revealed = new Set()
  })

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) sortAsc = !sortAsc
    else {
      sortKey = key
      sortAsc = true
    }
  }

  const toggleExpand = (id: number) => {
    const next = new Set(expanded)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    expanded = next
  }

  const toggleReveal = (id: number) => {
    const next = new Set(revealed)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    revealed = next
  }

  const filtered = $derived.by(() => {
    const query = filter.trim().toLowerCase()
    let list = players
    if (query) {
      list = list.filter(
        (player) => player.name.toLowerCase().includes(query) || String(player.id).startsWith(query),
      )
    }
    const direction = sortAsc ? 1 : -1
    return [...list].sort((a, b) => {
      if (sortKey === 'name') return a.name.localeCompare(b.name) * direction
      return (a[sortKey] - b[sortKey]) * direction
    })
  })

  // No identifiers on any player -> skip the Platforms/Details columns
  const anyIdentifiers = $derived(players.some((player) => (player.identifiers?.length ?? 0) > 0))

  const PLATFORM_ICON: Partial<Record<ParsedIdentifier['kind'], string>> = {
    steam: 'steam',
    discord: 'discord',
    fivem: 'forum',
    license: 'key',
    license2: 'key',
    xbl: 'gamepad',
    live: 'globe',
    other: 'tag',
  }

  const linkable = (identifiers: ParsedIdentifier[]) => identifiers.filter((identifier) => identifier.link)
</script>

<div class="table-wrap glass">
  {#if filtered.length === 0}
    <p class="empty">
      {players.length === 0 ? 'No player data - the server may be empty.' : 'No players match your search.'}
    </p>
  {:else}
    <table>
      <thead>
        <tr>
          <th class="col-id">
            <button class="sort" onclick={() => toggleSort('id')}>
              ID {#if sortKey === 'id'}<span class="dir">{sortAsc ? '▲' : '▼'}</span>{/if}
            </button>
          </th>
          <th class="col-name">
            <button class="sort" onclick={() => toggleSort('name')}>
              Name {#if sortKey === 'name'}<span class="dir">{sortAsc ? '▲' : '▼'}</span>{/if}
            </button>
          </th>
          {#if anyIdentifiers}
            <th class="col-platforms">Platforms</th>
          {/if}
          <th class="col-ping">
            <button class="sort" onclick={() => toggleSort('ping')}>
              Ping {#if sortKey === 'ping'}<span class="dir">{sortAsc ? '▲' : '▼'}</span>{/if}
            </button>
          </th>
          {#if anyIdentifiers}
            <th class="col-expand"><span class="visually-hidden">Details</span></th>
          {/if}
        </tr>
      </thead>
      <tbody>
        {#each filtered as player (player.id)}
          {@const identifiers = parseIdentifiers(player.identifiers)}
          {@const links = linkable(identifiers)}
          {@const isExpanded = expanded.has(player.id)}
          <tr class="player-row" class:expanded={isExpanded}>
            <td class="col-id">{player.id}</td>
            <td class="col-name"><ColoredText text={player.name} /></td>
            {#if anyIdentifiers}
              <td class="col-platforms">
                {#if links.length > 0}
                  {#each links as identifier (identifier.raw)}
                    <a
                      class="platform"
                      href={identifier.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="{identifier.label} profile"
                    >
                      <Icon name={PLATFORM_ICON[identifier.kind] ?? 'tag'} size={15} />
                    </a>
                  {/each}
                {:else}
                  <span class="none" title="No linkable identifiers shared">-</span>
                {/if}
              </td>
            {/if}
            <td class="col-ping" style:color={pingColor(player.ping)}>{player.ping} ms</td>
            {#if anyIdentifiers}
              <td class="col-expand">
                {#if identifiers.length > 0}
                  <button
                    class="expand"
                    class:open={isExpanded}
                    aria-expanded={isExpanded}
                    title={isExpanded ? 'Hide details' : 'Show details'}
                    onclick={() => toggleExpand(player.id)}
                  >
                    <Icon name="chevron-down" size={15} />
                  </button>
                {/if}
              </td>
            {/if}
          </tr>
          {#if isExpanded}
            <tr class="details-row">
              <td colspan="5">
                <div class="details">
                  <div class="identifiers">
                    {#each identifiers as identifier (identifier.raw)}
                      {@const hidden = settings.hideSensitive && !revealed.has(player.id)}
                      <div class="identifier">
                        <span class="id-label">
                          <Icon name={PLATFORM_ICON[identifier.kind] ?? 'tag'} size={13} />
                          {identifier.label}
                        </span>
                        {#if hidden}
                          <span class="id-value masked">••••••••••••</span>
                        {:else}
                          <span class="id-value">{identifier.value}</span>
                        {/if}
                      </div>
                    {/each}
                  </div>
                  {#if settings.hideSensitive}
                    <div class="details-actions">
                      <button class="detail-btn" onclick={() => toggleReveal(player.id)}>
                        <Icon name={revealed.has(player.id) ? 'eye-off' : 'eye'} size={13} />
                        {revealed.has(player.id) ? 'Hide identifiers' : 'Reveal identifiers'}
                      </button>
                    </div>
                  {/if}
                </div>
              </td>
            </tr>
          {/if}
        {/each}
      </tbody>
    </table>
  {/if}
</div>

<style>
  .table-wrap {
    overflow: hidden;
  }

  .empty {
    margin: 0;
    padding: 32px 16px;
    text-align: center;
    color: var(--g-text-3);
    font-size: 14px;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;
  }

  thead th {
    padding: 11px 16px;
    text-align: left;
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--g-text-3);
    border-bottom: 1px solid var(--g-border);
    background: var(--g-l2);
    white-space: nowrap;
  }

  .sort {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    text-transform: inherit;
    letter-spacing: inherit;
  }

  .sort:hover {
    color: var(--g-text-1);
  }

  .dir {
    font-size: 9px;
  }

  tbody td {
    padding: 9px 16px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    vertical-align: middle;
  }

  tbody tr:last-child td {
    border-bottom: none;
  }

  .player-row:hover {
    background: var(--g-l2);
  }

  .player-row.expanded,
  .player-row.expanded:hover {
    background: var(--g-l2);
  }

  .col-id {
    width: 64px;
    color: var(--g-text-3);
    font-variant-numeric: tabular-nums;
  }

  .col-name {
    overflow-wrap: anywhere;
    text-shadow: 0 1px 8px rgba(0, 0, 0, 0.35);
  }

  .col-platforms {
    width: 120px;
    white-space: nowrap;
  }

  .platform {
    display: inline-flex;
    padding: 4px;
    margin-right: 2px;
    border-radius: 6px;
    color: var(--g-text-2);
    transition: color 0.15s, background 0.15s;
  }

  .platform:hover {
    color: var(--g-text-1);
    background: var(--g-chip);
  }

  .none {
    color: var(--g-text-3);
  }

  .col-ping {
    width: 90px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .col-expand {
    width: 48px;
    text-align: right;
  }

  .expand {
    display: inline-flex;
    padding: 5px;
    border: none;
    border-radius: 6px;
    background: none;
    color: var(--g-text-3);
    transition: transform 0.2s var(--ease-out), color 0.15s;
  }

  .expand:hover {
    color: var(--g-text-1);
    background: var(--g-chip);
  }

  .expand.open {
    transform: rotate(180deg);
  }

  .details-row td {
    padding: 0;
    background: var(--g-l2);
  }

  .details {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 16px;
  }

  .identifiers {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 6px;
  }

  .identifier {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-radius: var(--g-radius);
    background: var(--g-inset);
    border: 1px solid var(--g-border);
    min-width: 0;
  }

  .id-label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    width: 92px;
    font-size: 12px;
    color: var(--g-text-3);
  }

  .id-value {
    flex: 1;
    min-width: 0;
    font-size: 12.5px;
    font-family: var(--mono);
    color: var(--g-text-2);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .id-value.masked {
    letter-spacing: 0.1em;
    color: var(--g-text-3);
  }

  .details-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }

  .detail-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 12px;
    border-radius: var(--radius-full);
    border: 1px solid var(--g-border);
    background: var(--g-chip);
    color: var(--g-text-2);
    font-size: 12.5px;
    transition: color 0.15s, background 0.15s;
  }

  .detail-btn:hover {
    color: var(--g-text-1);
    background: var(--g-chip-hover);
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }

  @media (max-width: 640px) {
    table {
      font-size: 13px;
    }

    thead th,
    tbody td {
      padding: 8px 10px;
    }

    .col-id {
      width: 40px;
    }

    .col-platforms {
      width: 80px;
    }

    .col-ping {
      width: 70px;
    }

  }
</style>
