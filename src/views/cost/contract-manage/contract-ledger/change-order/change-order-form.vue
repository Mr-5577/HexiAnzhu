<!-- 变更申请表单 -->
<template>
  <div class="basic-form-content">
    <!-- ============ 顶部操作栏 ============ -->
    <BillHeader :title="'变更申请'" :contract-no="billData.bizNo" :submitter="formData.userName"
      :submit-time="formData.createDate" :status="billData.status" :button-loading="submitLoading"
      :save-disabled="isReadonly" :submit-disabled="isReadonly" :delete-disabled="isReadonly || isAdd"
      :void-disabled="isReadonly || isAdd" :view-disabled="isAdd" @save="handleSave" @submit="handleSubmit"
      @delete="handleDelete" @void="handleCancel" @viewFlow="handleViewProcess" @archiving="handleArchiving" />

    <div class="form-scroll-area">
      <el-form ref="formRef" :disabled="isReadonly" :model="formData" :rules="formRules" label-width="120px"
        class="adapt-form">
        <!-- ====== 卡片1：单据信息 ====== -->
        <BillInfo v-model="formData" :status="billData?.status || 0" :disabled="isReadonly"
          @project-change="changeProject" @compChange="handleCompChange" />

        <!-- ====== 卡片2：变更信息 ====== -->
        <FormCard id="card-main" icon="📄" title="变更信息" v-model:collapsed="collapsedCards.basic">
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12">
              <el-form-item prop="changeName" label="变更事项名称" required>
                <el-input v-model="formData.changeName" clearable :disabled="isReadonly" placeholder="请录入变更事项名称" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item prop="changeType" label="变更类型" required>
                <BaseEnumSelect v-model="formData.changeType" :options="ChangeTypeEnum" :width="'100%'"
                  :clearable="false" :filterable="false" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item prop="changeNo" label="变更单号" required>
                <el-input v-model="formData.changeNo" placeholder="" style="width: 100%" disabled />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item prop="changeAmt" label="变更总金额" required>
                <el-input-number v-model="formData.changeAmt" :precision="2" :controls="false"
                  placeholder="变更总金额由变更明细事项汇总" style="width: 100%"
                  :formatter="value => `¥ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')"
                  :parser="value => value.replace(/¥\s?|(,*)/g, '')" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item prop="changeBusiDate" label="变更发生日期" required>
                <el-date-picker v-model="formData.changeBusiDate" :disabled="isReadonly" type="date"
                  placeholder="请选择变更发生日期" style="width: 100%" value-format="YYYY-MM-DD"
                  :disabled-date="(time: Date) => time.getTime() >= new Date(new Date().toLocaleDateString()).getTime() + 86400000" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item prop="changeReasonId" label="变更原因" required>
                <BaseEnumSelect v-model="formData.changeReasonId" :options="changeReasonOptions" :width="'100%'"
                  :clearable="false" :filterable="false" :labelKey="'dicLabel'" :valueKey="'id'"
                  :disabled="isReadonly" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="24" :xl="24">
              <el-form-item prop="changeReasonDesc" label="变更原因说明" required>
                <el-input v-model="formData.changeReasonDesc" type="textarea" clearable maxlength="500"
                  :disabled="isReadonly" placeholder="请录入变更原因说明" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="24" :xl="24">
              <el-form-item prop="changeConent" label="变更内容">
                <el-input v-model="formData.changeConent" type="textarea" placeholder="请输入变更内容" :rows="3"
                  maxlength="500" show-word-limit style="width: 100%" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
          </el-row>
        </FormCard>

        <!-- ====== 卡片3：相关合同 ====== -->
        <FormCard id="card-link-con" icon="📄" title="相关合同" v-model:collapsed="collapsedCards.process">
          <div class="actionBar-buttons">
            <span class="bar-title">变更明细</span>
            <el-button type="primary" v-if="!isReadonly" size="small" @click="handleLinkCon">🔗关联合同</el-button>
          </div>
          <vxe-editable-table ref="linkConTableRef" v-model="tableList"
            :columns="isReadonly ? linkConViewColumns : linkConColumns" :rowKey="'uuid'" :readonly="isReadonly"
            :show-footer="!isReadonly" :pagination="false" :minHeight="'150px'" :maxHeight="'260px'">
            <template #cstAllocStatus="{ row }">
              <el-tag size="small" :type="getEnumType(allocStatusEnum, row?.cstAllocStatus || 0)">
                {{ getEnumLabel(allocStatusEnum, row?.cstAllocStatus || 0) }}
              </el-tag>
            </template>
            <template #cstAllocWarn="{ row }">
              <el-tag size="small" :type="getEnumType(allocWarnEnum, row?.cstAllocWarn || null)">
                {{ getEnumLabel(allocWarnEnum, row?.cstAllocWarn || null) }}
              </el-tag>
            </template>
            <template #wasteCostReasonId="{ row }">
              <el-tag size="small" :type="getEnumType(invalidCostReasonOptions, row?.wasteCostReasonId || null)">
                {{ getEnumLabel(invalidCostReasonOptions, row?.wasteCostReasonId || null) }}
              </el-tag>
            </template>
            <template #actions="{ row }">
              <el-button link type="primary" @click="handleAllocDetail(row)"
                v-if="menuStore.hasExactPermission(PERMISSIONS.COST_ALLOC_CON_BG)">
                分摊
              </el-button>
              <el-button link type="danger" @click="deleteLinkCon(row)">
                删除
              </el-button>
            </template>
          </vxe-editable-table>
        </FormCard>

        <!-- ====== 卡片5：补充合同附件 ====== -->
        <FormCard id="card-annex" icon="📎" title="相关附件" v-model:collapsed="collapsedCards.annex">
          <el-form-item label="相关附件">
            <base-upload v-model:file-list="tempFileList" :limit="9" :multiple="false" :showIcon="true" :showTip="true"
              :unrestricted="true" :accept="''" button-text="选择文件" size="default" :disabled="isReadonly"
              @success="handleUploadSuccess" />
          </el-form-item>
        </FormCard>
      </el-form>

      <!-- 分摊详情弹窗 -->
      <CostAllocDialog v-if="dialogVisible" v-model="dialogVisible"
        :bizBillId="currentRowAlloc?.cstM?.bizBillId || currentRowAlloc?.conBillId" :bizType="formType.CON_CHANGE"
        :bizKeyId="currentRowAlloc?.cstM?.bizKeyId || currentRowAlloc?.changeId" @select="getAllocData" />
    </div>

    <!-- ============ 选择合同 弹窗 ============ -->
    <choose-con-dialog ref="conDialogRef" v-model="conDialogVisible" :projId="formData.projId" :compId="formData.compId"
      @select="handleConSelect" />
  </div>
