<!-- 新增 费用报销-请款冲销 -->
<template>
  <div class="feepayment-offset-add-page">
    <FeePaymentOffsetForm mode="add" :conId="conId" />
  </div>
</template>

<script setup lang="ts">
import { useRoute } from "vue-router";
import FeePaymentOffsetForm from "./feepayment-offset-form.vue";

defineOptions({ name: "feepayment-offset-add" });

const route = useRoute();
const conId = Number(route.query.conId);
</script>

<style scoped lang="scss">
.feepayment-offset-add-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background-color: #fff;
}
</style>
