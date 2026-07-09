<script lang="ts">
  import type { CfxServerData } from '../lib/types'
  import { formatRelative, localeFlag, gameName } from '../lib/format'
  import { stripCfxCodes } from '../lib/cfxText'
  import { copyText } from '../lib/clipboard'
  import { settings } from '../lib/settings.svelte'
  import ColoredText from './ColoredText.svelte'
  import Icon from './Icon.svelte'

  let { id, data }: { id: string; data: CfxServerData } = $props()

  let bannerFailed = $state(false)
  $effect(() => {
    // Reset the failure flag when a different server is loaded
    void id
    bannerFailed = false
  })

  const vars = $derived(data.vars ?? {})
  const maxClients = $derived(data.svMaxclients ?? data.sv_maxclients ?? (Number(vars.sv_maxClients) || 0))
  const flag = $derived(localeFlag(vars.locale))
  const game = $derived(gameName(data.vars))
  const lastSeen = $derived(formatRelative(data.lastSeen))
  const tags = $derived(
    (vars.tags ?? '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 12),
  )
  const endpoints = $derived(data.connectEndPoints ?? [])
  const isPrivate = $derived(data.private === true)
  const description = $derived(vars.sv_projectDesc ? stripCfxCodes(vars.sv_projectDesc) : null)
  const serverVersion = $derived(data.server?.replace('FXServer-master SERVER ', '') ?? null)

  const supportLabel = $derived.by(() => {
    switch (data.support_status) {
      case 'supported':
        return { text: 'Supported artifact', kind: 'ok' }
      case 'end_of_support':
        return { text: 'End of support', kind: 'warn' }
      case 'end_of_life':
        return { text: 'End of life', kind: 'bad' }
      default:
        return null
    }
  })
</script>

<section class="hero glass">
  {#if vars.banner_detail && !bannerFailed}
    <div class="banner">
      <img src={vars.banner_detail} alt="" loading="lazy" onerror={() => (bannerFailed = true)} />
    </div>
  {/if}

  <div class="content">
    <div class="main">
      <div class="title-row">
        <h1 class="hostname"><ColoredText text={data.hostname ?? id} /></h1>
        {#if isPrivate}
          <span class="badge private" title="The owner hides this server from public listings">
            <Icon name="lock" size={12} /> Private
          </span>
        {/if}
      </div>

      {#if description}
        <p class="description">{description}</p>
      {/if}

      <div class="chips">
        <span class="chip" title="Players online">
          <Icon name="users" size={14} />
          {data.clients ?? 0}<span class="dim">/{maxClients}</span>
        </span>
        {#if game}
          <span class="chip" title="Game"><Icon name="gamepad" size={14} /> {game}</span>
        {/if}
        {#if data.gametype}
          <span class="chip" title="Game type"><Icon name="tag" size={14} /> {stripCfxCodes(data.gametype)}</span>
        {/if}
        {#if data.mapname}
          <span class="chip" title="Map"><Icon name="map" size={14} /> {stripCfxCodes(data.mapname)}</span>
        {/if}
        {#if vars.locale}
          <span class="chip" title="Locale">{#if flag}<span class="flag">{flag}</span>{/if}{vars.locale}</span>
        {/if}
        {#if vars.sv_enforceGameBuild}
          <span class="chip" title="Enforced game build"><Icon name="package" size={14} /> build {vars.sv_enforceGameBuild}</span>
        {/if}
        {#if vars.onesync_enabled === 'true'}
          <span class="chip" title="OneSync enabled">OneSync</span>
        {/if}
        {#if serverVersion}
          <span class="chip" title="FXServer version"><Icon name="server" size={14} /> {serverVersion}</span>
        {/if}
        {#if data.resources}
          <span class="chip" title="Resources"><Icon name="package" size={14} /> {data.resources.length} resources</span>
        {/if}
      </div>

      {#if tags.length > 0}
        <div class="tags">
          {#each tags as tag (tag)}
            <span class="tag">{tag}</span>
          {/each}
        </div>
      {/if}

      {#if settings.showEndpoints}
        <div class="endpoints">
          <span class="endpoints-label"><Icon name="plug" size={14} /> Connect</span>
          {#if isPrivate && endpoints.every((endpoint) => endpoint.includes('private-placeholder'))}
            <span class="endpoint-hidden">ENDPOINT HIDDEN</span>
          {:else}
            {#each endpoints as endpoint (endpoint)}
              <button class="endpoint" title="Copy endpoint" onclick={() => copyText(endpoint, 'Endpoint')}>
                {endpoint}
                <Icon name="copy" size={12} />
              </button>
            {/each}
          {/if}
          <button class="endpoint" title="Copy join link" onclick={() => copyText(`https://cfx.re/join/${id}`, 'Join link')}>
            cfx.re/join/{id}
            <Icon name="copy" size={12} />
          </button>
        </div>
      {/if}
    </div>

    <aside class="owner">
      <div class="owner-head">
        {#if data.ownerAvatar}
          <img class="avatar" src={data.ownerAvatar} alt="" loading="lazy" />
        {/if}
        <div>
          <span class="owner-label"><Icon name="crown" size={12} /> Owner</span>
          {#if data.ownerProfile}
            <a class="owner-name" href={data.ownerProfile} target="_blank" rel="noopener">
              {data.ownerName ?? 'unknown'}
              <Icon name="external-link" size={12} />
            </a>
          {:else}
            <span class="owner-name">{data.ownerName ?? 'unknown'}</span>
          {/if}
        </div>
      </div>

      <dl class="facts">
        {#if typeof data.upvotePower === 'number'}
          <div class="fact">
            <dt><Icon name="thumbs-up" size={13} /> Upvotes</dt>
            <dd>{data.upvotePower}</dd>
          </div>
        {/if}
        {#if typeof data.burstPower === 'number'}
          <div class="fact">
            <dt><Icon name="zap" size={13} /> Burst</dt>
            <dd>{data.burstPower}</dd>
          </div>
        {/if}
        {#if lastSeen}
          <div class="fact">
            <dt><Icon name="clock" size={13} /> Last seen</dt>
            <dd>{lastSeen}</dd>
          </div>
        {/if}
        {#if supportLabel}
          <div class="fact">
            <dt><Icon name="shield" size={13} /> Artifact</dt>
            <dd class="support {supportLabel.kind}">{supportLabel.text}</dd>
          </div>
        {/if}
      </dl>
    </aside>
  </div>
</section>

<style>
  .hero {
    overflow: hidden;
  }

  .banner {
    height: 120px;
    border-bottom: 1px solid var(--g-border);
  }

  .banner img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .content {
    display: grid;
    grid-template-columns: 1fr 280px;
    gap: 20px;
    padding: 18px 20px;
  }

  .title-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
  }

  .hostname {
    margin: 0;
    font-size: clamp(17px, 2.2vw, 23px);
    font-weight: 650;
    line-height: 1.3;
    overflow-wrap: anywhere;
    text-shadow: 0 1px 12px rgba(0, 0, 0, 0.3);
  }

  .badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 10px;
    border-radius: var(--radius-full);
    font-size: 12px;
    font-weight: 600;
  }

  .badge.private {
    background: var(--g-warning-bg);
    color: var(--g-warning);
    border: 1px solid rgba(255, 212, 121, 0.35);
  }

  .description {
    margin: 8px 0 0;
    font-size: 13.5px;
    color: var(--g-text-2);
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 14px;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 11px;
    border-radius: var(--radius-full);
    background: var(--g-chip);
    border: 1px solid var(--g-border);
    font-size: 12.5px;
    color: var(--g-text-1);
    white-space: nowrap;
  }

  .chip .dim {
    color: var(--g-text-3);
  }

  .flag {
    margin-right: 4px;
  }

  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 10px;
  }

  .tag {
    padding: 2px 9px;
    border-radius: var(--radius-full);
    background: var(--g-accent-bg);
    color: var(--g-accent);
    font-size: 11.5px;
  }

  .endpoints {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--g-border);
  }

  .endpoints-label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12.5px;
    color: var(--g-text-3);
  }

  .endpoint {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 11px;
    border-radius: var(--radius-full);
    background: var(--g-chip);
    border: 1px solid var(--g-border);
    color: var(--g-text-2);
    font-size: 12.5px;
    font-family: var(--mono);
    transition: color 0.15s, background 0.15s;
  }

  .endpoint:hover {
    color: var(--g-text-1);
    background: var(--g-chip-hover);
  }

  .endpoint-hidden {
    font-size: 12.5px;
    color: var(--g-text-3);
    font-style: italic;
  }

  .owner {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 14px;
    border-radius: var(--g-radius);
    background: var(--g-inset);
    border: 1px solid var(--g-border);
    align-self: start;
  }

  .owner-head {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .avatar {
    width: 44px;
    height: 44px;
    border-radius: var(--g-radius);
    border: 1px solid var(--g-border);
    object-fit: cover;
  }

  .owner-label {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 11.5px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--g-text-3);
  }

  .owner-name {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    margin-top: 2px;
    font-size: 15px;
    font-weight: 600;
    color: var(--g-text-1);
    text-decoration: none;
  }

  a.owner-name:hover {
    color: var(--g-accent);
  }

  .facts {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
  }

  .fact {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }

  .fact dt {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12.5px;
    color: var(--g-text-3);
  }

  .fact dd {
    margin: 0;
    font-size: 13px;
    color: var(--g-text-1);
  }

  .support.ok {
    color: var(--g-success);
  }
  .support.warn {
    color: var(--g-warning);
  }
  .support.bad {
    color: var(--g-error);
  }

  @media (max-width: 860px) {
    .content {
      grid-template-columns: 1fr;
      padding: 14px;
    }

    .banner {
      height: 84px;
    }
  }
</style>
