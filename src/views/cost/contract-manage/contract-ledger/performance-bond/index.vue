<template>
  <div class="performance-bond-page">
    <BuildingPlaceholder v-if="true" />
    <template v-else>
      <!-- 顶部切换 -->
      <div class="tabs-header">
        <BaseSegmented v-model="activeTab" :options="tabOptions" />
      </div>
      <!-- 内容区 -->
      <div class="tab-body">
        <BondRecv v-show="activeTab === 'recv'" :con-id="props.conId" />
        <BondRefund v-show="activeTab === 'refund'" :con-id="props.conId" />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import BondRecv from "./bond-recv/index.vue";
import BondRefund from "./bond-refund/index.vue";
import BaseSegmented from "@/components/base/base-segmented.vue";

const props = defineProps<{
  conId: number | null;
}>();

defineOptions({ name: "performance-bond" });

const activeTab = ref<"recv" | "refund">("recv");

const tabOptions = [
  { label: "保证金缴纳", value: "recv" },
  { label: "保证金退还", value: "refund" },
];

onMounted(() => { });
</script>

<style lang="scss" scoped>
.performance-bond-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #fff;
  overflow: hidden;
  box-sizing: border-box;
  min-height: 0;
}

.tabs-header {
  padding: 10px 15px;
  background: #fff;
  border-radius: 8px 8px 0 0;
  flex-shrink: 0;
}

.tab-body {
  flex: 1;
  overflow: hidden;
  min-height: 0;
}
</style>