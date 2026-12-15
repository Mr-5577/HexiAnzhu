<!-- ============ StampTaxCard 印花税信息卡片 ============ -->
<!--
  字段固定：印花税税目 / 印花税率 / 计税依据 / 印花税额 / 归属期间
  数据为列表（后端详情接口返回 stampList），每条对象含 stampSubName、stampSubRate、stampAmt、stampTax、stampPeriod

  用法：<StampTaxCard :data="stampList" v-model:collapsed="collapsedCards.stamptax" />
-->
<template>
  <FormCard :id="id" :icon="icon" :title="title" v-model:collapsed="collapsedInner">
    <vxe-editable-table class="stamp-tax-table" :modelValue="tableData" :columns="columns" rowKey="_rowKey" readonly
      :minHeight="120" :maxHeight="200" />
  </FormCard>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import FormCard from "@/components/base/base-form-card.vue";
import VxeEditableTable, { type EditableColumn } from "@/components/base/vxe-editable-table.vue";
import { formatThousandWithPlaces } from "@/utils/big-number";

defineOptions({ name: "stamp-tax-card" });

const props = withDefaults(
  defineProps<{
    /** 印花税列表数据 */
    data?: Record<string, any>[];
    /** 卡片锚点 id，配合悬浮定位栏使用 */
    id?: string;
    icon?: string;
    title?: string;
    /** 折叠状态，支持 v-model:collapsed */
    collapsed?: boolean;
  }>(),
  {
    data: () => [],
    id: "card-stamptax",
    icon: "🏷️",
    title: "印花税信息",
    collapsed: false,
  },
);

const emit = defineEmits<{ (e: "update:collapsed", val: boolean): void }>();

// 父组件绑定了折叠状态就跟随，未绑定则内部自持
const localCollapsed = ref(props.collapsed);
watch(
  () => props.collapsed,
  (val) => (localCollapsed.value = val),
);
const collapsedInner = computed({
  get: () => localCollapsed.value,
  set: (val: boolean) => {
    localCollapsed.value = val;
    emit("update:collapsed", val);
  },
});

// 格式化金额：空值显示 --
const formatAmount = (val: any) =>
  val === null || val === undefined || val === "" ? "--" : formatThousandWithPlaces(val);

// 格式化税率：空值显示 --
const formatRate = (val: any) =>
  val === null || val === undefined || val === "" ? "--" : `${val}%`;

// 纯展示列配置
const columns: EditableColumn[] = [
  { type: "index", label: "序号", width: 60 },
  { prop: "stampSubName", label: "印花税税目", minWidth: 140 },
  { prop: "stampSubRate", label: "印花税率", minWidth: 130, formatter: (val) => formatRate(val) },
  { prop: "stampAmt", label: "计税依据", minWidth: 130, formatter: (val) => formatAmount(val) },
  { prop: "stampTax", label: "印花税额", minWidth: 130, formatter: (val) => formatAmount(val) },
  { prop: "stampPeriod", label: "归属期间", minWidth: 140 },
];

// 补充行唯一键，避免后端行数据无 id 时 vxe 行 key 重复
const tableData = computed(() =>
  (Array.isArray(props.data) ? props.data : []).map((row, index) => ({
    ...row,
    _rowKey: index,
  })),
);
</script>

<style scoped lang="scss">
</style>
