<!-- 成本科目 新增/编辑弹窗 -->
<template>
  <base-modal v-model="dialogVisible" :title="dialogTitle" width="800px" :top="'15vh'" :confirm-loading="submitLoading"
    @confirm="handleSubmit" @close="handleClose">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px" label-position="right"
      style="padding: 12px 12px;">
      <el-row :gutter="24">

        <!-- 所属父级 -->
        <el-col :span="12">
          <el-form-item prop="pid" label="所属父级">
            <template v-if="isParentSelectDisabled">
              <el-input v-model="parentLabel" disabled style="width: 100%" />
              <input type="hidden" :value="formData.pid" />
            </template>
            <template v-else>
              <el-tree-select v-model="formData.pid" :data="parentOptions" :props="treeSelectProps"
                :check-strictly="true" placeholder="请选择父级成本科目" :clearable="false" style="width: 100%" />
            </template>
          </el-form-item>
        </el-col>

        <!-- 编号 -->
        <el-col :span="12">
          <el-form-item prop="subCode" label="科目编号" required>
            <el-input v-model="formData.subCode" placeholder="请输入科目编号" clearable style="width: 100%" />
            <div class="form-tip">仅支持英文、数字、点号 .</div>
          </el-form-item>
        </el-col>

        <!-- 名称 -->
        <el-col :span="12">
          <el-form-item prop="subName" label="科目名称" required>
            <el-input v-model="formData.subName" placeholder="请输入科目名称" clearable style="width: 100%" />
          </el-form-item>
        </el-col>

        <!-- 层级 -->
        <el-col :span="12">
          <el-form-item prop="subLevel" label="层级" required>
            <el-input-number v-model="formData.subLevel" :min="1" :max="10" controls-position="right"
              placeholder="请输入层级" style="width: 100%" disabled />
          </el-form-item>
        </el-col>

        <!-- 管控方式 -->
        <el-col :span="12">
          <el-form-item prop="ctrlMode" label="管控方式" required>
            <BaseEnumSelect v-model="formData.ctrlMode" :options="ctrlModeEnum" placeholder="请选择管控方式" :width="'100%'" />
          </el-form-item>
        </el-col>

        <!-- 分摊规则 -->
        <el-col :span="12">
          <el-form-item prop="allocRule" label="分摊规则" required>
            <BaseEnumSelect v-model="formData.allocRule" :options="allocRuleEnum" placeholder="请选择分摊规则"
              :width="'100%'" />
          </el-form-item>
        </el-col>

        <!-- 业务归属 -->
        <el-col :span="12">
          <el-form-item prop="segId" label="业务归属" required>
            <SegSelector v-model="formData.segId" :width="'100%'" :isAuth="true" @change="handleSeg" />
          </el-form-item>
        </el-col>

        <!-- 财务科目 -->
        <el-col :span="12">
          <el-form-item label="财务科目" prop="finaSubId" required>
            <BaseEnumCascader v-model="formData.finaSubId" :options="finaSubOptions" value-key="id" label-key="subName"
              children-key="children" :multiple="false" filterable clearable placeholder="请选择财务科目" width="100%"
              @change="handleFinaSubChange" />
          </el-form-item>
        </el-col>

        <el-col :span="12">
          <el-form-item label="财务科目编码" prop="finaSubCode">
            <el-input v-model="formData.finaSubCode" placeholder="" disabled style="width: 100%" />
          </el-form-item>
        </el-col>

        <!-- 是否启用 -->
        <el-col :span="12">
          <el-form-item prop="isEnabled" label="是否启用">
            <el-radio-group v-model="formData.isEnabled">
              <el-radio :value="true">启用</el-radio>
              <el-radio :value="false">停用</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>

        <!-- 说明 -->
        <el-col :span="24">
          <el-form-item prop="remark" label="说明">
            <el-input v-model="formData.remark" type="textarea" placeholder="请输入说明" :rows="3" maxlength="500"
              show-word-limit />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
  </base-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { ElMessage, type FormInstance, type FormRules } from "element-plus";
import BaseModal from "@/components/base/base-modal.vue";
import type {
  CostCategoryBase,
  CostCategoryBaseSaveParams,
  CostCategoryBaseNode,
} from "@/types/cost/master-data/cost-category-type";
import { costCategoryApi } from "@/api/cost/master-data/cost-category-api";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import { allocRuleEnum, ctrlModeEnum } from "@/constants/master-data/enums";
import SegSelector from "@/components/business/seg-selector.vue";
import BaseEnumCascader from "@/components/base/base-enum-cascader.vue";
import { buildTree } from "@/utils/tree";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";

// Props
interface Props {
  modelValue: boolean;
  editData?: CostCategoryBase | null;
  parentId?: number | null;
  treeData?: CostCategoryBaseNode[];
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  editData: null,
  parentId: null,
  treeData: () => [],
});

