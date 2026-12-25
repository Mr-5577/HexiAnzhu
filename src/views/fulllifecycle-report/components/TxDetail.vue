<template>
  <div class="page">
    <div class="crumbs">
      <a @click="$emit('back')">交易总览</a> / <b>交易详情 <span>{{ tx.txNo }}</span></b>
    </div>

    <div class="detail-head">
      <div class="title">{{ tx.title }}</div>
      <span class="badge" :class="'b-' + tx.status.tone">{{ tx.status.text }}</span>
      <span class="badge" :class="'b-' + tx.risk.tone">{{ tx.risk.text }}</span>
      <div style="margin-left:auto;">
        <button class="btn btn-primary" @click="$emit('export')">导出分析报告</button>
        <button class="btn btn-plain" style="margin-left:8px;" @click="$emit('back')">返回列表</button>
      </div>
    </div>

    <div class="grid-2 grid-2-detail">
      <div class="card">
        <h3>🏠 房源信息 <span class="sub">数据来源：房源查询</span></h3>
        <InfoGrid :rows="tx.house" />
      </div>
      <div class="card">
        <h3>📄 交易信息 <span class="sub">数据来源：认购 / 签约</span></h3>
        <InfoGrid :rows="tx.txInfo" />
        <div class="tx-remark">
          <span class="tx-remark-label">其他说明：</span>
          <span style="white-space:pre-wrap;">{{ tx.remark || '无' }}</span>
        </div>
      </div>
    </div>

    <OwnerTable :owners="tx.owners" :owner-types="ownerTypes" />

    <div class="section-title">交易全周期链路 <span style="font-weight:400;font-size:12px;color:var(--gray);">（点击节点穿透查看该节点明细）</span></div>
    <LifecycleBar :nodes="tx.lc" @node="i => $emit('node', i)" />

    <div class="section-title">交易指标 <span style="font-weight:400;font-size:12px;color:var(--gray);">（由交易节点数据计算）</span></div>
    <MetricRow :metrics="tx.metrics" />

    <div class="section-title">风险指标 <span style="font-weight:400;font-size:12px;color:var(--gray);">（预警项由系统数据自动计算 · 点击分类卡下探明细）</span></div>
    <RiskPanel :risks="tx.risks" :categories="riskCategories" />

    <!-- 销售赠送模块：接口暂未提供明细，先隐藏（待接口就绪后恢复） -->
    <!-- <div class="section-title">销售赠送 <span style="font-weight:400;font-size:12px;color:var(--gray);">（数据来源：销售赠送平台，按认购唯一标识关联）</span></div>
    <GiftPanel :gift="tx.gift" @open-gift="$emit('open-gift')" /> -->
  </div>
</template>

<script setup>
import InfoGrid from './InfoGrid.vue'
import OwnerTable from './OwnerTable.vue'
import LifecycleBar from './LifecycleBar.vue'
import MetricRow from './MetricRow.vue'
import RiskPanel from './RiskPanel.vue'

defineProps({
  tx: { type: Object, required: true },
  ownerTypes: { type: Array, default: () => [] },
  riskCategories: { type: Array, default: () => [] }
})
defineEmits(['back', 'export', 'node'])
</script>
