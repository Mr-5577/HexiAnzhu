<!-- 合同附件 列表 -->
<template>
  <div class="attachment-table-wrapper">
    <div class="pa-card">
      <div class="pa-toolbar">
        <div class="pa-toolbar__title">
          <span class="pa-toolbar__name">合同附件</span>
          <el-tag size="small" type="info" effect="plain" round>
            {{ tableData.length }} 个
          </el-tag>
        </div>
        <BaseSearchCard>
          <template #form>
            <el-form :model="queryParams" ref="queryRef" :inline="true">
              <el-form-item label="合同类型" prop="linkConType">
                <BaseEnumSelect v-model="queryParams.linkConType" :options="AnnexConTypeEnum" clearable
                  placeholder="请选择合同类型" :width="'220px'" />
              </el-form-item>
              <el-form-item label="关联合同编号" prop="linkConNo">
                <BaseInput v-model="queryParams.linkConNo" placeholder="请输入关联合同编号" width="220px" />
              </el-form-item>
              <el-form-item label="附件类型" prop="annexType">
                <BaseEnumSelect v-model="queryParams.annexType" :options="AnnexTypeEnum" clearable placeholder="请选择附件类型"
                  :width="'220px'" />
              </el-form-item>
              <el-form-item label="附件名称" prop="annexName">
                <BaseInput v-model="queryParams.annexName" placeholder="请输入附件名称" width="220px" />
              </el-form-item>
            </el-form>
          </template>
          <template #actions>
            <el-button type="primary" class="refresh-btn" :class="{ 'is-refreshing': refreshing }"
              :disabled="refreshing" @click="handleRefresh">
              <el-icon class="refresh-icon">
                <Refresh />
              </el-icon>
              <span>{{ refreshing ? "搜索中" : "搜索" }}</span>
            </el-button>
            <el-button @click="handleReset">重置</el-button>
            <el-button type="primary" class="add-btn" @click="handleUpload"
              :disabled="!menuStore.hasExactPermission(PERMISSIONS.CONT_ANNEX_UPLOAD)">
              <el-icon>
                <Upload />
              </el-icon>
              <span>上传附件</span>
            </el-button>
          </template>
        </BaseSearchCard>
      </div>
      <vxe-editable-table ref="vxeTableRef" v-model="paginatedData" :columns="tableColumns" :rowKey="'id'"
        :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
        :current-page="currentPage" @pagination-change="handlePaginationChange">
        <template #linkConType="{ row }">
          <span>{{ getEnumLabel(AnnexConTypeEnum, row?.linkConType) }}</span>
        </template>
        <template #annexType="{ row }">
          <span>{{ getEnumLabel(AnnexTypeEnum, row?.annexType) }}</span>
        </template>
        <template #annexSrc="{ row }">
          <span>{{ getEnumLabel(FileSourceEnum, row?.annexSrc) }}</span>
        </template>

        <template #actions="{ row }">
          <el-button type="primary" link class="row-link" @click="handleView(row)">
            查看
          </el-button>
          <el-button type="primary" link class="row-link" :loading="downloadingId === row.id"
            :disabled="!!downloadingId" @click="handleDownload(row)">
            下载
          </el-button>
          <!-- 只能删除附件来源为 手工上传的附件 -->
          <el-button type="danger" link class="row-link"
            :disabled="!menuStore.hasExactPermission(PERMISSIONS.CONT_ANNEX_DELETE) || row.annexSrc !== 1"
            @click="handleDelete(row)">
            删除
          </el-button>
        </template>
      </vxe-editable-table>
    </div>

    <!-- 上传附件弹窗 -->
    <add-attachment-dialog v-model="dialogVisible" :conId="props.conId" :annexTypeOptions="annexTypeOptions"
      @success="handleRefresh" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { confirmAction } from "@/utils/confirm-action";
