<!-- 供应商入库审批 -->
<template>
  <div class="basic-form-content">
    <BillHeader
      :title="'供应商入库审批'"
      :contract-no="billData.bizNo || ''"
      :submitter="formData.userName || ''"
      :submit-time="formData.createDate || ''"
      :status="billData.status"
      :show-status="true"
      :button-loading="submitLoading"
      :save-disabled="!!billData.status"
      :submit-disabled="!!billData.status"
      :delete-disabled="!!billData.status"
      :void-disabled="!!billData.status"
      :view-disabled="false"
      @save="handleSave"
      @submit="handleSubmit"
      @delete="handleDelete"
      @void="handleCancel"
      @viewFlow="handleViewProcess"
    >
    </BillHeader>
    <div class="form-scroll-area">
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="110px"
        class="adapt-form"
      >
        <BillInfo v-model="formData" :status="billData?.status || 0" :disabled="!!billData?.status"
          @project-change="changeProject" />

        <div class="item-card">
          <div class="section-title">准入单位名单</div>
          <editable-table
            ref="payWayTableRef"
            :row-key="'uuid'"
            :height="'300px'"
            v-model="tableList"
            :columns="tableColumns"
            :pagination="false"
            :highlight-current-row="false"
            :show-summary="false"
            :compactEmpty="true"
            :editable="true"
          >
            <!-- 自定义考察报告列 -->
            <template #inspectAnnexName="{ row, column, index, update }">
              <div class="inspect-cell">
                <!-- 有附件显示链接 -->
                <el-link
                  v-if="row.inspectAnnexId"
                  type="primary"
                  :underline="'hover'"
                  @click="handleViewAnnex(row)"
                >
                  {{ row.inspectAnnexName }}
                </el-link>
                <!-- 无附件显示占位 -->
                <span v-else style="color: #999; font-size: 12px"> - </span>
              </div>
            </template>
            <template #actions="{ row }">
              <div class="actions-btn">
                <el-button link type="primary" @click="openUploadForRow(row)">
                  上传考察报告
                </el-button>
              </div>
            </template>
          </editable-table>
          <!-- 放在表格外面的上传组件（隐藏） -->
          <Teleport to="body">
            <div style="display: none" @click.stop @mousedown.stop>
              <base-upload
                ref="reportUploadRef"
                key="invoice"
                v-model:file-list="tempFileList"
                :limit="1"
                :multiple="false"
                :showIcon="true"
                :showTip="false"
                button-text="选择文件"
                size="default"
                button-type="primary"
                @success="handleUploadSuccess"
              />
            </div>
          </Teleport>
        </div>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, useTemplateRef, nextTick } from "vue";
import {
  ElMessage,
  ElMessageBox,
  type FormInstance,
  type FormRules,
} from "element-plus";
import { useRouter, useRoute } from "vue-router";
import { useUserStore } from "@/stores/user-store";
import BaseUpload from "@/components/base/base-upload.vue";
import EditableTable from "@/components/base/editable-table.vue";
import { EditableColumn } from "@/components/base/editable-table.vue";
import { supplierApi } from "@/api/cost/supplier/supplier-ledger-api";
import { dateUtil } from "@/utils/date-util";
import { commonApi } from "@/api/cost/common-api";
import { useTagsStore } from "@/stores/tags-store";
import { supTypeApi } from "@/api/cost/master-data/supplier-category-api";
import { buildTree } from "@/utils/tree";
import { buildFileUrl } from "@/utils/file-path-util";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";

defineOptions({ name: "supplier-inspection-edit" });

const emit = defineEmits<{
  (e: "success", data: any): void;
  (e: "cancel"): void;
}>();

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const tagsStore = useTagsStore();

// 使用 useTemplateRef 获取模板引用
const reportUploadRef = useTemplateRef("reportUploadRef");

