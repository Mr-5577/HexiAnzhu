<!-- 编辑 费用报销-请款冲销 -->
<template>
  <div class="feepayment-offset-edit-page">
    <FeePaymentOffsetForm mode="edit" :offsetId="offsetId" :conId="conId" />
  </div>
</template>

<script setup lang="ts">
import { useRoute } from "vue-router";
import FeePaymentOffsetForm from "./feepayment-offset-form.vue";

defineOptions({ name: "feepayment-offset-edit" });

const route = useRoute();
const offsetId = Number(route.query.offsetId);
const conId = Number(route.query.conId);
</script>

<style scoped lang="scss">
.feepayment-offset-edit-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background-color: #fff;
}
</style>
