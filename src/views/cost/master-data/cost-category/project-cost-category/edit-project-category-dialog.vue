<!-- 项目成本科目 编辑弹窗 -->
<template>
    <base-modal v-model="dialogVisible" title="编辑项目成本科目" width="700px" :top="'15vh'" :confirm-loading="submitLoading"
        @confirm="handleSubmit" @close="handleClose">
        <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px" label-position="right"
            style="padding: 12px 12px;">
            <el-row :gutter="24">
                <el-col :span="12">
                    <el-form-item prop="subName" label="科目名称">
                        <el-input v-model="formData.subName" placeholder="请输入科目名称" disabled style="width: 100%" />
                    </el-form-item>
                </el-col>
                <el-col :span="12">
                    <el-form-item prop="ctrlMode" label="管控方式">
                        <BaseEnumSelect v-model="formData.ctrlMode" :options="ctrlModeEnum" placeholder="请选择管控方式"
                            :width="'100%'" disabled />
                    </el-form-item>
                </el-col>
                <el-col :span="12">
                    <el-form-item prop="allocRule" label="分摊规则" required>
                        <BaseEnumSelect v-model="formData.allocRule" :options="allocRuleEnum" placeholder="请选择分摊规则"
                            :width="'100%'" />
                    </el-form-item>
                </el-col>
                <el-col :span="12">
                    <el-form-item prop="segId" label="业务归属" required>
                        <SegSelector v-model="formData.segId" :width="'100%'" :isAuth="true" @change="handleSeg" />
                    </el-form-item>
                </el-col>
                <el-col :span="12">
                    <el-form-item label="财务科目" prop="finaSubId" required>
                        <BaseEnumCascader v-model="formData.finaSubId" :options="finaSubOptions" value-key="id"
                            label-key="subName" children-key="children" :multiple="false" filterable clearable
                            placeholder="请选择财务科目" width="100%" />
                    </el-form-item>
                </el-col>
                <el-col :span="12">
                    <el-form-item prop="isEnabled" label="是否启用">
                        <!-- <el-radio-group v-model="formData.isEnabled">
                            <el-radio :value="true">启用</el-radio>
                            <el-radio :value="false">停用</el-radio>
                        </el-radio-group> -->
                        <el-tag :type="formData.isEnabled ? 'success' : 'danger'" size="small">
                            {{ formData.isEnabled ? "启用" : "禁用" }}
                        </el-tag>
                    </el-form-item>
                </el-col>
                <el-col :span="24">
                    <el-form-item prop="remark" label="说明">
                        <el-input v-model="formData.remark" type="textarea" placeholder="" :rows="3" maxlength="500"
                            show-word-limit disabled />
                    </el-form-item>
                </el-col>
            </el-row>
        </el-form>
    </base-modal>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { ElMessage, type FormInstance, type FormRules } from "element-plus";
import BaseModal from "@/components/base/base-modal.vue";
import type {
    CostCategoryBase,
    CostCategoryBaseSaveParams,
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
    projectId: number;
    editData?: CostCategoryBase | null;
}

const props = withDefaults(defineProps<Props>(), {
    modelValue: false,
    projectId: 0,
    editData: null,
});

// Emits
const emit = defineEmits<{
    "update:modelValue": [value: boolean];
    success: [];
}>();

const dialogVisible = ref(props.modelValue);
const formRef = ref<FormInstance>();
const submitLoading = ref(false);
const finaSubOptions = ref([]); // 财务科目选项

// 表单数据
const formData = ref({
    id: undefined,
    pid: 0,
    subId: undefined,
    subCode: "",
    subName: "",
    subLevel: 1,
    ctrlMode: undefined,
    remark: "",
    isEnabled: true,
    allocRule: undefined,
    segId: undefined,
    finaSubId: undefined,
});

// 表单验证规则
const formRules: FormRules<CostCategoryBaseSaveParams> = {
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
    formData.value.finaSubId = undefined;
    finaSubOptions.value = []
    if (val) {
        getFinaSubjectListBySegId(val)
    }
}
// 地产(2)、建筑(7) 共用一套财务科目，选择其中任一板块时取两板块并集
const SHARED_FINA_SUBJECT_SEG_IDS = [2, 7];

// 获取业务板块下的费用科目 
const getFinaSubjectListBySegId = async (segId: number) => {
    if (!segId) return;
    // 地产/建筑取两板块并集，其余板块只取自身
    const segIds = SHARED_FINA_SUBJECT_SEG_IDS.includes(segId)
        ? SHARED_FINA_SUBJECT_SEG_IDS
        : [segId];
    try {
        const results = await Promise.all(
            segIds.map((id) => dictionaryApi.getFinaSubjectList({ segId: id })),
        );
        // 两板块科目 id 一致，按 id 去重后即为并集
        const list = [
            ...new Map(
                results
                    .flatMap((res) => (res.code === 200 ? res.data || [] : []))
                    .map((item) => [item.id, item]),
            ).values(),
        ];
        finaSubOptions.value = buildTree(list);
    } catch (error) {
        console.error("获取费用科目失败:", error);
    }
};
// 关闭
const handleClose = () => {
    formRef.value?.clearValidate();
    dialogVisible.value = false;
};

// 提交
const handleSubmit = async () => {
    if (!formRef.value) return;
    try {
        await formRef.value.validate();
        submitLoading.value = true;
        const params = {
            id: formData.value.id,
            projId: props.projectId,
            subId: formData.value.subId,
            segId: formData.value.segId,
            allocRule: formData.value.allocRule,
            finaSubId: formData.value.finaSubId,
            remark: formData.value.remark,
        }
        const res = await costCategoryApi.editCostSubjectProj(params)
        if (res.code === 200) {
            ElMessage.success("编辑成功!");
            emit("success");
            handleClose();
        }
    } catch (error) {
        console.log("表单验证失败", error);
    } finally {
        submitLoading.value = false;
    }
};

const initData = async () => {
    // 通过业务归属获取费用科目
    if (props.editData.segId) {
        await getFinaSubjectListBySegId(props.editData.segId)
    }
    formData.value = {
        id: props.editData.id,
        pid: props.editData.pid,
        subCode: props.editData.subCode,
        subId: props.editData.subId,
        subName: props.editData.subName,
        subLevel: props.editData.subLevel,
        ctrlMode: props.editData.ctrlMode,
        remark: props.editData.remark || "",
        isEnabled: props.editData.isEnabled,
        allocRule: props.editData.allocRule || undefined,
        segId: props.editData.segId || undefined,
        finaSubId: props.editData.finaSubId || undefined,
    };
};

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
