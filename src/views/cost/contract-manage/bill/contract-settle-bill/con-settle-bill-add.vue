<!-- 新增 合同结算 单据 -->
<template>
    <div class="con-settle-bill-add-page">
        <ContractSettleForm mode="add" />
    </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import ContractSettleForm from "@/views/cost/contract-manage/contract-ledger/contract-settle/contract-settle-form.vue";

defineOptions({ name: "con-settle-bill-add" });

const route = useRoute();
const router = useRouter();

</script>

<style scoped lang="scss">
.con-settle-bill-add-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
