<!-- 编辑 签证 -->
<template>
  <div class="visa-manage-edit-page">
    <VisaManageForm mode="edit" :conId="conId" :visaId="visaId" :projId="projId" />
  </div>
</template>
<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import VisaManageForm from "./visa-manage-form.vue";

defineOptions({ name: "visa-manage-edit" });

const route = useRoute();
const router = useRouter();

const conId = Number(route.query.conId); // 合同ID
const visaId = Number(route.query.visaId); // 签证ID
const projId = Number(route.query.projId); // 项目ID

</script>

<style scoped lang="scss">
.visa-manage-edit-page {
  width: 100%;
  height: 100%; display: flex; flex-direction: column; min-height: 0;
  background-color: #fff;
}
</style>
