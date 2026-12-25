<template>
  <div class="card">
    <div id="dRiskAlert">
      <div v-if="triggered.length" class="risk-alert warn">
        ⚠ 本笔交易触发 <b>{{ triggered.length }}</b> 项预警：
        <template v-for="(r, i) in triggered" :key="r.id">
          <b v-if="i > 0">、</b><b>{{ r.cat }} · {{ r.point }}</b>（{{ r.level }}）
        </template>
      </div>
      <div v-else class="risk-alert ok">✓ 本笔交易各项风险检查正常，未触发预警</div>
    </div>

    <div class="risk-cats">
      <div
        v-for="c in cats"
        :key="c.cat"
        class="rcat"
        :class="{ 'has-warn': c.warn > 0, open: opened.includes(c.cat) }"
        @click="toggleCat(c.cat)"
      >
        <div class="rc-t">
          {{ c.cat }}
          <span v-if="c.warn > 0" class="badge b-red">{{ c.warn }} 项预警</span>
        </div>
        <div class="rc-s">
          <span>检查 {{ c.rows.length }} 项</span>
          <span style="color:var(--primary);">{{ opened.includes(c.cat) ? '收起 ▲' : '明细 ▼' }}</span>
        </div>
      </div>
    </div>

    <div class="rcat-detail" v-for="c in shownCats" :key="c.cat">
      <h4>{{ c.cat }}</h4>
      <table>
        <thead><tr>
          <th style="width:170px;">风险点</th><th style="width:300px;">判定规则（数据口径）</th>
          <th>本笔交易情况</th><th style="width:64px;">等级</th><th style="width:80px;">状态</th>
        </tr></thead>
        <tbody>
          <tr v-for="r in c.rows" :key="r.id" :style="r.state === 'risk' ? 'background:#fff7f7;' : ''">
            <td><b>{{ r.point }}</b></td>
            <td style="color:var(--gray);">{{ r.rule }}</td>
            <td v-html="r.situation"></td>
            <td><span class="badge" :class="lvMap[r.level]">{{ r.level }}</span></td>
            <td class="risk-status"><span class="badge" :class="stateMap[r.state]">{{ r.status }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  risks: { type: Array, default: () => [] },
  categories: { type: Array, default: () => [] }
})

const lvMap = { '高': 'b-red', '中': 'b-orange', '低': 'b-green', '—': 'b-gray' }
const stateMap = { ok: 'b-green', risk: 'b-red', warn: 'b-orange', na: 'b-gray' }

const triggered = computed(() => props.risks.filter(r => r.state === 'risk' || r.state === 'warn'))
const cats = computed(() => props.categories.map(c => {
  const rows = props.risks.filter(r => r.cat === c)
  return { cat: c, rows, warn: rows.filter(r => r.state === 'risk' || r.state === 'warn').length }
}))

const opened = ref([])
function resetOpened() {
  opened.value = cats.value.filter(c => c.warn > 0).map(c => c.cat)
}
// 切换交易（risks 变化）时恢复默认：仅预警分类展开
watch(() => props.risks, resetOpened, { immediate: true })

const shownCats = computed(() => cats.value.filter(c => opened.value.includes(c.cat)))
function toggleCat(cat) {
  const i = opened.value.indexOf(cat)
  if (i >= 0) opened.value.splice(i, 1)
  else opened.value.push(cat)
}
</script>