// Emits
const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  success: [];
}>();

const dialogVisible = ref(props.modelValue);
const formRef = ref<FormInstance>();
const submitLoading = ref(false);
const finaSubFlatList = ref([]); // 财务科目平铺数据，用于反查编码
const finaSubOptions = ref([]); // 财务科目选项
// 树形选择器配置
const treeSelectProps = {
  children: "children",
  label: "subName",
  value: "id",
};

// 是否为编辑模式
const isEditMode = computed(() => !!props.editData?.id);

const isParentSelectDisabled = computed(() => !isEditMode.value);

// 弹窗标题
const dialogTitle = computed(() => {
  if (isEditMode.value) return "编辑基础成本科目";
  if (props.parentId && props.parentId > 0) return "新增下级成本科目";
  return "新增基础成本科目";
});

// 表单数据
const formData = ref<CostCategoryBaseSaveParams>({
  pid: 0,
  subCode: "",
  subName: "",
  subLevel: 1,
  ctrlMode: null,
  remark: "",
  isEnabled: true,
  allocRule: null,
  segId: null,
  finaSubId: null, // 默认为 0
  finaSubCode: "",
});

// 父级显示文本
const parentLabel = computed(() => {
  if (formData.value.pid === 0) return "顶级";
  const parent = findNodeById(props.treeData, formData.value.pid);
  return parent ? `${parent.subName}` : "顶级";
});

// 父级选项（编辑时排除自身）
const parentOptions = computed(() => {
  const rootOption: CostCategoryBaseNode = {
    id: 0,
    pid: 0,
    subCode: "",
    subName: "顶级",
    subLevel: 0,
    remark: null,
    ctrlMode: null,
    isEnabled: true,
    allocRule: null,
    segId: null,
    createId: 0,
    createDate: "",
    operId: null,
    operDate: null,
    isDel: false,
    children: props.treeData,
  };

  if (isEditMode.value && formData.value.id) {
    const filteredTree = filterExcludeNode(props.treeData, formData.value.id);
    return [{ ...rootOption, children: filteredTree }];
    // return filteredTree;
  }
  return [rootOption];
});

// 递归过滤排除指定节点
const filterExcludeNode = (
  tree: CostCategoryBaseNode[],
  excludeId: number,
): CostCategoryBaseNode[] => {
  if (!Array.isArray(tree)) return [];
  return tree
    .filter((node) => node.id !== excludeId)
    .map((node) => ({
      ...node,
      children: node.children
        ? filterExcludeNode(node.children, excludeId)
        : [],
    }));
};

// 查找节点
const findNodeById = (
  tree: CostCategoryBaseNode[],
  id: number,
): CostCategoryBaseNode | null => {
  if (!Array.isArray(tree)) return null;
  for (const node of tree) {
    if (node.id === id) return node;
    if (node.children?.length) {
      const found = findNodeById(node.children, id);
      if (found) return found;
    }
  }
  return null;
};

// 查找父级层级
const findParentLevel = (
  tree: CostCategoryBaseNode[],
  targetId: number,
): number => {
  for (const node of tree) {
    if (node.id === targetId) return node.subLevel;
    if (node.children?.length) {
      const level = findParentLevel(node.children, targetId);
      if (level > 0) return level;
    }
  }
  return 0;
};

// 验证产品编号格式
const validateProdCode = (_rule: any, value: string, callback: any) => {
  if (!value) {
    callback(new Error("请输入产品编号"));
  } else if (!/^[A-Za-z0-9.]+$/i.test(value)) {
    callback(new Error("产品编号仅允许英文、数字和点号 ."));
  } else {
    callback();
  }
};