</template>

<script setup lang="ts">
// ==================== 模块导入 ====================
import { ref, computed, onMounted, nextTick, watch } from "vue";
import {
  ElMessage,
  type FormInstance,
} from "element-plus";
import { confirmAction } from "@/utils/confirm-action";
import { useRouter, useRoute } from "vue-router";
import { v4 as uuidv4 } from "uuid";
// —— 组件 ——
import BaseUpload from "@/components/base/base-upload.vue";
import FormCard from "@/components/base/base-form-card.vue";
import ChooseConDialog from "@/components/business/choose-contract-dialog.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
// —— 常量 / 枚举 ——
import { allocStatusEnum, allocWarnEnum, ChangeTypeEnum } from "@/constants/contract-manage/enums";
// —— API ——
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";
import { commonApi } from "@/api/cost/common-api";
import { changeOrderApi } from "@/api/cost/contract-manage/change-order-api";
// —— 工具 / Composables ——
import { useDict } from "@/composables/use-dict";
import { dictMapping } from "@/utils/dict-mapping";
import { useFormLayout } from "@/composables/use-form-layout.ts";
import { useTableEditor } from "@/composables/use-table-editor.ts";
// —— Store ——
import { useUserStore } from "@/stores/user-store";
import { useOaSubmit } from "@/composables/use-oa-submit";
import { useTagsStore } from "@/stores/tags-store";
// —— 类型 / 配置 ——
import { formType } from "@/types/form/form-types.ts";
import { BOOL_OPTIONS, NAV_CARDS, createLinkConColumns, linkConViewColumns } from "./change-order-config.ts";
import { requiredInputRule, requiredRule } from "@/utils/form-rule-validate.ts";
import { bigSum, roundToTwo, toBig } from "@/utils/big-number.ts";
import { dateUtil } from "@/utils/date-util.ts";
import { contractLedgerApi } from "@/api/cost/contract-manage/contract-ledger-api.ts";
import CostAllocDialog from "@/views/cost/cost-allocation/cost-alloc-dialog.vue";
import { getEnumLabel, getEnumType } from "@/utils/enum.ts";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";
import { useMenuStore } from "@/stores/menu-store";
import { PERMISSIONS } from "@/constants/permission.ts";
import { useGoBack } from "@/composables/use-go-back";
import { useOaApproval } from "@/composables/use-oa-approval";
import { useBillArchive } from "@/composables/use-bill-archive";
const { openApproval } = useOaApproval();

