<!-- 工程核价 详情 -->
<template>
    <div class="engineering-price-bill-page">
        <EngineeringPriceForm mode="detail" :auditPriceId="auditPriceId" />
    </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import EngineeringPriceForm from "@/views/cost/contract-manage/contract-ledger/engineering-price/engineering-price-form.vue";

defineOptions({ name: "engineering-price-bill-detail" });

const route = useRoute();
const router = useRouter();

const auditPriceId = Number(route.query.auditPriceId); // 工程核价ID

</script>

<style scoped lang="scss">
.engineering-price-bill-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
