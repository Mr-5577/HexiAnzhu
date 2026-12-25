<template>
  <div class="card">
    <div class="lifecycle">
      <div
        v-for="(n, i) in nodes"
        :key="i"
        class="lc-node"
        :class="n.state"
        @click="$emit('node', i)"
      >
        <div v-if="n.riskTag" class="lc-risktag">⚠ {{ n.riskTag }}</div>
        <div class="lc-dot">{{ (n.state === 'warn' || n.state === 'miss') ? '!' : (n.state === 'done' ? '✓' : '') }}</div>
        <div class="lc-name">{{ n.name }}</div>
        <div class="lc-date">{{ n.date }}</div>
        <div class="lc-sub">{{ n.sub }}</div>
      </div>
    </div>
    <div class="lc-hint">🔵 闪烁 = <b>当前进行节点</b> · 🔵 实心蓝 = 已完成 · 🟡 黄圈 = 有欠款未清 · 🔴 红色 = <b>缺失（应办未办）</b> · <b style="color:var(--danger)">⚠ 红色标注</b> = 触发风险（显示在对应节点上方） · ⚪ 灰色 = 未到达。点击任意节点查看明细。</div>
  </div>
</template>

<script setup>
defineProps({ nodes: { type: Array, default: () => [] } })
defineEmits(['node'])
</script>
