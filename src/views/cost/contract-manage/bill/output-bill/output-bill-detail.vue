<!-- 产值单据 详情 -->
<template>
    <div class="output-bill-detail-page">
        <OutputValueForm mode="detail" :prod-id="prodId" />
    </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import OutputValueForm from "@/views/cost/contract-manage/contract-ledger/output-declaration/output-value-form.vue";

defineOptions({ name: "output-bill-detail" });

const route = useRoute();
const router = useRouter();

const prodId = Number(route.query.prodId); // 产值ID

</script>

<style scoped lang="scss">
.output-bill-detail-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
