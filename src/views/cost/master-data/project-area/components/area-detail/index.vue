<!-- 面积详情 -->
<template>
  <div class="version-management-page">
    <div class="table-header">
      <div class="header-title">
        <span class="title">楼栋业态面积详情</span>
        <!-- <span class="subtitle"> 当前生效版本标题：{{ currentVersionData.verTitle || '-' }} </span> -->
        <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px" class="search-form">
          <el-form-item label="版本标题" prop="verMid">
            <el-select v-model="queryParams.verMid" placeholder="请选择版本" :clearable="false" style="width: 220px"
              @change="handleVersionChange">
              <el-option v-for="item in versionList" :key="item.id" :label="item.verTitle" :value="item.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="">
            <el-button type="primary" @click="handleSearch">
              <el-icon>
                <Search />
              </el-icon>
              查询
            </el-button>
            <el-button type="primary" :loading="exportLoading" @click="handleExport">
              <el-icon>
                <Download />
              </el-icon>
              导出
            </el-button>
            <!-- <el-button type="primary" @click="modalVisible = true">
              <el-icon><Upload /></el-icon>
              导入
            </el-button> -->
          </el-form-item>
        </el-form>
      </div>
    </div>
    <base-table ref="tableRef" :columns="tableColumns" :tableData="tableList" rowKey="id" :loading="tableLoading"
      :showSummary="true" :pagination="false">
    </base-table>

    <!-- 导入 -->
    <import-indicator-dialog v-model="modalVisible"></import-indicator-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from "vue";
import { ElMessage } from "element-plus";
import ImportIndicatorDialog from "./import-indicator-dialog.vue";
import { TableColumnItem } from "@/components/base/base-table.vue";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api.ts";
import { ExportColumn, exportExcelWithStyle } from "@/utils/export-excel";

defineOptions({ name: "area-detail" });

// 定义 props
const props = defineProps<{
  projectId: number;
}>();

// 数据
const tableLoading = ref(false);
const tableList = ref([]);
const modalVisible = ref(false);
const currentVersionData = ref({
  id: undefined,
  projId: undefined,
  verTypeId: undefined,
  verTitle: "",
  status: undefined,
  remark: "",
  verTypeName: ""
});
const versionList = ref([]);
const queryParams = ref({
  verMid: undefined, // 版本ID
});
const exportLoading = ref(false);

// 表格列配置
const tableColumns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60 },
  { prop: "bldName", label: "楼栋名称" },
  { prop: "prodName", label: "业态名称" },
  { prop: "isUnderGround", label: "是否地下室", width: 100, formatter: (row) => row.isUnderGround ? '是' : '否' },
  { prop: "bindUnderGroundName", label: "关联地下室" },
  {
    label: "建筑面积(m²)",
    children: [
      { prop: "agBuildArea", label: "地上", showSummary: true },
      { prop: "ugBuildArea", label: "地下", showSummary: true },
    ],
  },
  {
    label: "可售面积(m²)",
    children: [
      { prop: "agSaleArea", label: "地上", showSummary: true },
      { prop: "ugSaleArea", label: "地下", showSummary: true },
    ],
  },
  { prop: "houseNum", label: "户数", showSummary: true },
  { prop: "elvNum", label: "电梯数", showSummary: true },
];
const handleSearch = () => {
  getDataList(queryParams.value.verMid);
}
const handleVersionChange = (val) => {
  getDataList(val);
}
// 加载数据列表
const getDataList = async (verMid: number) => {
  try {
    tableLoading.value = true;
    tableList.value = [];
    const params = {
      verMid: verMid, // 版本ID
    };
    const res = await projectAreaApi.getAreaVerDList(params);
    if (res.code === 200) {
      tableList.value = res.data || [];
    }
  } catch (error) {
    ElMessage.error("加载数据失败");
  } finally {
    tableLoading.value = false;
  }
};
// 查询版本列表
const getCurrentVersionId = async () => {
  try {
    const res = await projectAreaApi.getAreaVerMList({
      projId: props.projectId,
    });
    if (res.code === 200) {
      const list = res.data || [];
      versionList.value = list;
      // 获取当前生效版本的版本
      const currentVersion = list.find((item) => item.status == 1);
      if (currentVersion) {
        console.log("当前生效版本", currentVersion);
        currentVersionData.value = currentVersion;
        queryParams.value.verMid = currentVersion.id;
        getDataList(currentVersion.id); // 获取数据列表
      }
    }
  } catch (error) {
    ElMessage.error("获取当前版本失败");
    return null;
  }
};

// 把表格列配置转成导出列配置（去掉 index 列，因为 exportExcelWithStyle 自带 includeIndex）
const buildExportColumns = (): ExportColumn[] => {
  const walk = (cols: TableColumnItem[]): ExportColumn[] => {
    return cols
      .filter((col) => col.type !== "index") // 去掉序号列
      .map((col) => {
        if (col.children && col.children.length) {
          return {
            label: col.label as string,
            children: walk(col.children),
          };
        }
        return {
          label: col.label as string,
          prop: col.prop,
          // base-table 的 formatter 签名是 (row) => value，导出这边是 (row, index) => value
          formatter: col.formatter
            ? (row: any, index: number) => col.formatter!(row, col as any, index)
            : undefined,
        };
      });
  };
  return walk(tableColumns);
};

const handleExport = async () => {
  if (!tableList.value.length) {
    ElMessage.warning("暂无数据可导出");
    return;
  }
  try {
    exportLoading.value = true;
    const verTitle =
      versionList.value.find((item) => item.id === queryParams.value.verMid)?.verTitle || "";
    const fileName = `楼栋业态面积详情${verTitle ? `-${verTitle}` : ""}`;
    await exportExcelWithStyle(
      tableList.value,
      buildExportColumns(),
      fileName,
      {
        sheetName: "面积详情",
        includeIndex: true,
        indexLabel: "序号",
        headerBgColor: "FFD3D3D3",
      },
    );
    ElMessage.success("导出成功！");
  } catch (error) {
    console.error("导出失败:", error);
    ElMessage.error("导出失败");
  } finally {
    exportLoading.value = false;
  }
};
watch(
  () => props.projectId,
  async (newVal) => {
    if (newVal) {
      getCurrentVersionId(); // 获取当前生效版本ID
    }
  },
  { immediate: true },
);

onMounted(() => { });
</script>

<style lang="scss" scoped>
.version-management-page {
  height: 100%;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 8px;
  padding: 20px 20px;
  box-sizing: border-box;
  border: 1px solid #e6e6e6;
  border-radius: 10px;

  .table-header {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;

    .header-title {
      display: flex;
      flex-direction: column;
      gap: 4px;

      .title {
        font-size: 18px;
        font-weight: 600;
        color: #303133;
        margin-bottom: 10px;
      }

      .subtitle {
        font-size: 16px;
        color: #909399;
      }
    }
  }
}
</style>
