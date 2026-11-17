<!-- 新增 请款冲销 -->
<template>
  <div class="payment-offset-add-page">
    <PaymentOffsetForm mode="add" :conId="conId" />
  </div>
</template>

<script setup lang="ts">
import { useRoute } from "vue-router";
import PaymentOffsetForm from "./payment-offset-form.vue";

defineOptions({ name: "payment-offset-add" });

const route = useRoute();
const conId = Number(route.query.conId);
</script>

<style scoped lang="scss">
.payment-offset-add-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background-color: #fff;
}
</style>
