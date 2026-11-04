<!-- 新增合同台账 -->
<template>
  <div class="contract-ledger-add-page">
    <ContractLedgerForm mode="add" :projId="projId" />
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import ContractLedgerForm from "./components/contract-ledger-form.vue";

defineOptions({ name: "contract-ledger-add" });

const router = useRouter();
const route = useRoute();

const projId = Number(route.query.projId);

</script>

<style scoped lang="scss">
.contract-ledger-add-page {
  width: 100%;
  height: 100%; display: flex; flex-direction: column; min-height: 0;
  background-color: #fff;
}
</style>
