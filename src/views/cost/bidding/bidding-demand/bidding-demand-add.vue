<!-- 新增 招标需求 -->
<template>
  <div class="bidding-demand-add-page">
    <BiddingDemandForm mode="add" :projId="projId" />
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import BiddingDemandForm from "./bidding-demand-form.vue";

defineOptions({ name: "bidding-demand-add" });

const route = useRoute();
const router = useRouter();

const projId = Number(route.query.projId); // 项目ID

</script>

<style scoped lang="scss">
.bidding-demand-add-page {
  width: 100%;
  height: 100%;
  background-color: #fff;
}
</style>
