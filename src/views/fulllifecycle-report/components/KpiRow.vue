<template>
  <div class="kpi-row">
    <div
      v-for="k in kpis"
      :key="k.label"
      class="kpi"
      :class="{ 'kpi-clickable': k.label === '未回款' }"
      :title="k.label === '未回款' ? '点击过滤未回款记录' : ''"
      @click="$emit('kpi-click', k.label)"
    >
      <div class="k-label">{{ k.label }}</div>
      <div class="k-value" :class="k.tone">{{ k.value }}</div>
      <div class="k-foot" v-html="k.foot"></div>
    </div>
  </div>
</template>

<script setup>
defineProps({ kpis: { type: Array, default: () => [] } })
defineEmits(['kpi-click'])
</script>
