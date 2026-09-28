<!-- 特殊事项 列表 -->
<template>
  <div class="special-matter-wrapper">
    <div class="table-header">
      <el-form :model="queryParams" ref="queryRef" :inline="true">
        <el-form-item label="争议内容" prop="addName">
          <el-input v-model="queryParams.addName" placeholder="请输入" clearable style="width: 300px" />
        </el-form-item>
        <el-form-item label="审批状态" prop="status">
          <el-select v-model="queryParams.conStatus" placeholder="请选择审批状态" style="width: 150px" clearable>
            <el-option v-for="item in approvalStatusEnum" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" class="refresh-btn" :class="{ 'is-refreshing': refreshing }" :disabled="refreshing"
            @click="handleRefresh">
            <el-icon class="refresh-icon">
              <Refresh />
            </el-icon>
            <span>{{ refreshing ? "搜索中" : "搜索" }}</span>
          </el-button>
          <el-button @click="handleReset">重置</el-button>
          <el-button type="primary" class="add-btn" @click="handleAdd">
            <el-icon>
              <Plus />
            </el-icon>
            <span>新增</span>
          </el-button>
        </el-form-item>
      </el-form>
    </div>
    <div class="table-wrapper">
      <vxe-editable-table ref="vxeTableRef" v-model="paginatedData" :columns="tableColumns" :rowKey="'id'"
        :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
        :current-page="currentPage" @pagination-change="handlePaginationChange">
        <template #status="{ row }">
          <el-tag size="small" :type="getEnumType(approvalStatusEnum, row?.status || 0)">
            {{ getEnumLabel(approvalStatusEnum, row?.status || 0) }}
          </el-tag>
        </template>

        <template #action="{ row }">
          <el-button type="primary" link class="row-link" @click="handleEdit(row)"
            :disabled="row.status !== 0 || row.createId !== userStore.userInfo.mdUserId">
            编辑
          </el-button>
          <el-button type="primary" link class="row-link" @click="handleDetail(row)">
            详情
          </el-button>
          <el-button type="danger" link class="row-link" @click="handleDelete(row)"
            :disabled="row.status !== 0 || row.createId !== userStore.userInfo.mdUserId">
            删除
          </el-button>
        </template>
      </vxe-editable-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { ContractSpecial } from "@/types/cost/contract-manage/special-matter-type.ts";
import { specialMatterApi } from "@/api/cost/contract-manage/special-matter-api.ts";
import { approvalStatusEnum } from "@/constants/bidding/enums";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { useUserStore } from "@/stores/user-store";

defineOptions({ name: "special-matter" });

const props = defineProps<{
  conId: number | null;
}>();

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const queryParams = ref({
  conId: props.conId,
  addName: "",
  conStatus: null,
});
const tableLoading = ref(false);
const tableData = ref([]);
const currentPage = ref(1);
const pageSize = ref(20);
const total = ref(0);
const refreshing = ref(false); // 驱动刷新按钮旋转动画

const tableColumns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60 },
  { prop: "specialDesc", label: "争议内容", minWidth: 200 },
  { slots: { default: "status" }, label: "审批状态", width: 100 },
  { prop: "createName", label: "创建人", width: 90 },
  { prop: "createDate", label: "创建日期", width: 150 },
  { label: "操作", width: 200, slots: { default: "action" }, fixed: "right", },
];

const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return tableData.value.slice(start, end);
});

// 获取列表数据
const getDataList = async () => {
  if (!props.conId) {
    return;
  }
  try {
    tableLoading.value = true;
    tableData.value = [];
    const res = await specialMatterApi.getSpecialList({
      conId: props.conId,
    });
    if (res.code === 200) {
      tableData.value = res.data;
    }
  } catch (error) {
    console.error("获取工程核价列表失败:", error);
  } finally {
    tableLoading.value = false;
  }
};
const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
};
const handleDelete = (row) => {
  ElMessageBox.confirm("确定删除该数据吗？", "提示", { type: "warning" })
    .then(async () => {
      try {
        const res = await specialMatterApi.delSpecial(row.id);
        if (res.code === 200) {
          ElMessage.success("删除成功");
          getDataList();
        }
      } catch (error) {
        console.error("删除失败:", error);
      }
    })
    .catch(() => { });
};
const resetPagination = () => {
  currentPage.value = 1;
  pageSize.value = 20;
}
// 刷新按钮
const handleRefresh = () => {
  getDataList();
};
const handleReset = () => {
  queryParams.value.addName = "";
  queryParams.value.conStatus = null;
  resetPagination();
  getDataList();
};

// 新增
const handleAdd = () => {
  router.push({
    path: "/con/special-matter/add",
    query: {
      conId: props.conId, // 合同ID
      t: Date.now(),
    },
  });
};
// 编辑
const handleEdit = ({ id }) => {
  router.push({
    path: "/con/special-matter/edit",
    query: {
      specialId: id, // 特殊事项ID
      conId: props.conId, // 合同ID
    },
  });
};
// 详情
const handleDetail = ({ id }) => {
  router.push({
    path: "/con/special-matter/detail",
    query: {
      specialId: id, // 特殊事项ID
      conId: props.conId, // 合同ID
    },
  });
};

// 监听合同ID变化，自动刷新列表
// watch(
//   () => props.conId,
//   async (val) => {
//     if (val) {
//       getDataList();
//     } else {
//       tableData.value = [];
//     }
//   },
//   { immediate: true },
// );
onMounted(() => {
  getDataList();
});
</script>

<style lang="scss" scoped>
.special-matter-wrapper {
  width: 100%;
  height: 100%;
  background-color: #fff;
  display: flex;
  flex: 1;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  min-height: 0;
  border-radius: 8px;
  padding: 15px 15px;
  box-sizing: border-box;

  .table-header {}

  .table-wrapper {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
}
</style>
