<template>
  <base-modal v-model="modalVisible" :title="'新增人员'" width="500px" :confirm-loading="confirmLoading"
    @confirm="handleSubmit" @cancel="handleCancel" @close="handleClose">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px" label-position="right"
      class="role-form">
      <el-form-item label="人员名称" prop="dataId">
        <div style="display: flex;flex-direction: column;">
          <!-- <el-checkbox v-model="isIncludeLeave">包含离职人员</el-checkbox> -->
          <el-radio-group v-model="isIncludeLeave">
            <el-radio :value="true">全部人员</el-radio>
            <el-radio :value="false">仅在职人员</el-radio>
          </el-radio-group>
          <el-tree-select v-model="formData.dataId" node-key="treeId" :props="defaultProps" :data="empTreeData"
            filterable style="width: 240px" />
        </div>

      </el-form-item>
    </el-form>
  </base-modal>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from "vue";
import { ElForm, ElMessage, type FormRules } from "element-plus";
import BaseModal from "@/components/base/base-modal.vue";
import { roleApi } from "@/api/system/role-api";

interface Props {
  modelValue: boolean;
  roleId: number | null;
  isSuper: boolean | null;
  tableData: any;
}

interface Emits {
  (e: "update:modelValue", value: boolean): void;
  (e: "success"): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const defaultProps = {
  value: "treeId",
  label: "orgName",
  children: "children",
  disabled: (data: any) => {
    // 禁用所有 dataType 不为 'emp' 的节点 ==== seg: '板块',mgu: '管理单元',dept: '部门',emp: '员工'
    return data.dataType !== 0;
  },
};

// 弹窗显示控制
const modalVisible = ref(props.modelValue);

// 表单引用
const formRef = ref<InstanceType<typeof ElForm>>();
const isIncludeLeave = ref(true);
// 表单数据
const formData = reactive<any>({
  roleId: props.roleId,
  dataId: "",
});

// 表单验证规则
const formRules: FormRules<any> = {
  dataId: [{ required: true, message: "请选择人员", trigger: "blur" }],
};

// 加载状态
const confirmLoading = ref(false);
// 人员树形结构数据
const empTreeData = ref([]);

// 获取人员树形数据，isIncludeLeave 是否包含离职人员
const getEmpTreeData = async () => {
  const res = await roleApi.getEmpTree({ empName: "", isIncludeLeave: isIncludeLeave.value });
  // console.log("获取人员列表", res);
  if (res.code === 200) {
    empTreeData.value = res.data || [];
  }
};

// 获取选中的节点信息
const selectedEmployee = computed(() => {
  if (!formData.dataId) return null;
  // 简单查找函数
  const find = (nodes: any[], targetId: string): any => {
    for (const node of nodes) {
      if (node.treeId === targetId) return node;
      if (node.children && node.children.length > 0) {
        const found = find(node.children, targetId);
        if (found) return found;
      }
    }
    return null;
  };
  return find(empTreeData.value, formData.dataId);
});

// 重置表单
const resetForm = () => {
  isIncludeLeave.value = true;
  Object.assign(formData, {
    roleId: "",
    dataId: "",
  });
  // 清除验证状态
  formRef.value?.clearValidate();
};

// 表单提交
const handleSubmit = async () => {
  console.log("selectedEmployee", selectedEmployee, props.tableData);
  if (!selectedEmployee.value?.orgId) {
    ElMessage.warning("请先选择人员");
    return;
  }
  try {
    // 表单验证
    const valid = await formRef.value?.validate();
    if (!valid) return;
    // 检查重复添加
    const orgId = selectedEmployee.value.orgId;
    const isDuplicate = props.tableData.some((item) => item.dataId === orgId);
    if (isDuplicate) {
      ElMessage.warning("该人员已存在，请重新选择");
      return;
    }
    // 开始提交
    confirmLoading.value = true;

    const submitData = {
      roleId: props.roleId,
      isSuper: props.isSuper,
      listUser: [
        {
          dataId: orgId,
          roleId: props.roleId,
          isPower: true,
        },
      ],
    };
    console.log("参数", submitData);
    const res = await roleApi.editRoleDataPowerUserList(submitData);
    if (res.code == 200) {
      // await new Promise((resolve) => setTimeout(resolve, 1000));
      ElMessage.success("新增成功");
      emit("success");
      modalVisible.value = false;
    }
  } catch (error) {
    console.error("提交失败:", error);
  } finally {
    confirmLoading.value = false;
  }
};

// 取消
const handleCancel = () => {
  modalVisible.value = false;
};

// 关闭
const handleClose = () => {
  resetForm();
};

// 人员范围切换：清空已选 + 重新拉取
watch(isIncludeLeave, () => {
  formData.dataId = "";
  getEmpTreeData();
});

// 监听弹窗显示状态
watch(
  () => props.modelValue,
  (val) => {
    modalVisible.value = val;
    if (val) {
      // 打开弹窗时初始化表单
      resetForm();
      getEmpTreeData();
    }
  }
);

watch(modalVisible, (val) => {
  emit("update:modelValue", val);
});

// 暴露方法
defineExpose({
  open: () => {
    modalVisible.value = true;
    resetForm();
  },
  close: () => {
    modalVisible.value = false;
    resetForm();
  },
});
</script>

<style lang="scss" scoped>
.role-form {
  height: 150px;

  .el-form-item {
    margin-bottom: 18px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  .el-input,
  .el-textarea {
    width: 100%;
  }

  // 调整数字输入框样式
  :deep(.el-input-number) {
    .el-input__wrapper {
      padding-left: 11px;
      padding-right: 11px;
    }
  }
}
</style>
