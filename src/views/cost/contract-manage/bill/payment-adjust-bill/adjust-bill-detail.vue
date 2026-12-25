<!-- 款项调整 详情 -->
<template>
    <div class="payment-adjust-bill-page">
        <PaymentAdjustForm mode="detail" :dedId="dedId" />
    </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import PaymentAdjustForm from "@/views/cost/contract-manage/contract-ledger/payment-adjust/payment-adjust-form.vue";

defineOptions({ name: "payment-adjust-bill-detail" });

const route = useRoute();
const router = useRouter();

const dedId = Number(route.query.dedId); // 款项调整ID

</script>

<style scoped lang="scss">
.payment-adjust-bill-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