import { Message, Refresh, Upload } from "@element-plus/icons-vue";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { attachmentApi } from "@/api/cost/contract-manage/attachment-api.ts";
import { ContractAnnex } from "@/types/cost/contract-manage/attachment-type.ts";
import AddAttachmentDialog from "./add-attachment-dialog.vue";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import BaseInput from "@/components/base/base-input.vue";
import { useDict } from "@/composables/use-dict";
import { dictMapping } from "@/utils/dict-mapping";
import { getEnumLabel } from "@/utils/enum";
import { FileSourceEnum, AnnexTypeEnum, AnnexConTypeEnum } from "@/constants/contract-manage/enums.ts";
import { ElMessage } from "element-plus";
import { commonApi } from "@/api/cost/common-api.ts";
import { buildFileUrl, buildPreviewUrl, isOnlinePreview } from "@/utils/file-path-util.ts";
import { useMenuStore } from "@/stores/menu-store";
import { PERMISSIONS } from "@/constants/permission.ts";
import { downloadByUrl } from "@/utils/common.ts";

defineOptions({ name: "attachment" });

const props = defineProps<{
  conId: number | null;
}>();

const menuStore = useMenuStore();
const queryParams = ref({
  linkConType: undefined, // 合同类型
  linkConNo: undefined, // 关联合同编号
  annexType: undefined, // 附件类型
  annexName: undefined, // 附件名称
});

const dialogVisible = ref(false);
const tableLoading = ref(false);
const refreshing = ref(false);
const tableData = ref<ContractAnnex[]>([]);
const downloadingId = ref<number | string | null>(null);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);

const tableColumns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60 },
  { slots: { default: "linkConType" }, label: "合同类型", width: 100 },
  { prop: "linkConNo", label: "关联合同编号", width: 220 },
  { slots: { default: "annexType" }, label: "附件类型", width: 120 },
  { prop: "annexName", label: "附件名称", minWidth: 200 },
  { slots: { default: "annexSrc" }, label: "附件来源", width: 120 },
  { prop: "createDate", label: "上传时间", width: 180 },
  { label: "操作", width: 200, slots: { default: "actions" }, fixed: "right" },
];
// 附件类型
const annexTypeOptions = computed(() => getDictList(dictMapping.annexType));
// 数据字典
const { getDictList, loadDicts } = useDict(
  [
    dictMapping.annexType, // 附件类型
  ]
);

// 手动分页
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return tableData.value.slice(start, end)
});
// 获取列表数据
const getDataList = async () => {
  if (!props.conId) {
    return;
  }
  try {
    tableLoading.value = true;
    tableData.value = [];
    const params = {
      conId: props.conId,
      ...queryParams.value,
    };
    const res = await attachmentApi.getAnnexList(params);
    if (res.code === 200) {
      tableData.value = res.data;
      total.value = res.data?.length || 0;
    }
  } catch (error) {
    console.error("获取招标需求列表失败:", error);
  } finally {
    tableLoading.value = false;
  }
};
const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
};
const resetPagination = () => {
  currentPage.value = 1;
  pageSize.value = 20;
}
const handleDelete = async (row) => {
  await confirmAction({
    message: `确定删除“${row.annexName || ''}”附件吗？`,
    action: () => attachmentApi.delAnnex({ id: row.id }),
    successMessage: "删除成功",
    errorMessage: false,
    onSuccess: () => handleRefresh(),
    onException: (error) => console.error("删除失败:", error),
  });
};
// 刷新按钮
const handleRefresh = async () => {
  refreshing.value = true;
  resetPagination();
  try {
    await getDataList();
  } finally {
    refreshing.value = false;
  }
};
const handleReset = () => {
  queryParams.value = {
    linkConType: undefined, // 合同类型
    linkConNo: undefined, // 关联合同编号
    annexType: undefined, // 附件类型
    annexName: undefined, // 附件名称
  };
  resetPagination();
  getDataList();
}
// 上传文件
const handleUpload = () => {
  dialogVisible.value = true;
};

