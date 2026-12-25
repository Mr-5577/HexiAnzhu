<!-- 编辑产值申报 -->
<template>
  <div class="output-declaration-edit-page">
    <OutputValueForm mode="edit" :con-id="conId" :prod-id="prodId" />
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import OutputValueForm from "./output-value-form.vue";

const route = useRoute();
const router = useRouter();

defineOptions({ name: "output-declaration-edit" });

const conId = Number(route.query.conId); // 合同ID
const prodId = Number(route.query.prodId); // 产值ID

</script>

<style scoped lang="scss">
.output-declaration-edit-page {
  width: 100%;
  height: 100%; display: flex; flex-direction: column; min-height: 0;
  background-color: #fff;
}
</style>
