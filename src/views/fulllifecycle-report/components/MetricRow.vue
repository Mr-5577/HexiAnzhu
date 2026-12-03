<template>
  <div class="card"><div class="metric-row">
    <div class="metric" v-for="(m, i) in metrics" :key="i">
      <div class="m-v" :class="m.c">{{ m.v }}</div>
      <div class="m-l">{{ m.l }}</div>
    </div>
  </div></div>
</template>

<script setup>
defineProps({ metrics: { type: Array, default: () => [] } })
</script>
