<!-- 非合同请款-请款冲销 详情 -->
<template>
  <div class="cstpayment-offset-detail-page">
    <CstPaymentOffsetForm mode="detail" :offsetId="offsetId" :conId="conId" />
  </div>
</template>

<script setup lang="ts">
import { useRoute } from "vue-router";
import CstPaymentOffsetForm from "./cstpayment-offset-form.vue";

defineOptions({ name: "cstpayment-offset-detail" });

const route = useRoute();
const offsetId = Number(route.query.offsetId);
const conId = Number(route.query.conId);
</script>

<style scoped lang="scss">
.cstpayment-offset-detail-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background-color: #fff;
}
</style>
