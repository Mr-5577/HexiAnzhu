<!-- 单据基础信息 -->
<template>
  <div class="item-card">
    <el-row :gutter="24">
      <el-col :xs="24" :sm="12" :md="12" :lg="18" :xl="18">
        <el-form-item label="标题" prop="bizTitle" required>
          <el-input v-model="formData.bizTitle" clearable :disabled="disabled" placeholder="请输入标题" />
        </el-form-item>
      </el-col>
      <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
        <el-form-item label="审批状态">
          <el-tag :type="getEnumType(conBillStatusEnum, status || 0)">
            {{ getEnumLabel(conBillStatusEnum, status || 0) }}
          </el-tag>
        </el-form-item>
      </el-col>
    </el-row>

    <el-row :gutter="24">
      <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
        <el-form-item label="业务板块" prop="segId">
          <el-input v-model="formData.segName" disabled placeholder="" />
        </el-form-item>
      </el-col>
      <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
        <el-form-item label="板块编码" prop="segNo">
          <el-input v-model="formData.segNo" disabled placeholder="" />
        </el-form-item>
      </el-col>
      <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
        <el-form-item label="部门" prop="deptName">
          <el-input v-model="formData.deptName" placeholder="" disabled />
        </el-form-item>
      </el-col>
      <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
        <el-form-item label="分部" prop="mguName">
          <el-input v-model="formData.mguName" placeholder="" disabled />
        </el-form-item>
      </el-col>
    </el-row>

    <el-row :gutter="24">
      <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
        <el-form-item label="所属项目" prop="projId" required>
          <el-cascader ref="projCascaderRef" v-model="formData.projId" :options="projectOptions"
            :show-all-levels="false" :props="cascaderProps" placeholder="请选择项目" style="width: 100%" filterable
            :disabled="disabled" @change="handleProjectChange" />
        </el-form-item>
      </el-col>
      <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
        <!-- <el-form-item label="项目所属公司" prop="compName" required>
          <el-input v-model="formData.compName" placeholder="" disabled />
        </el-form-item> -->
        <el-form-item label="项目所属公司" prop="compId" required>
          <el-select v-model="formData.compId" placeholder="请选择公司" @change="handleCompChange" :disabled="disabled">
            <el-option v-for="item in companyList" :key="item.id" :label="item.compName" :value="item.id" />
          </el-select>
        </el-form-item>
      </el-col>
      <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
        <el-form-item label="提交人" prop="userName">
          <el-input v-model="formData.userName" clearable placeholder="" disabled />
        </el-form-item>
      </el-col>
      <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
        <el-form-item label="提交时间" prop="createDate">
          <el-date-picker v-model="formData.createDate" type="date" placeholder="" style="width: 100%"
            value-format="YYYY-MM-DD" disabled />
        </el-form-item>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, useTemplateRef, onMounted, watch, onBeforeUnmount } from "vue";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { conBillStatusEnum } from "@/constants/contract-manage/enums";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";
import mdApi from "@/api/system/md-api";

defineOptions({ name: "BasicInfoCard" });

interface Props {
  modelValue: {
    bizTitle?: string;
    segId?: number;
    segName?: string;
    segNo?: string;
    deptName?: string;
    mguName?: string;
    projId?: number;
    projName?: string;
    compId?: string;
    compName?: string;
    userName?: string;
    createDate?: string;
  };
  status?: number;
  disabled?: boolean;
  cascaderProps?: object;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: () => ({}),
  status: 0,
  disabled: false,
  cascaderProps: () => ({
    expandTrigger: "hover",
    emitPath: false,
    checkStrictly: false,
    value: "orgId",
    label: "orgName",
    children: "children",
  }),
});

const emit = defineEmits<{
  (e: "update:modelValue", value: any): void;
  (e: "projectChange", value: number, nodeData?: any): void;
  (e: "compChange", value: number, compData?: any): void;
}>();

const projCascaderRef = useTemplateRef("projCascaderRef");
const projectOptions = ref<any[]>([]);
const companyList = ref<any[]>([]);

// 本地表单数据
const formData: any = computed({
  get: () => props.modelValue,
  set: (val) => emit("update:modelValue", val),
});

// 项目变更处理
const handleProjectChange = async (value: number) => {
  if (!value) {
    emit("update:modelValue", {
      ...formData.value,
      projId: undefined,
      compId: "",
      compName: "",
      segId: undefined,
      segName: "",
      segNo: "",
    });
    emit("projectChange", undefined);
    return
  }
  try {
    const res = await projectAreaApi.getInfoByProjId({ id: value });
    if (res.code === 200 && res.data) {
      const { compName, compId, segId, segName, segNo, id } = res.data;
      companyList.value = [{ id: compId, compName: compName }]; // 默认公司列表
      // 更新表单数据
      const newData = {
        ...formData.value,
        compId: compId || undefined,
        compName: compName || "",
        segId: segId || undefined,
        segNo: segNo || "",
        segName: segName || "",
        projId: value,
      };
      emit("update:modelValue", newData);
    }
  } catch (error) {
    console.error("获取项目信息失败:", error);
  }
  // 触发自定义事件
  emit("projectChange", value);
};

const handleCompChange = (value: number) => {
  if (value) {
    const comp = companyList.value.find((item) => item.id === value);
    if (comp) {
      const newData = {
        ...formData.value,
        compId: comp.id || "",
        compName: comp.compName || "",
      };
      emit("update:modelValue", newData);
      emit("compChange", value, comp);
    }
  }
}
// 获取项目列表
const getProjectOptions = async () => {
  try {
    const res = await projectAreaApi.getSegMguProjList();
    if (res.code === 200) {
      projectOptions.value = res.data || [];
    }
  } catch (error) {
    console.error("获取项目列表失败:", error);
  }
};

// 查询公司列表
const getCompanyList = async () => {
  try {
    const params = {
      projId: formData.value.projId,
      segId: formData.value.segId,
      expandAcct: true,
    }
    const res = await mdApi.getProjCompanyList(params);
    if (res.code === 200) {
      companyList.value = res.data || [];
    }
  } catch (error) {
    console.error("获取公司列表失败:", error);
  }
}

// 防抖句柄（放在 setup 顶层，组件外或组件内都行，别放 watch 回调里）
let companyTimer: ReturnType<typeof setTimeout> | null = null;
// 监听项目ID、板块ID变化，更新公司列表
watch(
  () => [formData.value.projId, formData.value.segId],
  (newVal, oldVal) => {
    const [newProjId, newSegId] = newVal || [];
    const [oldProjId, oldSegId] = oldVal || [];

    // 两个都没变，跳过
    if (newProjId === oldProjId && newSegId === oldSegId) return;

    // 没选项目，清空并取消待执行的请求
    if (!newProjId) {
      if (companyTimer) clearTimeout(companyTimer);
      companyList.value = [];
      return;
    }

    // 防抖：projId 和 segId 先后变化时只打一次请求
    if (companyTimer) clearTimeout(companyTimer);
    companyTimer = setTimeout(() => {
      getCompanyList();
    }, 200);
  },
  { immediate: true },
);

onMounted(async () => {
  await getProjectOptions();
})
// 组件卸载时清掉定时器，避免内存泄漏 / 卸载后触发请求
onBeforeUnmount(() => {
  if (companyTimer) clearTimeout(companyTimer);
});

// 暴露方法给父组件
defineExpose({
  projCascaderRef,
  handleProjectChange,
});
</script>

<style scoped lang="scss">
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
</style>
