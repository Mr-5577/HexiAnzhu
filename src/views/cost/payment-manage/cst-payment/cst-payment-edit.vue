<!-- 编辑 建安支付 -->
<template>
  <div class="cst-payment-edit-page">
    <CstPaymentForm mode="edit" :cstPaymentId="cstPaymentId" />
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import CstPaymentForm from "./cst-payment-form.vue";

const route = useRoute();
const router = useRouter();

defineOptions({ name: "cst-payment-edit" });

const parseId = (val) => {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  return !isNaN(num) ? num : null;
};

const cstPaymentId = parseId(route.query.cstPaymentId) ?? parseId(route.query.bizId) ?? 0; // 建安支付ID

</script>

<style scoped lang="scss">
.cst-payment-edit-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background-color: #fff;
}
</style>
