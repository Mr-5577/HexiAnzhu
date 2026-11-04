<!-- 变更单据 新增 -->
<template>
    <div class="change-bill-add-page">
        <ChangeOrderForm mode="add" :entry-type="'crossContract'" />
    </div>
</template>

<script setup lang="ts">
import ChangeOrderForm from "@/views/cost/contract-manage/contract-ledger/change-order/change-order-form.vue";

defineOptions({ name: "change-bill-add" });

</script>

<style scoped lang="scss">
.change-bill-add-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
