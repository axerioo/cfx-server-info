<script lang="ts">
  import { copyText } from '../lib/clipboard'

  let { resources, filter }: { resources: string[]; filter: string } = $props()

  const filtered = $derived.by(() => {
    const query = filter.trim().toLowerCase()
    const sorted = [...resources].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
    if (!query) return sorted
    return sorted.filter((resource) => resource.toLowerCase().includes(query))
  })
</script>

<div class="resources glass">
  {#if filtered.length === 0}
    <p class="empty">
      {resources.length === 0 ? 'This server does not expose its resource list.' : 'No resources match your search.'}
    </p>
  {:else}
    <p class="count">{filtered.length} of {resources.length} resources</p>
    <div class="grid">
      {#each filtered as resource (resource)}
        <button class="resource" title="Copy name" onclick={() => copyText(resource, 'Resource name')}>
          {resource}
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .resources {
    padding: 14px 16px;
  }

  .empty {
    margin: 0;
    padding: 24px 0;
    text-align: center;
    color: var(--g-text-3);
    font-size: 14px;
  }

  .count {
    margin: 0 0 12px;
    font-size: 12.5px;
    color: var(--g-text-3);
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    gap: 6px;
  }

  .resource {
    padding: 6px 11px;
    border-radius: var(--g-radius);
    border: 1px solid var(--g-border);
    background: var(--g-inset);
    color: var(--g-text-2);
    font-size: 12.5px;
    font-family: var(--mono);
    text-align: left;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: color 0.15s, background 0.15s;
  }

  .resource:hover {
    color: var(--g-text-1);
    background: var(--g-chip-hover);
  }

  @media (max-width: 640px) {
    .grid {
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    }
  }
</style>
