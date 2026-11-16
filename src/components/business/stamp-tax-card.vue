<!-- ============ StampTaxCard 印花税信息卡片 ============ -->
<!--
  字段固定：印花税税目 / 印花税率 / 计税依据 / 印花税额 / 归属期间

  用法：<StampTaxCard :data="formData" v-model:collapsed="collapsedCards.stamptax" />
-->
<template>
  <FormCard :id="id" :icon="icon" :title="title" v-model:collapsed="collapsedInner">
    <div class="stamp-tax-grid">
      <div v-for="item in items" :key="item.label" class="stamp-tax-item">
        <span class="label">{{ item.label }}</span>
        <span class="value" :class="{ 'is-empty': item.value === '--', 'is-emphasis': item.emphasis }"
          :title="item.value">
          {{ item.value }}
        </span>
      </div>
    </div>
  </FormCard>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import FormCard from "@/components/base/base-form-card.vue";
import { formatPercent, formatThousandWithPlaces } from "@/utils/big-number";
import { useDict } from "@/composables/use-dict";
import { dictMapping } from "@/utils/dict-mapping";

defineOptions({ name: "stamp-tax-card" });

const props = withDefaults(
  defineProps<{
    /** 数据源（字段见文件头注释） */
    data?: Record<string, any>;
    /** 卡片锚点 id，配合悬浮定位栏使用 */
    id?: string;
    icon?: string;
    title?: string;
    /** 折叠状态，支持 v-model:collapsed */
    collapsed?: boolean;
  }>(),
  {
    data: () => ({}),
    id: "card-stamptax",
    icon: "🏷️",
    title: "印花税信息",
    collapsed: false,
  },
);

const emit = defineEmits<{ (e: "update:collapsed", val: boolean): void }>();

// 印花税税目
const stampDutyOption = computed(() => getDictList(dictMapping.stampDuty))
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

// ---- 数据字典 ----
const { getDictList, loadDicts } = useDict(
  [dictMapping.stampDuty],
);

const items = computed(() => {
  const d = props.data;
  return [
    { label: "印花税税目", value: d.stampSubName || d.stampSubId || "--" },
    { label: "印花税率", value: formatPercent(d.stampSubRate, false) },
    { label: "计税依据", value: d.stampAmt || '--' },
    { label: "印花税额", value: formatThousandWithPlaces(d.stampTax), emphasis: true },
    { label: "归属期间", value: d.stampPeriod || "--" },
  ];
});

onMounted(() => {
  loadDicts(); // 加载字典
})
</script>

<style scoped lang="scss">
.stamp-tax-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px 16px;
  padding-bottom: 12px;
}

.stamp-tax-item {
  display: flex;
  align-items: center;
  min-width: 0;

  .label {
    flex-shrink: 0;
    width: 74px;
    padding-right: 12px;
    font-size: 13px;
    color: #4e5969;
    white-space: nowrap;
  }

  .value {
    flex: 1;
    min-width: 0;
    height: 32px;
    line-height: 30px;
    padding: 0 10px;
    border: 1px solid #ebeef5;
    border-radius: 4px;
    background: #f7f8fa;
    color: #1d2129;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;

    &.is-empty {
      color: #c9cdd4;
    }

    &.is-emphasis {
      color: #e6a23c;
      font-weight: 600;
    }
  }
}
</style>