defineOptions({ name: "change-order-form" });

// ==================== Props & Emits ====================
interface Props {
  mode?: "add" | "edit" | "detail";
  /** 入口来源：'contract' 合同下进入（带 projId/conId），'crossContract' 跨合同入口（不带条件） */
  entryType?: "contract" | "crossContract";
  projId?: number;
  conId?: number;
  changeId?: number;
}

const props = withDefaults(defineProps<Props>(), {
  mode: "add",
  entryType: "contract",
  projId: undefined,
  conId: undefined,
  changeId: undefined,
});

const emit = defineEmits<{
  (e: "success", data?: any): void;
  (e: "cancel"): void;
  (e: "detail-click"): void;
}>();

const menuStore = useMenuStore();
const { goBack } = useGoBack();
// conId：明细第一行的 conId，没有则回退 props.conId
const conId = computed<number | undefined>(() => {
  const first = tableList.value[0];
  return first?.conId || props.conId;
});
// 便捷判断，是否跨合同进入
const isCrossContract = computed(() => props.entryType === "crossContract");

// ==================== 选项数据 ====================
const changeReasonOptions = ref([]);
const invalidCostReasonOptions = ref<any[]>([]);
const tempFileList = ref([]);

// ==================== 数据字典 ====================
const { getDictList, loadDicts } = useDict(
  [
    dictMapping.invalidCostReason, // 无效成本原因
    dictMapping.changeReason, // 变更原因
  ],
  {
    treeDictCodes: [],
  },
);

// ==================== 路由 / Store ====================
const router = useRouter();
const route = useRoute();
const userStore = useUserStore();
const { skipOaSubmit } = useOaSubmit();
const tagsStore = useTagsStore();

// ==================== 表单布局 ====================
const { collapsedCards, toggleCard, formatMoney } = useFormLayout(NAV_CARDS);

// ==================== 单据 / 流程状态 ====================
const billData = ref({
  id: undefined,
  bizTitle: "",
  bizNo: "",
  status: 0,
  bizItemCode: formType.CON_CHANGE,
  flowId: null,
  conId: null,
  createName: "",
  createDate: "",
});
const changeData = ref(null)
const flowListData = ref<any>(null);
const flowBaseData = ref<any>(null);

// 成本分摊明细数据
const cstMData = ref({
  id: undefined,
  projId: undefined,
  bizType: "",
  bizBillId: undefined,
  bizKeyId: 0,
  allocAmt: "",
  allocExclAmt: "",
  allocStatus: undefined,
  allocWarn: undefined,
  allocDs: [], // 分摊明细
});