// 查看附件
const handleView = async (row: any) => {
  console.log("查看附件:", row);
  // 优先按 annexId 取系统附件（本地/外链统一由后端解析地址）；仅无 annexId 的历史行才直接打开 annexUrl
  if (row.annexId) {
    try {
      const res = await commonApi.getFileList({ annexId: row.annexId });
      if (res.code === 200 && res.data) {
        const file = res.data[0];
        const annexPath = file?.annexPath || file?.annexUrl;
        if (annexPath) {
          const url = isOnlinePreview(annexPath) ? buildPreviewUrl(annexPath) : buildFileUrl(annexPath);
          if (url) {
            window.open(url, "_blank", "noopener");
            return;
          }
        }
      }
    } catch (error) {
      console.error("预览失败:", error);
    }
  }
  if (row.annexUrl) {
    window.open(buildFileUrl(row.annexUrl), "_blank", "noopener");
    return;
  }
  ElMessage.error("附件不存在");
};
// 下载附件
const handleDownload = async (row: any) => {
  console.log("下载附件:", row);
  if (downloadingId.value !== null) return;
  downloadingId.value = row.id;
  try {
    // 有 annexId 统一走后端代理下载（外链附件由后端转发，前端无需关心 CORS/跳转）
    if (row.annexId) {
      await commonApi.downloadAnnex({ annexId: row.annexId });
      ElMessage.success(`“${row.annexName || "附件"}”下载已开始，请留意浏览器下载栏`);
    } else if (row.annexUrl) {
      await downloadByUrl(row.annexUrl, row.annexName);
      ElMessage.success(`“${row.annexName || "附件"}”下载已开始，请留意浏览器下载栏`);
    } else {
      ElMessage.warning("暂无附件，无法下载");
    }
  } catch (error) {
    console.error("下载失败:", error);
    ElMessage.error("附件下载失败，请稍后重试");
  } finally {
    downloadingId.value = null;
  }
};

// 初始化数据字典数据
const initDictData = async () => {
  await loadDicts();
};

// 监听合同ID变化，自动刷新列表
// watch(
//   () => props.conId,
//   async (val) => {
//     if (val) {
//       await initDictData();
//       getDataList();
//     } else {
//       tableData.value = [];
//     }
//   },
//   { immediate: true },
// );
onMounted(async () => {
  await initDictData();
  resetPagination();
  getDataList();
});
</script>

<style lang="scss" scoped>
.attachment-table-wrapper {
  width: 100%;
  height: 100%;
  padding: 3px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 卡片容器 */
.pa-card {
  flex: 1;
  width: 100%;
  height: 100%;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: box-shadow 0.25s ease;
  padding: 0 15px 15px;
  box-sizing: border-box;

  &:hover {
    box-shadow: 0 4px 18px rgba(0, 0, 0, 0.09);
  }
}

/* 工具栏：左标题 / 右操作 */
.pa-toolbar {
  gap: 12px;
  padding: 14px 0px;
  border-bottom: 1px solid #f0f2f5;
  background: linear-gradient(180deg, #fafcff 0%, #ffffff 100%);
}

.pa-toolbar__title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.pa-toolbar__name {
  position: relative;
  padding-left: 12px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;

  &::before {
    content: "";
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 4px;
    height: 16px;
    border-radius: 2px;
    background: #409eff;
  }
}

.pa-toolbar__actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* —— 刷新按钮：重点优化 —— */
.refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;

  .refresh-icon {
    transition: transform 0.3s ease;
  }

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(64, 158, 255, 0.35);
  }

  &:active:not(:disabled) {
    transform: translateY(0);
    box-shadow: 0 2px 6px rgba(64, 158, 255, 0.3);
  }

  /* 刷新中：图标持续旋转 */
  &.is-refreshing .refresh-icon {
    animation: pa-spin 0.8s linear infinite;
  }
}

@keyframes pa-spin {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

/* 上传按钮：与刷新按钮一致的悬浮反馈 */
.add-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(64, 158, 255, 0.25);
  }

  &:active:not(:disabled) {
    transform: translateY(0);
  }
}

/* 行内操作链接：悬浮微提示 */
.row-link {
  font-weight: 500;
  transition: opacity 0.15s ease;

  &:hover {
    opacity: 0.85;
  }
}
</style>
