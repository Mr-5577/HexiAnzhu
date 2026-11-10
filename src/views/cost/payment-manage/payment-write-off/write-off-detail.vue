<!-- 请款冲销 详情 -->
<template>
    <div class="write-off-detail-page">
        <WriteOffForm mode="detail" :writeOffId="writeOffId" />
    </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import WriteOffForm from "./write-off-form.vue";

const route = useRoute();
const router = useRouter();

defineOptions({ name: "write-off-detail" });

const writeOffId = Number(route.query.writeOffId); // 请款冲销ID

</script>

<style scoped lang="scss">
.write-off-detail-page {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    min-height: 0;
    background-color: #fff;
}
</style>
