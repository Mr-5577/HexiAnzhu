<template>
  <div class="info-grid">
    <div class="ig" v-for="(row, i) in rows" :key="i">
      <label>{{ row[0] }}</label>
      <span v-html="row[1]"></span>
    </div>
  </div>
</template>

<script setup>
defineProps({ rows: { type: Array, default: () => [] } })
</script>
