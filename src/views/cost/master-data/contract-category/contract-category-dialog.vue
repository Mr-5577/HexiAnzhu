<!-- 新增/编辑 合同类型 -->
<template>
  <base-modal v-model="visible" :title="dialogTitle" width="900px" :top="'15vh'" :confirm-loading="submitLoading"
    @confirm="handleSubmit" @cancel="handleClose">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="136px" class="conType-form">
      <el-row :gutter="24">
        <el-col :span="12">
          <el-form-item prop="conTypeName" label="分类名称" required>
            <el-input v-model="formData.conTypeName" placeholder="请输入分类名称" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="conTypeCode" label="分类编码" required>
            <el-input v-model="formData.conTypeCode" placeholder="请输入分类编码" />
            <!-- <div class="form-tip">建议字母、数字、.和下划线，且必须以字母开头</div> -->
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="conTypePrefix" label="分类简码" required>
            <el-input v-model="formData.conTypePrefix" placeholder="请输入分类简码" />
            <!-- <div class="form-tip">建议字母、数字、.和下划线，且必须以字母开头</div> -->
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="busiTypeId" label="业务分类" required>
            <el-select v-model="formData.busiTypeId" placeholder="请选择" clearable style="width: 100%">
              <el-option v-for="item in conBusiTypeList" :key="item.id" :label="item.dicLabel" :value="item.id" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="segIds" label="业务归属" required>
            <SegSelector v-model="formData.segIds" :width="'100%'" :isAuth="false" :multiple="true" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="busiSpecId" label="生产专业" required>
            <el-select v-model="formData.busiSpecId" placeholder="请选择" clearable style="width: 100%">
              <el-option v-for="item in busiSpecIdEnum" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="purLeadDept" label="招采主导部门" required>
            <el-select v-model="formData.purLeadDept" placeholder="请选择" clearable style="width: 100%">
              <el-option v-for="item in purLeadDeptEnum" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="isYfkCostProdVal" label="预付款是否占产值" required>
            <el-radio-group v-model="formData.isYfkCostProdVal">
              <el-radio :value="true">占产值</el-radio>
              <el-radio :value="false">不占产值</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="isEnabled" label="是否启用" required>
            <el-radio-group v-model="formData.isEnabled">
              <el-radio :value="true">启用</el-radio>
              <el-radio :value="false">停用</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="sort" label="排序" required>
            <el-input-number v-model="formData.sort" :min="0" :max="9999" controls-position="right"
              placeholder="数字越小越靠前" style="width: 100%" />
          </el-form-item>
        </el-col>
        <!-- <el-col :span="12">
          <el-form-item prop="isNeedOutValue" label="是否报产值">
            <el-radio-group v-model="formData.isNeedOutValue">
              <el-radio :value="true">是</el-radio>
              <el-radio :value="false">否</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col> -->
        <el-col :span="24">
          <el-form-item prop="remark" label="备注">
            <el-input v-model="formData.remark" type="textarea" :rows="3" maxlength="200" show-word-limit
              placeholder="请输入备注" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
  </base-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { ElMessage, type FormInstance, type FormRules } from "element-plus";
import type {
  ContractType,
  ContractTypeSaveParams,
} from "@/types/cost/master-data/contract-category-type";
import { conTypeApi } from "@/api/cost/master-data/contract-category-api";
import { useDict } from "@/composables/use-dict";
import { dictMapping } from "@/utils/dict-mapping";
import { busiSpecIdEnum, purLeadDeptEnum } from "@/constants/master-data/enums";
import SegSelector from "@/components/business/seg-selector.vue";

const props = defineProps<{
  modelValue: boolean;
  editData?: ContractType | null;
  parentId?: number;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  success: [];
}>();

const visible = ref(props.modelValue);
const formRef = ref<FormInstance>();
const submitLoading = ref(false);

const conBusiTypeList = computed(() => getDictList(dictMapping.conBusiType));

const isEditMode = computed(() => !!props.editData?.id);
const dialogTitle = computed(() =>
  isEditMode.value ? "编辑合同类别" : "新增合同类别",
);

