<template>
  <div class="mask" :class="{ show: visible }" @click.self="$emit('close')">
    <div class="modal">
      <div class="modal-head">
        <div class="t">{{ title }}</div>
        <button class="x" @click="$emit('close')">×</button>
      </div>
      <div class="modal-body">
        <template v-if="config">
          <!-- 多段结构（如 签约+网签） -->
          <template v-if="config.sections">
            <div v-for="(s, i) in config.sections" :key="i" :style="i > 0 ? 'margin-top:16px;' : ''">
              <div v-if="s.title" style="font-weight:700;font-size:13px;margin-bottom:8px;">{{ s.title }}</div>
              <table v-if="s.head">
                <thead><tr><th v-for="(h, hi) in s.head" :key="hi">{{ h }}</th></tr></thead>
                <tbody>
                  <tr v-for="(r, ri) in s.rows" :key="ri">
                    <td v-for="(c, ci) in r" :key="ci" v-html="c"></td>
                  </tr>
                </tbody>
              </table>
              <div v-if="s.note" class="note" v-html="s.note"></div>
            </div>
          </template>

          <!-- 单段结构 -->
          <template v-else>
            <div v-if="config.headline" style="font-size:13px;margin-bottom:10px;" v-html="config.headline"></div>
            <div v-if="config.chips" style="margin-bottom:12px;">
              <span
                v-for="(c, i) in config.chips" :key="i"
                style="display:inline-block;border-radius:16px;padding:4px 14px;font-size:12px;margin:0 8px 8px 0;"
                :style="c[1] > 0
                  ? (config.chipTone === 'red' ? 'background:var(--danger-bg);color:var(--danger);' : 'background:var(--primary-bg);color:var(--primary);')
                  : 'background:var(--gray-bg);color:var(--gray);'"
              ><b>{{ c[0] }}</b> {{ c[1] }} 次</span>
            </div>
            <!-- 到访弹窗：报备记录显示开关 -->
            <div v-if="config.toggle && config.toggle.rows && config.toggle.rows.length" class="detail-toggle">
              <label class="tg">
                <input v-model="showExtra" type="checkbox">
                <span class="tg-track"><span class="tg-thumb"></span></span>
                <span class="tg-text">{{ config.toggle.label }}</span>
              </label>
            </div>
            <table v-if="rows.length">
              <thead><tr><th v-for="(h, i) in config.head" :key="i">{{ h }}</th></tr></thead>
              <tbody>
                <tr v-for="(r, i) in rows" :key="i">
                  <td v-for="(c, j) in r" :key="j" v-html="c"></td>
                </tr>
              </tbody>
            </table>
            <div v-if="config.note" class="note" v-html="config.note"></div>
          </template>
        </template>
      </div>
      <div class="modal-foot"><button class="btn btn-plain" @click="$emit('close')">关 闭</button></div>
    </div>

    <!-- 图片放大查看器：点击圆形小图弹出，点击任意处关闭 -->
    <div
      v-if="viewerList.length"
      style="position:fixed;inset:0;background:rgba(0,0,0,.88);z-index:250;display:flex;align-items:center;justify-content:center;gap:24px;cursor:zoom-out;"
      @click="viewerList = []"
    >
      <img
        v-for="(u, i) in viewerList"
        :key="i"
        :src="u"
        style="max-width:44vw;max-height:88vh;object-fit:contain;border-radius:8px;background:#fff;"
      >
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
  title: { type: String, default: '' },
  config: { type: Object, default: null },
  node: { type: Object, default: null }
})
defineEmits(['close'])

// 图片放大查看器：adapter 生成的 <img onclick> 调 window.faceViewer(人脸URL, 背景URL)
const viewerList = ref([])
function openViewer(faceUrl, bkgUrl) {
  viewerList.value = [faceUrl, bkgUrl].filter(Boolean)
}
onMounted(() => { window.faceViewer = openViewer })
onUnmounted(() => { delete window.faceViewer })

// 到访弹窗"显示报备记录"开关：每次切换弹窗内容时重置为关闭
const showExtra = ref(false)
watch(() => props.config, () => { showExtra.value = false })

// 到访节点弹窗：来访登记标识由当前节点数据驱动，与业主信息板块同源
const rows = computed(() => {
  const c = props.config
  if (!c) return []
  // 报备记录开关开启：到访记录 + 报备记录合并，按时间升序
  if (c.toggle && showExtra.value && c.toggle.rows && c.toggle.rows.length) {
    return [...(c.rows || []), ...c.toggle.rows]
      .slice()
      .sort((a, b) => String(a[0]).localeCompare(String(b[0])))
  }
  if (!c.dynamic) return c.rows || []
  const ids = (props.node && props.node.modalData && props.node.modalData.visitIds) || []
  const when = props.node ? props.node.date : '—'
  const base = [['到访登记', `首访 2026-${when} · 登记来访客户信息`, '置业顾问 张小销售', `2026-${when}`]]
  if (ids.length) {
    base.push(['来访登记标识', ids.map(v => `<b>${v}</b>`).join('、') + '（与「业主信息」板块同源）', '系统自动', `2026-${when}`])
  }
  return base
})
</script>
