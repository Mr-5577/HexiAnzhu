<!-- 新增 请款冲销 -->
<template>
    <div class="write-off-add-page">
        <WriteOffForm mode="add" />
    </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import WriteOffForm from "./write-off-form.vue";

const route = useRoute();
const router = useRouter();

defineOptions({ name: "write-off-add" });

</script>

<style scoped lang="scss">
.write-off-add-page {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    min-height: 0;
    background-color: #fff;
}
</style>
