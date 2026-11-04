<!-- 新增 费用支付 -->
<template>
  <div class="fee-payment-add-page">
    <FeePaymentForm mode="add" />
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import FeePaymentForm from "./fee-payment-form.vue";

const route = useRoute();
const router = useRouter();

defineOptions({ name: "fee-payment-add" });

</script>

<style scoped lang="scss">
.fee-payment-add-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background-color: #fff;
}
</style>