const mode = ref<"add" | "edit" | "detail">(props.mode);
const changeId = ref(undefined);

const isAdd = computed(() => mode.value === "add");
const isEdit = computed(() => mode.value === "edit");
const isDetail = computed(() => mode.value === "detail");

const isReadonly = computed(() => {
  if (userStore.isSuperAdmin) return false;  // 超管永远可编辑
  return isDetail.value || !!billData.value.status
});

// ==================== 表单相关 ====================
const formRef = ref<FormInstance>();
const submitLoading = ref(false);

const initFormData = () => ({
  id: undefined,
  conBillId: undefined,
  flowId: null,
  status: 0,
  changeName: "",
  changeType: undefined,
  changeReasonId: undefined,
  changeReasonDesc: "",
  changeConent: "",
  changeAmt: undefined,
  changeNo: "",
  // 额外字段
  bizTitle: "",
  approvalStatus: "",
  segId: undefined,
  segNo: "",
  segName: "",
  branchName: "",
  projId: undefined,
  projName: undefined,
  compId: undefined,
  compName: "",
  userName: userStore.userInfo?.empName,
  createDate: dateUtil().format("YYYY-MM-DD"),
  deptName: userStore.userInfo?.deptName,
  mguName: userStore.userInfo?.mguName,
  changeBusiDate: "",
});
const formData = ref(initFormData());

// ==================== 表单校验规则 ====================
const formRules = ref({
  bizTitle: requiredInputRule("标题"),
  projId: requiredInputRule("项目"),
  compId: requiredInputRule("公司"),
  changeName: requiredInputRule("变更事项名称"),
  changeType: requiredRule("变更类型"),
  changeReasonId: requiredRule("变更原因"),
  changeBusiDate: requiredInputRule("变更发生日期"),
  changeReasonDesc: requiredInputRule("变更原因说明"),
  remark: requiredInputRule("变更内容"),
});

// ==================== 表格相关 ====================
const tableList = ref([]);
const linkConTableRef = ref();
const linkConColumns = createLinkConColumns(invalidCostReasonOptions);

const { addRow: addLinkCon, deleteRow: deleteLinkCon } = useTableEditor(
  tableList,
  () => ({
    id: null,
    conBillId: formData.value.conBillId,
    changeId: formData.value.id,
    conId: 0,
    conName: "",
    conSysNo: "",
    supName: "",
    projId: 0,
    projName: "",
    estChangeAmt: 0,
  }),
);

// ==================== 监听相关 ====================
// 变更总金额 = 明细「预估变更金额」之和（使用 BigNumber 求和，避免浮点精度丢失）
const totalChangeAmt = computed(() =>
  roundToTwo(bigSum(tableList.value.map((item: any) => item?.estChangeAmt || 0))),
);
// 同步到 formData.changeAmt
watch(totalChangeAmt, (val) => {
  formData.value.changeAmt = val;
});

// ==================== 弹窗相关 ====================
const conDialogVisible = ref(false);
// 选择合同
const handleLinkCon = async () => {
  if (!userStore.isSuperAdmin && isDetail.value) return;
  if (!formData.value.projId) {
    ElMessage.warning("请先选择项目");
    return;
  }
  if (!formData.value.compId) {
    ElMessage.warning("请先选择公司");
    return;
  }
  conDialogVisible.value = true;
}
const handleConSelect = (data) => {
  if (!data || data.length === 0) return;
  const selected = data[0];
  // 去重：合同已存在于明细中则提示并跳过
  const exists = tableList.value.some((item) => item.conId === selected.id);
  if (exists) {
    ElMessage.warning(`合同「${selected.conName}」已在变更明细中，不可重复关联`);
    return;
  }
  addLinkCon();
  const last = tableList.value[tableList.value.length - 1];
  last.conId = selected.id;
  last.conName = selected.conName;
  last.supName = selected.supName;
  last.conSysNo = selected.conSysNo;
};

