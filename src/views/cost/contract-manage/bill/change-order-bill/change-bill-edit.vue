<!-- 编辑 变更指令 单据 -->
<template>
    <div class="change-bill-edit-page">
        <ChangeOrderForm mode="edit" :entry-type="'crossContract'" :changeId="changeId" />
    </div>
</template>
<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import ChangeOrderForm from "@/views/cost/contract-manage/contract-ledger/change-order/change-order-form.vue";

defineOptions({ name: "change-bill-edit" });

const route = useRoute();
const router = useRouter();

const changeId = Number(route.query.changeId); // 变更ID

</script>

<style scoped lang="scss">
.change-bill-edit-page {
    width: 100%;
    height: 100%; display: flex; flex-direction: column; min-height: 0;
    background-color: #fff;
}
</style>
