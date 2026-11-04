<!-- 特殊事项 新增 -->
<template>
    <div class="special-matter-bill-page">
        <SpecialMatterForm mode="add" />
    </div>
</template>

<script setup lang="ts">
import SpecialMatterForm from "@/views/cost/contract-manage/contract-ledger/special-matter/special-matter-form.vue";

defineOptions({ name: "special-matter-bill-add" });

</script>

<style scoped lang="scss">
.special-matter-bill-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
