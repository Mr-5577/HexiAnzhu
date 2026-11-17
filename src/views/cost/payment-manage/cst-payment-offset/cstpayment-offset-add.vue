<!-- 新增 非合同请款-请款冲销 -->
<template>
  <div class="cstpayment-offset-add-page">
    <CstPaymentOffsetForm mode="add" :conId="conId" />
  </div>
</template>

<script setup lang="ts">
import { useRoute } from "vue-router";
import CstPaymentOffsetForm from "./cstpayment-offset-form.vue";

defineOptions({ name: "cstpayment-offset-add" });

const route = useRoute();
const conId = Number(route.query.conId);
</script>

<style scoped lang="scss">
.cstpayment-offset-add-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background-color: #fff;
}
</style>
