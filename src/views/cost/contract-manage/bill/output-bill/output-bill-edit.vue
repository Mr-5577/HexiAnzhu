<!-- 产值单据 编辑 -->
<template>
    <div class="output-bill-edit-page">
        <OutputValueForm mode="edit" :prod-id="prodId" />
    </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import OutputValueForm from "@/views/cost/contract-manage/contract-ledger/output-declaration/output-value-form.vue";

defineOptions({ name: "output-bill-edit" });

const route = useRoute();
const router = useRouter();

const prodId = Number(route.query.prodId); // 产值ID

</script>

<style scoped lang="scss">
.output-bill-edit-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
