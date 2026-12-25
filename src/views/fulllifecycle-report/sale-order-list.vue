<!-- 房间台账表 -->
<template>
  <!-- 模块根容器：全部样式限定在 .tx-dashboard 内，不影响宿主项目 -->
  <div class="tx-dashboard">
    <!-- 视图1：交易总览 -->
    <div v-show="!currentTx" class="page page-list">
      <div class="crumbs">交易全周期分析 / <b>交易总览</b></div>
      <BaseSearchCard :isExpand="true">
        <template #form>
          <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px" class="search-form">
            <el-form-item label="项目名称" prop="projIdList">
              <ProjectSelector v-model="queryParams.projIds" :width="'220px'" multiple :link-seg="true" :segIds="2" />
            </el-form-item>
            <el-form-item label="业态" prop="productTypes">
              <BaseEnumSelect v-model="queryParams.productTypes" :options="productTypeList" multiple
                labelKey="productTypeName" valueKey="id" placeholder="请选择业态" :width="'220px'" />
            </el-form-item>
            <el-form-item label="房间号" prop="roomNum">
              <BaseInput v-model="queryParams.roomNum" placeholder="请输入房间号" :width="'220px'" />
            </el-form-item>

            <el-form-item label="业主" prop="custName">
              <BaseInput v-model="queryParams.custName" placeholder="请输入业主姓名/电话" :width="'220px'" />
            </el-form-item>

            <el-form-item label="关键字" prop="keyWord">
              <BaseInput v-model="queryParams.keyWord" placeholder="交易ID、房间号、业主、电话" width="220px" />
            </el-form-item>

            <el-form-item label="认购日期" prop="saleDate">
              <el-date-picker v-model="queryParams.saleDate" value-format="YYYY-MM-DD" type="daterange"
                range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
            </el-form-item>
            <el-form-item label="签约日期" prop="signDate">
              <el-date-picker v-model="queryParams.signDate" value-format="YYYY-MM-DD" type="daterange"
                range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
            </el-form-item>
            <el-form-item label="渠道公司" prop="channelCompany">
              <BaseInput v-model="queryParams.channelCompany" placeholder="渠道公司关键字" />
            </el-form-item>
          </el-form>
        </template>
        <template #actions>
          <el-button type="primary" @click="handleQuery" :loading="listLoading">搜索</el-button>
          <el-button @click="resetQuery" :loading="listLoading">重置</el-button>
          <el-button type="primary" :loading="exportLoading" @click="handleExport" class="btn-export" plain
              :disabled="true">
              <el-icon>
                  <Download />
              </el-icon>
              导出
          </el-button>
      </template>
    </BaseSearchCard>
    <KpiRow :kpis="kpis" @kpi-click="onKpiClick" />
    <div class="dim-note">💡 <b>交易维度说明：</b>本分析以"交易"为核心对象展开——同一套房源退房后再售，计为<b>两笔独立交易</b>。</div>
    <!-- <FilterBar @toast="showToast" /> -->

      <!-- 过滤条件提示条（点 KPI"未回款"卡触发） -->
      <div v-if="listFilter === 'outstd'" class="dim-note">
        🔎 <b>过滤条件：</b>仅显示<b>未回款</b>记录（有欠款），共 <b>{{ displayTotal }}</b> 条
        <button class="btn btn-plain" style="padding:2px 10px;margin-left:8px;" @click="clearFilter">取消过滤</button>
      </div>

      <TxList :rows="pagedRecords" :loading="listLoading" :error="listError" :total="displayTotal" :page="currentPage"
        :page-size="pageSize" @row="onRowOpen" @page-change="handlePageChange" @size-change="handleSizeChange" />
    </div>

    <!-- 视图2：交易详情 -->
    <TxDetail v-if="currentTx" :tx="currentTx" :owner-types="ownerTypes" :risk-categories="riskCategories"
      @back="backToList" @export="exportReport" @node="openNode" />

    <!-- 弹窗：节点明细 -->
    <NodeModal :visible="nodeVisible" :title="nodeTitle" :config="nodeConfig" :node="currentNode"
      @close="nodeVisible = false" />

    <!-- 全屏：分析报告 -->
    <ReportView :visible="reportVisible" :doc="reportDoc" :tx-no="reportTxNo" @close="reportVisible = false"
      @print="printReport" @download="downloadReport" />

    <div id="toast" :style="{ display: toastVisible ? 'block' : 'none' }">{{ toastText }}</div>
  </div>
</template>

