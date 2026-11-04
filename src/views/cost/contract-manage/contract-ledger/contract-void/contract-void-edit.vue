<!-- 编辑 合同解除 -->
<template>
  <div class="contract-void-edit-page">
    <ContractVoidForm mode="edit" :conId="conId" :voidId="voidId" />
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import ContractVoidForm from "./contract-void-form.vue";

defineOptions({ name: "contract-void-edit" });

const route = useRoute();
const router = useRouter();

const conId = Number(route.query.conId); // 合同ID
const voidId = Number(route.query.voidId); // 合同解除ID

</script>

<style scoped lang="scss">
.contract-void-edit-page {
  width: 100%;
  height: 100%; display: flex; flex-direction: column; min-height: 0;
  background-color: #fff;
}
</style>