const dialogVisible = ref(false);
const currentRowAlloc = ref(null);
// 处理分摊详情按钮点击
const handleAllocDetail = (row: any) => {
  console.log('当前行数据', row);
  // 如果有传入项目ID，则打开内部弹窗
  if (formData.value.projId) {
    currentRowAlloc.value = row;
    dialogVisible.value = true;
  } else {
    ElMessage.warning("请先选择项目");
  }
  // 触发外部事件，让父组件自行处理
  emit("detail-click");
};
const getAllocData = (data: any) => {
  // console.log("选中的成本分摊数据:", data);
  const newData = tableList.value?.map((item: any) => {
    if (item.uuid === currentRowAlloc.value.uuid) {
      const newData = {
        ...item,
        cstM: {
          ...item.cstM,
          ...data
        }
      }
      currentRowAlloc.value = newData;
      return newData
    } else {
      return item;
    }
  });
  tableList.value = newData;
  // console.log("tableList", tableList.value);
};

// 获取合同信息
const getConMainData = async (conId) => {
  if (!conId) return;
  try {
    const res = await contractLedgerApi.getContractLedgerById({
      id: conId,
    });
    if (res.code === 200 && res.data) {
      const { conMain } = res.data;
      // 主合同的公司信息赋值给表单
      formData.value.compId = conMain.companyId;
      formData.value.compName = conMain.companyName;

      tableList.value[tableList.value.length - 1].conId = conMain.id;
      tableList.value[tableList.value.length - 1].conName = conMain.conName;
      tableList.value[tableList.value.length - 1].supName = conMain.supName;
      tableList.value[tableList.value.length - 1].conSysNo = conMain.conSysNo;
    }
  } catch (error) {
    console.error("获取合同信息失败:", error);
  }
};

// 初始化数据字典
const initDictData = async () => {
  await loadDicts();
  changeReasonOptions.value = getDictList(dictMapping.changeReason); // 变更原因列表
  invalidCostReasonOptions.value = getDictList(dictMapping.invalidCostReason); // 无效成本原因
};

// 初始化所有选项
const initOptions = async () => {
  await Promise.all([initDictData()]);
};

// ==================== 单号生成 ====================
const generateChangeNo = async () => {
  try {
    const res = await commonApi.getBillNo({ bizType: formType.CON_CHANGE });
    if (res.code === 200) {
      formData.value.changeNo = res.data;
      billData.value.bizNo = formData.value.changeNo;
    }
  } catch (error) {
    console.error("生成单号失败:", error);
  }
};

// ==================== 项目联动 ====================
const changeProject = async (value: number) => {
  if (value) {
    const res = await projectAreaApi.getInfoByProjId({ id: value });
    if (res.code === 200 && res.data) {
      const { compName, compId, segId, segName, segNo } = res.data;
      formData.value.segId = segId || "";
      formData.value.segNo = segNo || "";
      formData.value.segName = segName || "";
      formData.value.compId = compId || undefined;
      formData.value.compName = compName || "";

      tableList.value = [];
      // 程序化重置了若干字段，清除误报的必填红
      await nextTick();
      formRef.value?.clearValidate();
    }
  }
};
// 切换公司 → 清空已关联的合同明细
const handleCompChange = () => {
  tableList.value = [];
};

// ==================== 附件上传 ====================
const handleUploadSuccess = (fileList: any) => {
  tempFileList.value.push(fileList);
};

