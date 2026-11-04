<!-- 新增 签证单 -->
<template>
    <div class="visa-manage-bill-add-page">
        <VisaManageForm mode="add" :entry-type="'crossContract'" />
    </div>
</template>
<script setup lang="ts">
import VisaManageForm from "@/views/cost/contract-manage/contract-ledger/visa-manage/visa-manage-form.vue";

defineOptions({ name: "visa-manage-bill-add" });

</script>

<style scoped lang="scss">
.visa-manage-bill-add-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