<script setup lang="ts">
/* ---------- Vue / 组件库 ---------- */
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElLoading } from 'element-plus'
/* ---------- 模块内组件与逻辑 ---------- */
import KpiRow from './components/KpiRow.vue'
import TxList from './components/TxList.vue'
import TxDetail from './components/TxDetail.vue'
import NodeModal from './components/NodeModal.vue'
import ReportView from './components/ReportView.vue'
import { useDashboard } from './use-dashboard.js'
import { buildReportDoc } from './report.js'
/* ---------- API / 常量 / store / composables / utils ---------- */
import { assetManagementApi } from '@/api/sales/asset-management-api'
import { useSalesData } from '@/composables/use-sales'
import { useMenuStore } from '@/stores/menu-store'
import { PERMISSIONS } from '@/constants/permission'
import BaseInput from "@/components/base/base-input.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import ProjectSelector from "@/components/business/project-selector.vue";

// 组件name，需要和菜单配置里面的name一致
defineOptions({ name: "room-ledger" });

const menuStore = useMenuStore();

/* ---------- 看板状态（列表/详情/风险等统一由 use-dashboard 管理） ---------- */
const {
  kpis, riskCategories,
  ownerTypes, currentTx, backToList, openDetailById,
  apiError, listLoading, listError, loadSaleList,setChannelKeyword,
  listFilter, displayRecords, displayTotal, setListFilter, allRecords
} = useDashboard()

/* ---------- 共享数据（项目/业态下拉等） ---------- */
const {
  projectOptions,
  productTypeList,
  loadAllData,
  getAllLeafProjectIds,
  getAllProductTypeIds,
  getAllSaleStatusIds,
} = useSalesData();

/* ---------- 查询参数与分页状态 ---------- */
const queryParams = ref({
  projIds: [],        // 项目ID列表
  productTypes: [],   // 业态
  saleStatus: [],
  roomNum: undefined, // 房间号
  custName: undefined,// 业主
  saleDate: [],       // 认购日期
  signDate: [],       // 签约日期
  keyWord: undefined, // 关键字
  channelCompany: "", // 渠道公司关键字（随查询动作应用的前端模糊过滤，不传接口）
});
const exportLoading = ref<boolean>(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);

// 前端分页：全量查询一次拉取，翻页/改条数只做本地切片，不再调接口
const pagedRecords = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return displayRecords.value.slice(start, start + pageSize.value);
});

/* ---------- 查询 / 重置 ---------- */
/** 查询校验：项目至少选 1 个；房间号/业主/关键字/认购日期区间/签约日期区间 至少填 1 个 */
const validateQuery = (): boolean => {
  const q = queryParams.value;
  if (!q.projIds || q.projIds.length === 0) {
    ElMessage.warning("请至少选择 1 个项目");
    return false;
  }
  const hasCondition = !!(
    (q.roomNum && String(q.roomNum).trim()) ||
    (q.custName && String(q.custName).trim()) ||
    (q.keyWord && String(q.keyWord).trim()) ||
    (q.saleDate && q.saleDate.length === 2) ||
    (q.signDate && q.signDate.length === 2)
  );
  if (!hasCondition) {
    ElMessage.warning("请至少填写 1 个查询条件：房间号 / 业主 / 关键字 / 认购日期区间 / 签约日期区间");
    return false;
  }
  return true;
};

const handleQuery = () => {
  if (!validateQuery()) return;
  currentPage.value = 1;
  pageSize.value = 20;
  setChannelKeyword(queryParams.value.channelCompany); // 与查询动作同步应用前端过滤
  // 全量查询一次拉取（KPI 由同一批数据汇总）
  loadSaleList(getParams());
};

const resetQuery = () => {
  queryParams.value = {
    projIds: getAllLeafProjectIds(),
    productTypes: getAllProductTypeIds(),
    saleStatus: getAllSaleStatusIds(),
    roomNum: "",
    custName: "",
    saleDate: [],
    signDate: [],
    keyWord: "",
    channelCompany: "",
  };
  currentPage.value = 1;
  pageSize.value = 20;
  ElMessage.info("已重置，请填写查询条件后查询");
};

const getParams = () => {
  const [saleStart, saleEnd] = queryParams.value.saleDate ?? [];
  const [signStart, signEnd] = queryParams.value.signDate ?? [];
  const { channelCompany: _cc, ...rest } = queryParams.value;
  return {
    ...rest,
    saleBeginDate: saleStart,
    saleEndDate: saleEnd,
    signBeginDate:signStart,
    signEndDate: signEnd,
    saleStatus: [],
    isShowTel: menuStore.hasExactPermission(PERMISSIONS.ROOM_LEDGER_SHOW_TEL), // 控制电话是否显示
  };
};

// 初始化数据：加载共享下拉数据并给查询参数设默认值；进入页面不自动查询
const initPageData = async () => {
  await loadAllData();
  queryParams.value = {
    projIds: getAllLeafProjectIds(),
    productTypes: getAllProductTypeIds(),
    saleStatus: getAllSaleStatusIds(),
    roomNum: "",
    custName: "",
    saleDate: [],
    signDate: [],
    keyWord: "",
    channelCompany: "",
  };
};

