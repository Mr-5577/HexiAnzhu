<template>
  <div class="card tx-list-card">
    <h3>交易列表
      <span class="sub">点击行穿透查看该笔交易的全周期与风险明细 →　共 {{ total }} 条</span>
    </h3>
    <div class="table-wrap">
      <table :style="{ minWidth: tableMinWidth + 'px' }">
        <thead>
          <tr>
            <th
              v-for="(c, i) in columns" :key="c.prop" :class="i < FIXED_LEFT ? 'fx-l' : ''"
              :style="(c.width ? 'width:' + c.width + 'px;' : '') + (i < FIXED_LEFT ? 'left:' + leftOffsets[i] + 'px;z-index:5;' : '') + (i === FIXED_LEFT - 1 ? 'box-shadow:1px 0 0 var(--border);' : '')"
            >{{ c.label }}<span v-if="c.tip" class="col-tip" :title="c.tip">ⓘ</span></th>
            <th class="fx-r" style="width:110px;right:0;z-index:5;box-shadow:-1px 0 0 var(--border);">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td :colspan="columns.length + 1" style="text-align:center;color:var(--gray);padding:24px 0;">加载中…</td>
          </tr>
          <tr v-else-if="!rows.length">
            <td :colspan="columns.length + 1" style="text-align:center;color:var(--gray);padding:24px 0;">
              {{ error ? '加载失败：' + error : '暂无数据' }}
            </td>
          </tr>
          <template v-else>
            <tr v-for="(row, i) in rows" :key="row.saleOrderId ?? i" class="clickable" @click="$emit('row', row)">
              <td
                v-for="(c, j) in columns" :key="j" v-html="cellText(row, c)"
                :class="j < FIXED_LEFT ? 'fx-l' + (j === FIXED_LEFT - 1 ? ' fx-l-last' : '') : ''"
                :style="j < FIXED_LEFT ? 'left:' + leftOffsets[j] + 'px;' : ''"
              ></td>
              <td class="fx-r"><button class="btn-link" @click.stop="$emit('row', row)">查看交易全周期</button></td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
    <!-- 分页 -->
    <div
      v-if="total > 0 && showPagination"
      style="display:flex;align-items:center;gap:12px;justify-content:flex-end;margin-top:12px;font-size:13px;color:var(--gray);flex-shrink:0;"
    >
      <span>共 {{ total }} 条</span>
      <select class="pager-size" :value="pageSize" @change="$emit('size-change', Number($event.target.value))">
        <option :value="10">10 条/页</option>
        <option :value="20">20 条/页</option>
        <option :value="50">50 条/页</option>
        <option :value="100">100 条/页</option>
      </select>
      <span>第 {{ page }} / {{ totalPages }} 页</span>
      <button class="btn btn-plain" style="padding:4px 12px;" :disabled="page <= 1" @click="$emit('page-change', page - 1)">上一页</button>
      <button class="btn btn-plain" style="padding:4px 12px;" :disabled="page >= totalPages" @click="$emit('page-change', page + 1)">下一页</button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { saleRiskListColumns } from '../report-columns'

const props = defineProps({
  rows: { type: Array, default: () => [] },
  columns: { type: Array, default: () => saleRiskListColumns },
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
  total: { type: Number, default: 0 },
  page: { type: Number, default: 1 },
  pageSize: { type: Number, default: 20 },
  showPagination: { type: Boolean, default: true }
})
defineEmits(['row', 'page-change', 'size-change'])

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))
// 表格最小宽度 = 各列宽度合计 + 操作列(110)
const tableMinWidth = computed(() =>
  props.columns.reduce((s, c) => s + (Number(c.width) || 120), 0) + 110
)

/** 左侧固定列数及各列的 left 偏移（按列宽累计，横向滚动时项目/房号/楼栋分期钉在左侧） */
const FIXED_LEFT = 3
const leftOffsets = computed(() => {
  const offs = []
  let acc = 0
  for (let i = 0; i < Math.min(FIXED_LEFT, props.columns.length); i++) {
    offs.push(acc)
    acc += Number(props.columns[i].width) || 120
  }
  return offs
})


/** 单元格渲染：优先 formatter，空值显示 — */
function cellText(row, c) {
  const v = c.formatter ? c.formatter(row) : row[c.prop]
  return (v === null || v === undefined || v === '') ? '—' : v
}
</script>