const formData = ref<ContractTypeSaveParams>({
  pid: 0,
  conTypeCode: "",
  conTypePrefix: "",
  conTypeName: "",
  purLeadDept: undefined,
  busiSpecId: undefined,
  busiTypeId: undefined,
  majorId: undefined,
  isNeedOutValue: false,
  isYfkCostProdVal: false,
  segIds: [],
  isEnabled: true,
  sort: 999,
  remark: "",
});
const validateCode = (_rule: any, value: string, callback: any) => {
  if (!value) {
    callback(new Error("请输入类别编码"));
  } else if (!/^[A-Za-z][A-Za-z0-9_.]*$/i.test(value)) {
    callback(new Error("字典编码只能包含字母、数字、.和下划线，且必须以字母开头"));
  } else {
    callback();
  }
};

const formRules: FormRules = {
  conTypeName: [{ required: true, message: "请输入类别名称", trigger: "blur" }],
  conTypeCode: [
    { required: true, message: "请输入类别编码", trigger: "blur" },
    // { validator: validateCode, trigger: ["blur", "change"] },
  ],
  conTypePrefix: [{ required: true, message: "请输入简码", trigger: "blur" }],
  busiTypeId: [{ required: true, message: "请选择业务类型", trigger: "change" }],
  segIds: [{ required: true, message: "请选择业务归属", trigger: "change" }],
  busiSpecId: [{ required: true, message: "请选择生产专业", trigger: "change" }],
  purLeadDept: [{ required: true, message: "请选择招采主导部门", trigger: "change" }],
  isYfkCostProdVal: [{ required: true, message: "请选择", trigger: "change" }],
  isEnabled: [{ required: true, message: "请选择", trigger: "change" }],
  sort: [{ required: true, message: "请输入排序", trigger: "blur" }],
};
const toNumArray = (str?: string) => str ? str.split(",").filter(Boolean).map(Number) : [];

// 数据字典
const { getDictList, loadDicts } = useDict([
  dictMapping.conBusiType, // 合同所属业务类型
]);

watch(
  () => props.modelValue,
  async (val) => {
    visible.value = val;
    if (val) {
      await loadDicts();
      // 编辑
      if (isEditMode.value && props.editData) {
        formData.value = {
          id: props.editData.id,
          pid: props.editData.pid,
          conTypeCode: props.editData.conTypeCode,
          conTypePrefix: props.editData.conTypePrefix || undefined,
          purLeadDept: props.editData.purLeadDept || undefined,
          busiSpecId: props.editData.busiSpecId || undefined,
          busiTypeId: props.editData.busiTypeId || undefined,
          conTypeName: props.editData.conTypeName,
          majorId: props.editData.majorId,
          isNeedOutValue: props.editData.isNeedOutValue,
          isYfkCostProdVal: props.editData.isYfkCostProdVal ?? false,
          isEnabled: props.editData.isEnabled,
          sort: props.editData.sort,
          remark: props.editData.remark || "",
          segIds: toNumArray(props.editData.segIds),
        };
      } else {
        // 新增
        formData.value = {
          pid: props.parentId || 0,
          conTypeCode: "",
          conTypePrefix: "",
          conTypeName: "",
          purLeadDept: undefined,
          busiSpecId: undefined,
          busiTypeId: undefined,
          majorId: null,
          isNeedOutValue: false,
          isYfkCostProdVal: false,
          segIds: [],
          isEnabled: true,
          sort: 999,
          remark: "",
        };
      }
    }
  },
);

watch(visible, (val) => emit("update:modelValue", val));

const handleClose = () => {
  visible.value = false;
};

const handleSubmit = async () => {
  console.log(formData.value);
  try {
    await formRef.value?.validate();
  } catch {
    return;   // 校验失败，Element 已高亮，直接返回
  }
  try {
    submitLoading.value = true;
    const submitData = {
      ...formData.value,
      segIds: formData.value.segIds?.length
        ? formData.value.segIds.join(",")
        : "",
    };
    let res;
    if (isEditMode.value) {
      res = await conTypeApi.editConType(submitData);
    } else {
      res = await conTypeApi.addConType(submitData);
    }
    ElMessage.success(dialogTitle.value + "成功");
    visible.value = false;
    emit("success");
  } finally {
    submitLoading.value = false;
  }
};
</script>
<style lang="scss" scoped>
.conType-form {
  padding: 0 20px;
  box-sizing: border-box;
}

.form-tip {
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
  margin-top: 4px;
}
</style>