const initFormData = () => ({
  bizTitle: "", // 流程标题

  segId: undefined, // 板块ID
  segName: "", // 板块名称
  segNo: "", // 板块编码
  oaSegId: undefined, // OA板块ID

  mguId: undefined, // 分部ID
  mguName: "", // 分部名称
  oaMguId: undefined, // OA分部ID

  deptId: undefined, // 部门ID
  deptName: "", // 部门名称
  oaDeptId: undefined, // OA部门ID

  projId: undefined, // 项目ID
  projName: "", // 项目名称
  oaProjId: undefined, // OA项目ID

  compId: undefined, // 公司ID
  compName: "", // 公司名称
  oaCompId: undefined, // OA公司ID

  userName: "", // 提交人
  createDate: "", // 提交时间
});
// 表单数据
const formData = ref(initFormData());
const billData = ref({
  id: null,
  bizItemCode: "",
  bizNo: "",
  bizTitle: "",
  status: 0,
}); // 单据数据
const flowBaseData = ref(null); // 流程基础数据
const flowListData = ref({
  bizItemCode: "", // 业务编码
  bizNo: "", // 业务单号
  deptId: null, // 部门ID
  segId: null, // 板块ID
  wfFlowId: null, // 流程ID
  wfStatus: 0, // 审批状态；0=草稿，10=审批中，40=已审批，80=作废，99=其他
  wfTitle: "", // 流程标题
}); // 流程ID数据
const suppliersData = ref(null); // 关联的供应商数据
const saveLoading = ref(false);
const submitLoading = ref(false);
const formRef = ref<FormInstance>();
const tempFileList = ref([]);
const currentUploadRow = ref(null);
const supplierTypeList = ref([]);

// 表单校验规则
const formRules: FormRules = {
  bizTitle: [{ required: true, message: "请输入标题", trigger: "change" }],
  segId: [{ required: true, message: "请选择业务板块", trigger: "change" }],
  projId: [{ required: true, message: "请选择项目", trigger: "change" }],
  compId: [{ required: true, message: "请选择公司", trigger: "change" }],
};

const tableList = ref([]);
const tableColumns = computed<EditableColumn[]>(() => {
  const isEditable = billData.value?.status === 0;
  let baseColumns: EditableColumn[] = [
    { type: "index", label: "序号", width: 60, editable: false },
    {
      prop: "supName",
      label: "供应商名称",
      editable: false,
      width: 200,
    },
    {
      prop: "supTypeName",
      label: "主要服务类别",
      editable: false,
      width: 150,
    },
    {
      prop: "registeredAmount",
      label: "注册资金(万)",
      editable: false,
      width: 150,
    },
    {
      prop: "legalPerson",
      label: "联系人",
      editable: false,
      width: 150,
    },
    {
      prop: "legalPhone",
      label: "联系电话",
      editable: false,
      width: 150,
    },
    {
      prop: "isInspect",
      label: "是否考察",
      editable: isEditable,
      editType: "select",
      showOverflowTooltip: false,
      optionLabelField: "label",
      optionValueField: "value",
      width: 100,
      options: [
        { label: "是", value: true },
        { label: "否", value: false },
      ],
      // 不可编辑时显示文本
      formatter: (row: any) => {
        if (!isEditable) {
          return row.isInspect ? "是" : "否";
        }
        return undefined;
      },
    },
    {
      slot: "inspectAnnexName",
      label: "考察报告",
      // editable: false,
      showOverflowTooltip: false,
    },
    {
      prop: "remark",
      label: "备注",
      editable: isEditable,
      editType: "input",
      showOverflowTooltip: false,
    },
  ];
  if (isEditable) {
    baseColumns.push({
      label: "操作",
      width: 150,
      slot: "actions",
      fixed: "right",
    });
  }
  return baseColumns;
});

// 选择项目
const changeProject = async (value: number) => {
  console.log("changeProject", value);
};

// 表单、列表校验
const validateSupplierData = () => {
  if (!tableList.value.length) {
    ElMessage.error("请选择供应商");
    return false;
  }
  // 检查考察报告
  const invalidRows = tableList.value.filter(
    (row: any) => row.isInspect && !row.inspectAnnexId,
  );
  if (invalidRows.length > 0) {
    const names = invalidRows.map((row: any) => row.supName).join("、");
    ElMessage.error(`以下供应商未上传考察报告：${names}`);
    return false;
  }
  return true;
};
// 提取保存供应商逻辑
const saveSuppliers = async () => {
  const savePromises = tableList.value.map((item) =>
    supplierApi.editSupplier({
      ...item,
      isInspect: item.isInspect ? 1 : 0,
    }),
  );
  await Promise.all(savePromises);
};

