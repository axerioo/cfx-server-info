<script lang="ts">
  import { parseCfxText } from '../lib/cfxText'

  let { text }: { text: string } = $props()

  const segments = $derived(parseCfxText(text))
</script>

{#each segments as segment, index (index)}<span
    style:color={segment.color}>{segment.text}</span>{/each}
