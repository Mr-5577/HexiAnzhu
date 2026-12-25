<!-- 新增 建安支付 -->
<template>
  <div class="cst-payment-add-page">
    <CstPaymentForm mode="add" />
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import CstPaymentForm from "./cst-payment-form.vue";

const route = useRoute();
const router = useRouter();

defineOptions({ name: "cst-payment-add" });

</script>

<style scoped lang="scss">
.cst-payment-add-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background-color: #fff;
}
</style>