// ==================== 详情加载 ====================
const loadDetail = async () => {
  if (!changeId.value) return;
  try {
    const res = await changeOrderApi.getChangeConDetail({
      id: Number(changeId.value),
      isWithFlow: true,
    });
    if (res.code === 200) {
      const { change, conlist, flowList, flowBase, bill, annexList = [], cstM } = res.data;
      changeData.value = { ...changeData.value, ...change };
      cstMData.value = { ...cstMData.value, ...cstM };
      billData.value = { ...billData.value, ...bill };
      flowListData.value = { ...flowListData.value, ...flowList };
      flowBaseData.value = { ...flowBaseData.value, ...flowBase };
      // 映射变更信息

      formData.value = {
        ...formData.value,
        id: change.id,
        flowId: billData.value.flowId,
        compId: flowBaseData.value.compId,
        compName: flowBaseData.value.compName,
        segId: flowBaseData.value.segId,
        segNo: flowBaseData.value.segNo,
        segName: flowBaseData.value.segName,
        projId: flowBaseData.value.projId,
        projName: flowBaseData.value.projName,
        conBillId: change.conBillId,
        deptName: flowBaseData.value.deptName,
        mguName: flowBaseData.value.mguName,
        status: change.status,
        changeName: change.changeName,
        changeType: change.changeType,
        changeReasonId: change.changeReasonId,
        changeReasonDesc: change.changeReasonDesc,
        changeConent: change.changeConent,
        changeAmt: change.changeAmt,
        changeNo: billData.value.bizNo || "",
        bizTitle: billData.value.bizTitle || "",
        userName: flowBaseData.value.userName || "",
        createDate: billData.value.createDate || "",
        changeBusiDate: change.busiDate,
      };
      // 映射合同列表
      tableList.value = conlist?.map((item: any) => ({
        ...item,
        uuid: uuidv4(),
      }));
      if (annexList && annexList.length > 0) {
        tempFileList.value = annexList.map((item: any) => ({
          ...item,
          name: item.annexName,
          url: item.annexPath,
        }));
      }
    }
  } catch (error) {
    console.error("加载详情失败:", error);
  }
};

// ==================== 校验与聚焦 ====================
// ---- 校验失败后：滚动到第一个错误项并聚焦对应控件 ----
const focusFirstError = (invalidFields?: Record<string, any>) => {
  const firstProp = Object.keys(invalidFields ?? {})[0];
  if (!firstProp) return;
  const formInst = formRef.value as any;
  const field = formInst?.fields?.find((f: any) => f.prop === firstProp);
  const el = field?.$el as HTMLElement | undefined;
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  nextTick(() => {
    const focusable = el.querySelector<HTMLElement>(
      'input:not([type="hidden"]), textarea, .el-select__wrapper, .el-date-editor input, [tabindex]',
    );
    focusable?.focus({ preventScroll: true });
  });
};

const validateConListable = async (submit: boolean) => {
  // 先退出编辑态，确保正在录入的单元格值已提交到行数据
  await linkConTableRef.value?.getGridRef?.()?.clearEdit?.();

  if (tableList.value.length === 0) {
    ElMessage.error("变更合同列表不能为空");
    return false;
  }
  for (let i = 0; i < tableList.value.length; i++) {
    const item: any = tableList.value[i];
    const rowLabel = `变更合同列表第${i + 1}行`;

    // 合同必填（仅提交时校验）
    if (!item.conId) {
      if (submit) {
        ElMessage.error(`${rowLabel}：合同不能为空，请选择合同！`);
        return false;
      }
      continue;
    }

    // 预估变更金额：不能为空、不能为 0、必须为合法数值（允许负数，表示变更减少）
    if (submit) {
      if (item.estChangeAmt === null || item.estChangeAmt === undefined || item.estChangeAmt === "") {
        ElMessage.error(`${rowLabel}：预估变更金额不能为空！`);
        return false;
      }
      const estAmt = toBig(item.estChangeAmt);
      if (estAmt.isNaN() || !estAmt.isFinite()) {
        ElMessage.error(`${rowLabel}：预估变更金额格式不正确！`);
        return false;
      }
      if (estAmt.isZero()) {
        ElMessage.error(`${rowLabel}：预估变更金额不能为0！`);
        return false;
      }
    }

    // 是否需签证：必填（false 表示“否”，属于合法值，不能用 falsy 判断）
    if (
      submit &&
      (item.needVisa === null || item.needVisa === undefined || item.needVisa === "")
    ) {
      ElMessage.error(`${rowLabel}：是否需签证不能为空！`);
      return false;
    }

    // 无效成本金额：不能为负；大于 0 时必须填写无效成本原因
    if (submit) {
      const wasteAmt = toBig(item.wasteCostAmt);
      if (wasteAmt.isNaN() || !wasteAmt.isFinite()) {
        ElMessage.error(`${rowLabel}：无效成本金额格式不正确！`);
        return false;
      }
      if (wasteAmt.lt(0)) {
        ElMessage.error(`${rowLabel}：无效成本金额不能小于0！`);
        return false;
      }
      if (wasteAmt.gt(0) && !item.wasteCostReasonId) {
        ElMessage.error(`${rowLabel}：无效成本不为0时，请填写无效成本原因！`);
        return false;
      }
    }
  }
  return true;
};

