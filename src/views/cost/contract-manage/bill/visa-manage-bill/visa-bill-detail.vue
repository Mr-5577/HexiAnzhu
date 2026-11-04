<!-- 签证单 详情 -->
<template>
    <div class="visa-manage-bill-detail-page">
        <VisaManageForm mode="detail" :visaId="visaId" :entry-type="'crossContract'" />
    </div>
</template>
<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import VisaManageForm from "@/views/cost/contract-manage/contract-ledger/visa-manage/visa-manage-form.vue";

defineOptions({ name: "visa-manage-bill-detail" });

const route = useRoute();
const router = useRouter();

const visaId = Number(route.query.visaId); // 签证ID

</script>

<style scoped lang="scss">
.visa-manage-bill-detail-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
