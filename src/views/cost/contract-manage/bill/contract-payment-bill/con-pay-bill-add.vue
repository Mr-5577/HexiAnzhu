<!-- 新增 合同付款 单据 -->
<template>
    <div class="con-pay-bill-add-page">
        <PaymentApplicationForm mode="add" />
    </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import PaymentApplicationForm from "@/views/cost/contract-manage/contract-ledger/payment-application/payment-application-form.vue";

defineOptions({ name: "con-pay-bill-add" });

const route = useRoute();
const router = useRouter();

</script>

<style scoped lang="scss">
.con-pay-bill-add-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
