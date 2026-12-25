<!-- 合同结算 单据 详情 -->
<template>
    <div class="con-settle-bill-detail-page">
        <ContractSettleForm mode="detail" :settleId="settleId" />
    </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import ContractSettleForm from "@/views/cost/contract-manage/contract-ledger/contract-settle/contract-settle-form.vue";

defineOptions({ name: "con-settle-bill-detail" });

const route = useRoute();
const router = useRouter();

const settleId = Number(route.query.settleId); // 合同结算ID

</script>

<style scoped lang="scss">
.con-settle-bill-detail-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
