<!-- OA 请款冲销 -->
<template>
  <div class="oa-open-page">
    <div v-if="loading" class="page-loading">
      <el-icon class="is-loading">
        <Loading />
      </el-icon>
      <span>数据加载中...</span>
    </div>

    <PaymentOffsetForm v-if="!loading && bizId" mode="edit" :offsetId="bizId" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useRoute } from "vue-router";
import { Loading } from "@element-plus/icons-vue";
import PaymentOffsetForm from "./payment-offset-form.vue";

defineOptions({ name: "oa-payment-offset-page" });

const route = useRoute();
const loading = ref(true);

// 单据ID
const billId = route.query?.billId ? Number(route.query.billId) : undefined;
// 业务ID
const bizId = route.query?.bizId ? Number(route.query.bizId) : undefined;

onMounted(() => {
  console.log("route.query", route.query);
});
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
