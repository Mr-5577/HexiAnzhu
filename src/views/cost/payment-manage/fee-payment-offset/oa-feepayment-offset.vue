<!-- OA 费用报销-请款冲销 -->
<template>
  <div class="oa-open-page">
    <div v-if="loading" class="page-loading">
      <el-icon class="is-loading">
        <Loading />
      </el-icon>
      <span>数据加载中...</span>
    </div>

    <FeePaymentOffsetForm v-if="!loading && businessId" mode="edit" :conId="bizId" :offsetId="businessId" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useRoute } from "vue-router";
import { Loading } from "@element-plus/icons-vue";
import { ElMessage } from "element-plus";
import FeePaymentOffsetForm from "./feepayment-offset-form.vue";
import { contractLedgerApi } from "@/api/cost/contract-manage/contract-ledger-api.ts";

defineOptions({ name: "oa-payment-offset-page" });

const route = useRoute();
const loading = ref(true);

const billId = route.query?.billId ? Number(route.query.billId) : undefined;
const bizId = route.query?.bizId ? Number(route.query.bizId) : undefined;
const businessId = ref<number | undefined>(undefined);

const getSubId = async () => {
  if (!billId) {
    loading.value = false;
    return;
  }
  try {
    loading.value = true;
    // 合同单据轻量详情：返回业务单据ID
    const res = await contractLedgerApi.getSubConLiteInfo({ billId });
    if (res.code === 200 && res.data) {
      businessId.value = res.data;
    }
  } catch {
    ElMessage.error("加载数据失败，请稍后重试");
  } finally {
    loading.value = false;
  }
};

onMounted(getSubId);
</script>

<style scoped lang="scss">
.oa-open-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background-color: #fff;
  overflow: hidden;
}

.page-loading {
  margin-top: 100px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 16px;
  color: #909399;

  .is-loading {
    color: #409eff;
    font-size: 40px;
  }

  span {
    font-size: 16px;
    color: #606266;
  }
}
</style>
