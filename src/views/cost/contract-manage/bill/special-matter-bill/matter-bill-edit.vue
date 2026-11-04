<!-- 特殊事项 编辑 -->
<template>
    <div class="special-matter-bill-page">
        <SpecialMatterForm mode="edit" :specialId="specialId" />
    </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import SpecialMatterForm from "@/views/cost/contract-manage/contract-ledger/special-matter/special-matter-form.vue";

defineOptions({ name: "special-matter-bill-edit" });

const route = useRoute();
const router = useRouter();

const specialId = Number(route.query.specialId); // 特殊事项ID

</script>

<style scoped lang="scss">
.special-matter-bill-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
