<!-- 新增 工程核价 -->
<template>
  <div class="engineering-price-add-page">
    <EngineeringPriceForm mode="add" :conId="conId" />
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import EngineeringPriceForm from "./engineering-price-form.vue";

defineOptions({ name: "engineering-price-add" });

const route = useRoute();
const router = useRouter();

const conId = Number(route.query.conId); // 合同ID

</script>

<style scoped lang="scss">
.engineering-price-add-page {
  width: 100%;
  height: 100%; display: flex; flex-direction: column; min-height: 0;
  background-color: #fff;
}
</style>
