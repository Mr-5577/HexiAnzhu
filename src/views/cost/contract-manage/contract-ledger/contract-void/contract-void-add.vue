<!-- 新增 合同解除 -->
<template>
  <div class="contract-void-add-page">
    <ContractVoidForm mode="add" :conId="conId" />
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import ContractVoidForm from "./contract-void-form.vue";

defineOptions({ name: "contract-void-add" });

const route = useRoute();
const router = useRouter();

const conId = Number(route.query.conId); // 合同ID

</script>

<style scoped lang="scss">
.contract-void-add-page {
  width: 100%;
  height: 100%; display: flex; flex-direction: column; min-height: 0;
  background-color: #fff;
}
</style>