// 归档（测试环境超管专用）
const { handleArchiving } = useBillArchive({
  bizItemCode: formType.CON_CHANGE,
  billData,
  formData,
  isAdd,
  onSuccess: loadDetail,
});

// ==================== 提交参数构建 ====================
const buildSubmitParams = () => {
  return {
    bill: {
      ...billData.value,
      id: billData.value.id || undefined,
      bizTitle: formData.value.bizTitle,
      bizItemCode: formType.CON_CHANGE,
      segId: formData.value.segId,
      segName: formData.value.segName,
      segNo: formData.value.segNo,
      projId: formData.value.projId,
      compId: formData.value.compId,
      compName: formData.value.compName,
      flowId: formData.value.flowId,
      conId: conId.value,
    },
    change: {
      id: formData.value.id,
      conBillId: formData.value.conBillId,
      status: formData.value.status,
      changeName: formData.value.changeName,
      changeType: formData.value.changeType,
      changeReasonId: formData.value.changeReasonId,
      changeReasonDesc: formData.value.changeReasonDesc,
      changeConent: formData.value.changeConent,
      changeAmt: totalChangeAmt.value,
      changeNo: formData.value.changeNo,
      busiDate: formData.value.changeBusiDate,
    },
    conlist: tableList.value.map((item: any) => ({
      ...item,
      estChangeAmt: roundToTwo(item.estChangeAmt),
      wasteCostAmt: roundToTwo(item.wasteCostAmt),
    })),
    annexList: tempFileList.value || [],
  };
};

// ==================== 顶部操作栏方法 ====================
const handleCancel = async () => {
  await confirmAction({
    message: "确定要作废吗？",
    successMessage: "作废成功",
    errorMessage: false,
    action: () =>
      changeOrderApi.voidChangeConlist({
        id: formData.value.id,
      }),
    onSuccess: () => {
      goBack();
    },
    onException: (error) => console.error("作废失败:", error),
  });
};

const handleViewProcess = async () => {
  if (!flowListData.value?.wfFlowId) {
    ElMessage.warning("暂无流程信息");
    return;
  }
  await openApproval(flowListData.value.wfFlowId, {
    errorLabel: "查看流程失败",
  });
};

const handleDelete = async () => {
  await confirmAction({
    message: "确定要删除吗？",
    successMessage: "删除成功",
    errorMessage: false,
    action: () => changeOrderApi.delChangeConlist(formData.value.id),
    onSuccess: () => {
      goBack();
    },
    onException: (error) => console.error("删除失败:", error),
  });
};

