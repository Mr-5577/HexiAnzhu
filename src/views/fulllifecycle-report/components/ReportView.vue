<template>
  <div id="reportView" :class="{ show: visible }">
    <div class="rp-toolbar">
      <div class="rp-tb-l">📄 交易全周期分析报告</div>
      <div class="rp-tb-hint">报告数据与「交易详情」页面完全一致（同源生成，无人工调整）</div>
      <button class="btn btn-plain" @click="$emit('print')">🖨 打印 / 另存为 PDF</button>
      <button class="btn btn-primary" @click="$emit('download')">⬇ 下载 HTML 报告</button>
      <button class="btn btn-plain" @click="$emit('close')">关 闭</button>
    </div>
    <iframe id="rpFrame" ref="frame" title="交易全周期分析报告预览"></iframe>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
  doc: { type: String, default: '' },
  txNo: { type: String, default: '' }
})
defineEmits(['close', 'print', 'download'])
const frame = ref(null)

watch(() => props.visible, async v => {
  if (v) {
    document.body.style.overflow = 'hidden'
    await nextTick()
    if (frame.value) frame.value.srcdoc = props.doc
  } else {
    document.body.style.overflow = ''
  }
})
</script>
