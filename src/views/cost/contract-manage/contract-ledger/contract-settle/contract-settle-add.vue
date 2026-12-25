<!-- 新增合同结算 -->
<template>
  <div class="contract-settle-add-page">
    <ContractSettleForm mode="add" :con-id="conId" />
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import ContractSettleForm from "./contract-settle-form.vue";

const route = useRoute();
const router = useRouter();

defineOptions({ name: "contract-settle-add" });

// 从路由参数获取合同ID conId
const conId = Number(route.query.conId);

</script>

<style scoped lang="scss">
.contract-settle-add-page {
  width: 100%;
  height: 100%; display: flex; flex-direction: column; min-height: 0;
  background-color: #fff;
}
</style>
