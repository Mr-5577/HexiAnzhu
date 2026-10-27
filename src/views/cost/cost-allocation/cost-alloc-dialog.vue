<template>
  <base-modal v-model="dialogVisible" title="成本分摊" width="1500px" :top="'8vh'" :confirm-loading="confirmLoading"
    :confirm-text="'确定'" :showConfirmButton="props.dialogMode != 'view'" :showCancelButton="props.dialogMode != 'view'"
    @confirm="handleConfirm" @close="handleClose">
    <!-- 合同类 -->
    <ConCostAlloc v-if="isContractBiz" ref="costAllocationRef" :bizType="props.bizType" :isDialogMode="true"
      :dialogMode="props.dialogMode" :bizBillId="props.bizBillId" :bizKeyId="props.bizKeyId" />
    <!-- 非合同类 -->
    <NconCostAlloc v-else-if="isNconBiz" ref="costAllocationRef" :bizType="props.bizType" :isDialogMode="true"
      :dialogMode="props.dialogMode" :bizBillId="props.bizBillId" />
    <!-- 未知 bizType -->
    <el-empty v-else description="暂不支持该业务类型的成本分摊" />
  </base-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import ConCostAlloc from "./con-cost-alloc/index.vue";
import NconCostAlloc from "./ncon-cost-alloc/index.vue";
import { CON_BIZ_TYPES, NCON_BIZ_TYPES } from "@/constants/contract-manage/enums.ts";

/** 两个组件共同暴露的方法（约定） */
interface CostAllocExpose {
  getData: () => any[];
  getPageParams: () => any;
  getleafSubjects: () => any[];
  getSubmitData: () => Promise<any>;
  handleConfirm: () => Promise<void>;
  validateTable: () => boolean;
}

interface Props {
  modelValue: boolean;
  bizType?: string;
  bizBillId?: number;
  dialogMode?: string;
  bizKeyId?: number;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  bizType: undefined,
  bizBillId: undefined,
  dialogMode: "edit", // 弹窗模式，view  edit
  bizKeyId: 0,
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  select: [data: any[]];
}>();

/** 合同类成本分摊业务类型 */
// const CON_BIZ_TYPES = ["CON_MAIN", "CON_ADD", "CON_BG", "CON_QZ", "CON_PROD", "CON_SETTLE"];
/** 非合同成本分摊类业务类型 */
// const NCON_BIZ_TYPES = ["NCON_PROC", "NCON_CST"];

const isContractBiz = computed(() => CON_BIZ_TYPES.includes(props.bizType ?? ""));
const isNconBiz = computed(() => NCON_BIZ_TYPES.includes(props.bizType ?? ""));

const costAllocationRef = ref<CostAllocExpose | null>(null);
const dialogVisible = ref(props.modelValue);
const confirmLoading = ref(false);

const handleConfirm = async () => {
  if (!costAllocationRef.value) return;
  // 提交保存
  costAllocationRef.value.handleConfirm();
  // 校验列表数据
  const result = costAllocationRef.value.validateTable();
  if (!result) return;
  // 获取列转行数据
  const submitData = await costAllocationRef.value.getSubmitData();
  // 拿到数据抛给父组件进行成本数据保存
  emit("select", submitData);
  handleClose();
};

const handleClose = () => {
  dialogVisible.value = false;
};

watch(() => props.modelValue, (val) => { dialogVisible.value = val; });
watch(dialogVisible, (val) => { emit("update:modelValue", val); });

defineExpose({
  open: () => { dialogVisible.value = true; },
  close: () => { handleClose(); },
});
</script>