const handleSave = async () => {
  if (submitLoading.value) return
  submitLoading.value = true;
  try {
    await formRef.value.validateField(["bizTitle", "changeName"]);
    // 校验各个明细表
    if (!(await validateConListable(false))) return;

    const params = buildSubmitParams();
    const res = await changeOrderApi.saveChangeCon(params);
    if (res.code === 200 && res.data) {
      formData.value.id = res.data;
      changeId.value = formData.value.id;
      ElMessage.success("保存成功");
      await loadDetail();
    }
  } catch (error) {
    focusFirstError(error as Record<string, any>);
  } finally {
    submitLoading.value = false;
  }
};

const handleSubmit = async () => {
  if (submitLoading.value) return
  submitLoading.value = true;
  try {
    await formRef.value.validate();
    // 校验各个明细表
    if (!(await validateConListable(true))) return;

    const params = buildSubmitParams();
    if (skipOaSubmit.value) {
      const saveRes = await changeOrderApi.saveChangeCon(params);
      if (saveRes.code === 200 && saveRes.data) {
        formData.value.id = saveRes.data;
        changeId.value = formData.value.id;
        ElMessage.success("保存成功（测试环境不提交OA）");
        await loadDetail();
      }
      return;
    }
    const res = await changeOrderApi.submitChangeCon(params);
    if (res.code === 200) {
      ElMessage.success("提交成功,已发起审批！");
      // 生成OA审批页面重定向地址
      await openApproval(res.data, { delay: 800, rethrow: true });
      // 提交成功后，关闭当前页面，跳转到单据列表页面
      goBack();
    }
  } catch (error) {
    focusFirstError(error as Record<string, any>);
  } finally {
    submitLoading.value = false;
  }
};

// ==================== 初始化与生命周期 ====================
const initData = async () => {
  await initOptions();

  if (isAdd.value) {
    formData.value = initFormData();
    await generateChangeNo();

    if (isCrossContract.value) {
      // ===== 跨合同入口 =====
    } else {
      // ===== 合同入口 =====
      formData.value.projId = props.projId;
      if (formData.value.projId) {
        await changeProject(formData.value.projId);
      }
      setTimeout(() => formRef.value?.clearValidate(), 0);

      addLinkCon();
      if (tableList.value.length > 0 && props.conId) {
        await getConMainData(props.conId);
      }
    }
  } else if (isEdit.value || isDetail.value) {
    changeId.value = props.changeId;
    await loadDetail();
  }
};

onMounted(() => {
  initData();
});

// 暴露方法给父组件
defineExpose({
  initData,
  formData,
});
</script>

<style scoped lang="scss">
@use "mixins" as *;

.basic-form-content {
  height: 100%;
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
  border-radius: 8px;
  overflow: hidden;
}

/* ============ 表单滚动区 ============ */
.form-scroll-area {
  @include form-scroll-area;
  padding: 16px 15px;
}

.adapt-form {
  width: 100%;
  margin: 0 auto;

  :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  :deep(.el-form-item__label) {
    font-size: 13px;
    color: #4e5969;
    line-height: 32px;
    padding-right: 12px;
  }

  :deep(.el-input__wrapper),
  :deep(.el-textarea__inner),
  :deep(.el-select__wrapper) {
    border-radius: 4px;
    transition: all 0.2s;
  }

  /* 金额字段 ¥ 前缀 */
  .is-money :deep(.el-input__wrapper) {
    padding-left: 24px;
    position: relative;

    &::before {
      content: "¥";
      position: absolute;
      left: 10px;
      top: 50%;
      transform: translateY(-50%);
      color: #86909c;
      font-size: 13px;
      pointer-events: none;
      z-index: 1;
    }
  }
}

/* 滚动条美化 */
.form-scroll-area::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.form-scroll-area::-webkit-scrollbar-thumb {
  background: #c0c4cc;
  border-radius: 4px;
}

.form-scroll-area::-webkit-scrollbar-thumb:hover {
  background: #909399;
}

.form-scroll-area::-webkit-scrollbar-track {
  background: transparent;
}

.actionBar-buttons {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;

  .bar-title {
    font-size: 14px;
    color: #4e5969;
    font-weight: 500;
  }
}
</style>
