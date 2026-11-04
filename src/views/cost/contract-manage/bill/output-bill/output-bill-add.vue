<!-- 产值单据 新增 -->
<template>
    <div class="output-bill-add-page">
        <OutputValueForm mode="add" />
    </div>
</template>

<script setup lang="ts">
import OutputValueForm from "@/views/cost/contract-manage/contract-ledger/output-declaration/output-value-form.vue";

defineOptions({ name: "output-bill-add" });

</script>

<style scoped lang="scss">
.output-bill-add-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
