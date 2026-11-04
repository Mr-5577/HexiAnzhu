<!-- 合同付款 单据 详情 -->
<template>
    <div class="con-pay-bill-detail-page">
        <PaymentApplicationForm mode="detail" :paymentId="paymentId" />
    </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import PaymentApplicationForm from "@/views/cost/contract-manage/contract-ledger/payment-application/payment-application-form.vue";

defineOptions({ name: "con-pay-bill-detail" });

const route = useRoute();
const router = useRouter();

const paymentId = Number(route.query.paymentId); // 付款申请ID

</script>

<style scoped lang="scss">
.con-pay-bill-detail-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