/* ---------- 分页（前端切片） ---------- */
const handlePageChange = (page: number) => {
  currentPage.value = page;
};
// 每页条数变更：回到第 1 页（数据已全量在前端，无需重新调接口）
const handleSizeChange = (size: number) => {
  pageSize.value = size;
  currentPage.value = 1;
};

/* ---------- 列表行交互 ---------- */
// 行点击：按 saleOrderId 按需加载明细并进入详情（已加载过的直接从缓存打开）
// row 为列表接口原始记录，传给详情页用于补齐明细接口缺失的字段
const onRowOpen = async (row: any) => {
  const inst = ElLoading.service({
    lock: true,
    text: "正在加载交易明细，请稍候…",
    background: "rgba(255,255,255,.75)",
  });
  try {
    const ok = await openDetailById(row.saleOrderId, row);
    if (!ok) {
      // 明细加载失败时给出醒目提示（排查：Console 报错 / Network 是否发出明细请求）
      ElMessage.error(
        "明细加载失败：" + (apiError.value || "请确认 asset-management-api 中明细接口方法名（getSaleOrderRisk）已对齐")
      );
    }
  } finally {
    inst.close();
  }
};

// KPI 卡点击：未回款卡触发列表过滤
const onKpiClick = (label: string) => {
  if (label !== "未回款") return;
  if (!allRecords.value.length) {
    ElMessage.info("请先查询数据后再过滤");
    return;
  }
  setListFilter(listFilter.value === "outstd" ? "" : "outstd");
};
const clearFilter = () => {
  setListFilter("");
};

/* ---------- toast ---------- */
const toastVisible = ref(false), toastText = ref('')
let toastTimer = null
function showToast(t) {
  toastText.value = t
  toastVisible.value = true
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toastVisible.value = false }, 2200)
}

/* ---------- 节点弹窗 ---------- */
const nodeVisible = ref(false), nodeTitle = ref('')
const currentNode = ref(null), nodeConfig = ref(null)
function openNode(i) {
  const tx = currentTx.value
  if (!tx) return
  const n = tx.lc[i]
  if (!n) return
  currentNode.value = n
  nodeTitle.value = `节点明细 · ${n.name}（${tx.txNo}）`
  // 接口节点自带 detail
  nodeConfig.value = n.detail || null
  nodeVisible.value = true
}

/* ---------- 报告 ---------- */
const reportVisible = ref(false), reportDoc = ref(''), reportTxNo = ref('')
function exportReport() {
  const tx = currentTx.value
  if (!tx) { showToast('未获取到当前交易，请重新进入交易详情'); return }
  reportTxNo.value = tx.txNo
  reportDoc.value = buildReportDoc(tx, riskCategories.value)
  reportVisible.value = true
}

function printReport() {
  const frame = document.getElementById('rpFrame')
  if (frame instanceof HTMLIFrameElement && frame.contentWindow) {
    frame.contentWindow.focus()
    frame.contentWindow.print()
    return
  }
  const w = window.open('', '_blank')
  if (w) { w.document.write(reportDoc.value); w.document.close(); w.focus(); setTimeout(() => { try { w.print() } catch (e) { } }, 400); return }
  showToast('当前环境不支持直接打印，请使用「下载 HTML 报告」')
}

function downloadReport() {
  if (!reportDoc.value) { showToast('请先打开报告'); return }
  const blob = new Blob([reportDoc.value], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `交易全周期分析报告-${reportTxNo.value}.html`
  document.body.appendChild(a); a.click()
  setTimeout(() => { URL.revokeObjectURL(url); a.remove() }, 800)
  showToast(`报告已导出：交易全周期分析报告-${reportTxNo.value}.html`)
}

/* ---------- 导出 ---------- */
const handleExport = async () => {
  try {
    exportLoading.value = true;
    const params = { ...getParams(), isExport: true };
    const fileBlob = await assetManagementApi.exportRoomAccountBook(params);
    if (!fileBlob || fileBlob.size === 0) {
      ElMessage.warning("导出文件为空，请检查数据");
    } else {
      ElMessage.success("导出成功！");
    }
  } catch (error: any) {
    ElMessage.error(`导出失败：${error.message || "未知错误"}`);
  } finally {
    exportLoading.value = false;
  }
};

/* ---------- 生命周期 ---------- */
onMounted(async () => {
  await initPageData();
  document.addEventListener('keydown', onKeydown);
});

// 清理：事件监听 / 锁定的 body 滚动 / toast 定时器
onUnmounted(() => {
  document.removeEventListener('keydown', onKeydown);
  document.body.style.overflow = '';
  clearTimeout(toastTimer);
});

/* ---------- 弹窗键盘交互 ---------- */
function onKeydown(e) {
  if (e.key !== 'Escape') return
  if (reportVisible.value) { reportVisible.value = false; return }
  if (nodeVisible.value) nodeVisible.value = false
}
</script>

<style src="./report.css"></style>