// 保存
const handleSave = async () => {
  if (!formRef.value) return;
  try {
    await formRef.value.validate();
    if (!validateSupplierData()) return;
    saveLoading.value = true;
    // 保存单据
    const params = {
      bill: {
        ...billData.value,
        bizTitle: formData.value.bizTitle, // 标题
        segId: formData.value.segId, // 板块ID
        projId: formData.value.projId, // 项目ID
        compId: formData.value.compId, // 公司ID
        compName: formData.value.compName, // 公司名称
      },
      suppliers: tableList.value || [],
    };
    await supplierApi.saveSupBill(params);

    // 批量保存供应商
    await saveSuppliers();
    ElMessage.success("保存成功！");
  } catch (error) {
  } finally {
    saveLoading.value = false;
  }
};
// 提交表单
const handleSubmit = async () => {
  console.log("提交表单", formData.value);
  try {
    await formRef.value.validate();
    if (!validateSupplierData()) return;
    submitLoading.value = true;
    // 批量保存供应商
    await saveSuppliers();

    const params = {
      bill: {
        ...billData.value,
        bizTitle: formData.value.bizTitle, // 标题
        segId: formData.value.segId, // 板块ID
        projId: formData.value.projId, // 
        compId: formData.value.compId, // 公司ID
        compName: formData.value.compName, // 公司名称
      },
      suppliers: tableList.value || [],
    };
    const submitRes = await supplierApi.submitSupBill(params);
    if (submitRes.code === 200 && submitRes.data) {
      ElMessage.success("提交成功,已发起审批！");
      // 生成OA审批页面重定向地址
      const redirectRes = await commonApi.generateRedirectUrl({
        oaRequestId: submitRes.data,
      });
      // 提交成功后，关闭当前页面，跳转到单据列表页面
      tagsStore.closeTagByPath("/supplier/inspection/edit");
      router.go(-1); // 返回上个页面
      if (redirectRes.code === 200 && redirectRes.data) {
        // 打开OA审批页面
        setTimeout(() => {
          window.open(redirectRes.data, "_blank");
        }, 800);
      }
    }
  } catch (error) {
  } finally {
    submitLoading.value = false;
  }
};
// 删除
const handleDelete = () => {
  ElMessageBox.confirm(`确定要删除供应商单据吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  })
    .then(async () => {
      try {
        const res = await supplierApi.delSupBill({ billId: billData.value.id });
        if (res.code === 200) {
          ElMessage.success("删除成功");
          // 关闭当前页面，跳转到单据列表页面
          tagsStore.closeTagByPath("/supplier/inspection/edit");
          router.go(-1);
        }
      } catch (error) {
        console.error("删除失败", error);
      }
    })
    .catch(() => {});
};
// 作废
const handleCancel = () => {
  ElMessageBox.confirm(`确定要作废供应商单据吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  })
    .then(async () => {
      try {
        const res = await supplierApi.voidSupBill({
          billId: billData.value.id,
        });
        if (res.code === 200) {
          ElMessage.success("作废成功");
          // 关闭当前页面，跳转到单据列表页面
          tagsStore.closeTagByPath("/supplier/inspection/edit");
          router.go(-1); // 返回上个页面
        }
      } catch (error) {
        console.error("删除失败", error);
      }
    })
    .catch(() => {});
};
// 查看流程
const handleViewProcess = async () => {
  console.log("查看流程");
  if (!flowListData.value.wfFlowId) {
    ElMessage.warning("暂无流程数据");
    return;
  }
  // 生成OA审批页面重定向地址
  try {
    const redirectRes = await commonApi.generateRedirectUrl({
      oaRequestId: flowListData.value.wfFlowId,
    });
    if (redirectRes.code === 200 && redirectRes.data) {
      // 打开OA审批页面
      window.open(redirectRes.data, "_blank");
    }
  } catch (error) {}
};
// 查看附件 - 在新标签页打开
const handleViewAnnex = async (row: any) => {
  if (!row.inspectAnnexId) {
    ElMessage.warning("该附件不存在");
    return;
  }
  try {
    // 如果附件ID存在，通过接口获取附件URL
    const res = await commonApi.getFileList({ annexId: row.inspectAnnexId });
    if (res.code === 200 && res.data && res.data.length > 0) {
      const file = res.data[0];
      const fileUrl = file.annexPath;
      if (fileUrl) {
        const url = buildFileUrl(fileUrl);
        // 直接在新窗口打开
        window.open(url, "_blank");
      } else {
        ElMessage.error("无法获取附件地址");
      }
    } else {
      ElMessage.error("附件不存在");
    }
  } catch (error) {
    ElMessage.error("查看附件失败，请稍后重试");
  }
};
const openUploadForRow = (row: any) => {
  currentUploadRow.value = row;
  tempFileList.value = [];
  nextTick(() => {
    reportUploadRef.value?.triggerFileSelect();
  });
};
const updateRow = (rowIndex: number, data: any) => {
  Object.assign(tableList.value[rowIndex], data);
  tableList.value = [...tableList.value];
};

