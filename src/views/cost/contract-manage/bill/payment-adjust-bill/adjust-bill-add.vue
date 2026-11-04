<!-- 款项调整 新增 -->
<template>
    <div class="payment-adjust-bill-page">
        <PaymentAdjustForm mode="add" />
    </div>
</template>

<script setup lang="ts">
import PaymentAdjustForm from "@/views/cost/contract-manage/contract-ledger/payment-adjust/payment-adjust-form.vue";

defineOptions({ name: "payment-adjust-bill-add" });

</script>

<style scoped lang="scss">
.payment-adjust-bill-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
