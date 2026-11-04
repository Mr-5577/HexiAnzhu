<!-- 编辑 合同结算 -->
<template>
  <div class="contract-settle-edit-page">
    <ContractSettleForm mode="edit" :con-id="conId" :settle-id="settleId" />
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import ContractSettleForm from "./contract-settle-form.vue";

const route = useRoute();
const router = useRouter();

defineOptions({ name: "contract-settle-edit" });

const conId = Number(route.query.conId); // 合同id
const settleId = Number(route.query.settleId); // 结算id

</script>

<style scoped lang="scss">
.contract-settle-edit-page {
  width: 100%;
  height: 100%; display: flex; flex-direction: column; min-height: 0;
  background-color: #fff;
}
</style>