const handleUploadSuccess = (file: any) => {
  tempFileList.value = [file];
  if (currentUploadRow.value) {
    const annexId = file.id;
    const annexName = file.annexName || file.name;

    currentUploadRow.value.inspectAnnexId = annexId;
    currentUploadRow.value.inspectAnnexName = annexName;

    const currIndex = tableList.value.findIndex(
      (item) => item.id == currentUploadRow.value.id,
    );
    if (currIndex === -1) {
      currentUploadRow.value = null;
      return;
    }
    updateRow(currIndex, {
      inspectAnnexId: annexId,
      inspectAnnexName: annexName,
    });
  }
};

// 初始化所有下拉选项
const initOptions = async () => {
  await Promise.all([
    getSupplierTypeList(),
  ]);
};

const initData = async () => {
  await initOptions();
  formData.value = initFormData();
  formData.value.userName = userStore.userInfo?.empName;
  formData.value.createDate = dateUtil().format("YYYY-MM-DD");
};
// 获取供应商类别数据
const getSupplierTypeList = async () => {
  const res = await supTypeApi.getSupTypeList({ supTypeName: "" });
  if (res.code === 200) {
    supplierTypeList.value = buildTree(res.data || []);
  }
};
// 处理路由参数
const handleRouteParams = async () => {
  const { supBillId } = route.query;
  // 从单据跳转过来
  if (supBillId) {
    // 查询供应商单据详情
    const detailRes = await supplierApi.getSupBillInfo({
      billId: Number(supBillId),
    });
    if (detailRes.code === 200) {
      const { bill, flowBase, suppliers, flowList } = detailRes.data;
      billData.value = { ...billData.value, ...bill };
      flowBaseData.value = { ...flowBaseData.value, ...flowBase };
      flowListData.value = { ...flowListData.value, ...flowList };
      formData.value = {
        ...formData.value,
        ...flowBase,
        createDate: bill.createDate,
        bizTitle: bill.bizTitle,
      };
      console.log("formData.value", formData.value);
      // 循环列表，获取附件信息
      for (const item of suppliers) {
        // 如果有附件ID，请求附件信息
        if (item.inspectAnnexId != null && item.inspectAnnexId !== 0) {
          try {
            const annexRes = await commonApi.getFileList({
              annexId: item.inspectAnnexId,
            });
            if (annexRes.code === 200 && annexRes.data) {
              // 将附件名称保存到当前数据中
              const file = annexRes.data[0];
              item.inspectAnnexName = file?.annexName || "";
            }
          } catch (error) {
            item.inspectAnnexName = ""; // 失败时置空
          }
        }
      }
      suppliersData.value = suppliers;
      tableList.value = suppliers; // 列表
    }
  }
};

onMounted(async () => {
  await initData();
  handleRouteParams();
});
</script>

<style scoped lang="scss">
.basic-form-content {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: #f8fafc;
  border-radius: 8px;
  overflow: hidden;
  padding: 0;
}

.form-scroll-area {
  flex: 1;
  overflow-y: auto;
  padding: 15px 15px 30px;
  box-sizing: border-box;
}

.adapt-form {
  width: 100%;
  margin: 0 auto;

  .item-card {
    background: #ffffff;
    border-radius: 8px;
    padding: 15px 15px;
    margin-bottom: 10px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
    transition:
      box-shadow 0.3s ease,
      transform 0.2s ease;

    &:hover {
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    }

    &:last-child {
      margin-bottom: 0;
    }
  }
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #1d2129;
  padding: 0 0 12px 14px;
  position: relative;

  &::before {
    content: "";
    width: 4px;
    height: 18px;
    background: linear-gradient(180deg, #409eff, #66b1ff);
    border-radius: 2px;
    position: absolute;
    left: 0;
    top: 4px;
  }
}
</style>