// 表单验证规则
const formRules: FormRules<CostCategoryBaseSaveParams> = {
  subCode: [
    { required: true, message: "请输入产品编号", trigger: "change" },
    { validator: validateProdCode, trigger: ["blur", "change"] },
  ],
  subName: [{ required: true, message: "请输入产品名称", trigger: "change" }],
  subLevel: [
    { required: true, message: "请输入产品层级", trigger: "change" },
    {
      type: "number",
      min: 1,
      max: 10,
      message: "层级范围 1-10",
      trigger: "change",
    },
  ],
  ctrlMode: [{ required: true, message: "请选择控制模式", trigger: "change" }],
  allocRule: [{ required: true, message: "请选择分摊规则", trigger: "change" }],
  segId: [
    { required: true, message: "请选择业务归属", trigger: "change" },
    {
      validator: (_rule, value, callback) => {
        if (value === null || value === undefined || value === "" || value === 0) {
          callback(new Error("请选择业务归属"));
        } else {
          callback();
        }
      },
      trigger: ["change", "blur"],
    },
  ],
  finaSubId: [
    { required: true, message: "请选择财务科目", trigger: "change" },
    {
      validator: (_rule, value, callback) => {
        if (value === null || value === undefined || value === "" || value === 0) {
          callback(new Error("请选择财务科目"));
        } else {
          callback();
        }
      },
      trigger: ["change", "blur"],
    },
  ]
};
// 切换业务归属
const handleSeg = (val: number) => {
  // 清空费用科目相关信息
  formData.value.finaSubId = null;
  formData.value.finaSubCode = '';
  finaSubFlatList.value = []
  finaSubOptions.value = []
  if (val) {
    getFinaSubjectListBySegId(val)
  }
}
// 获取业务板块下的费用科目
const getFinaSubjectListBySegId = async (segId: number) => {
  if (!segId) return;
  try {
    const res = await dictionaryApi.getFinaSubjectList({ segId: segId });
    if (res.code === 200) {
      const list = res.data || [];
      finaSubFlatList.value = list;
      finaSubOptions.value = buildTree(list);
    }
  } catch (error) {
    console.error("获取费用科目失败:", error);
  }
};
// 选择财务科目时回填科目编码
const handleFinaSubChange = (val: number) => {
  const item = finaSubFlatList.value.find((i) => i.id === val);
  formData.value.finaSubCode = item?.subCode || "";
};
// 关闭
const handleClose = () => {
  formRef.value?.clearValidate();
  dialogVisible.value = false;
};

// 提交
const handleSubmit = async () => {
  if (!formRef.value) return;

  // 层级上限验证
  if (formData.value.subLevel > 10) {
    ElMessage.warning("产品层级不能超过10级");
    return;
  }

  try {
    await formRef.value.validate();
    submitLoading.value = true;

    const submitData = {
      ...formData.value,
      finaSubId: formData.value.finaSubId || 0, // finaSubId 没选时默认传 0
    };
    let res;
    if (isEditMode.value) {
      res = await costCategoryApi.editCostSubjectBase(submitData);
    } else {
      res = await costCategoryApi.addCostSubjectBase(submitData);
    }
    if (res.code === 200) {
      ElMessage.success(isEditMode.value ? "修改成功" : "新增成功");
      emit("success");
      handleClose();
    } else {
      ElMessage.error(res.msg || "操作失败");
    }
  } catch (error) {
    console.log("表单验证失败", error);
    ElMessage.error(error?.message || "操作失败");
  } finally {
    submitLoading.value = false;
  }
};

const initData = async () => {
  finaSubFlatList.value = []
  finaSubOptions.value = []
  if (isEditMode.value && props.editData) {
    // 通过业务归属获取费用科目
    if (props.editData.segId) {
      await getFinaSubjectListBySegId(props.editData.segId)
    }
    // 编辑回填数据
    formData.value = {
      id: props.editData.id,
      pid: props.editData.pid,
      subCode: props.editData.subCode,
      subName: props.editData.subName,
      subLevel: props.editData.subLevel,
      ctrlMode: props.editData.ctrlMode,
      remark: props.editData.remark || "",
      isEnabled: props.editData.isEnabled,
      allocRule: props.editData.allocRule || null,
      segId: props.editData.segId || null,
      finaSubId: props.editData.finaSubId || null,
    };
    if (props.editData.finaSubId) {
      handleFinaSubChange(props.editData.finaSubId);
    }
  } else {
    // 新增
    const pid = props.parentId ?? 0;
    let subLevel = 1;
    if (pid > 0 && props.treeData?.length) {
      const parentLevel = findParentLevel(props.treeData, pid);
      subLevel = parentLevel + 1;
    }
    formData.value = {
      id: undefined,
      pid,
      subCode: "",
      subName: "",
      subLevel,
      ctrlMode: null,
      remark: "",
      isEnabled: true,
      allocRule: null,
      segId: null,
      finaSubId: null,
      finaSubCode: "",
    };
    formRef.value?.clearValidate();
  }
};
// 计算层级
const calculateLevel = (pid: number): number => {
  if (pid === 0) return 1;
  // 从树中查找父级
  const parent = findNodeById(props.treeData, pid);
  if (parent) {
    return parent.subLevel + 1;
  }
  return 1;
};
// 监听父级变化，自动计算层级（编辑和新增都适用）
watch(
  () => formData.value.pid,
  (newPid) => {
    if (newPid !== undefined && newPid !== null) {
      // 计算新层级
      formData.value.subLevel = calculateLevel(newPid);
    }
  },
  { immediate: true },
);

// 监听弹窗
watch(
  () => props.modelValue,
  async (val) => {
    dialogVisible.value = val;
    if (val) {
      initData();
    }
  },
);

watch(dialogVisible, (val) => {
  emit("update:modelValue", val);
});
</script>

<style lang="scss" scoped>
.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
  line-height: 1.4;
}

:deep(.el-input-number) {
  width: 100%;
}

:deep(.el-textarea__inner) {
  resize: none;
}
</style>
