<!-- 工程核价 新增 -->
<template>
    <div class="engineering-price-bill-page">
        <EngineeringPriceForm mode="add" />
    </div>
</template>

<script setup lang="ts">
import EngineeringPriceForm from "@/views/cost/contract-manage/contract-ledger/engineering-price/engineering-price-form.vue";

defineOptions({ name: "engineering-price-bill-add" });

</script>

<style scoped lang="scss">
.engineering-price-bill-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
