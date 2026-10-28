<!-- 角色编辑弹窗（添加 / 修改） -->
<template>
    <BaseModal v-model="visible" :title="mode === 'add' ? '添加角色' : '修改角色'" width="560px" :confirm-loading="submitting"
        confirm-text="确定" @confirm="handleConfirm">
        <el-form ref="formRef" v-loading="roleLoading" :model="form" :rules="rules" label-width="90px">
            <el-form-item label="角色" prop="roleId">
                <el-select v-model="form.roleId" placeholder="请选择角色" filterable clearable style="width: 100%"
                    :disabled="submitting || roleLoading" :loading="roleLoading">
                    <el-option v-for="r in roleOptions" :key="r.id" :label="r.roleName" :value="r.id">
                        <span class="opt-name">{{ r.roleName }}</span>
                        <!-- <span v-if="r.roleDesc" class="opt-desc">{{ r.roleDesc }}</span> -->
                    </el-option>
                </el-select>
            </el-form-item>
        </el-form>
    </BaseModal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { ElMessage } from "element-plus";
import type { FormInstance, FormRules } from "element-plus";
import { userMangeApi } from "@/api/system/user-manage-api";
import { roleApi } from "@/api/system/role-api.ts";

interface Props {
    /** v-model 控制显示 */
    modelValue: boolean;
    /** add 添加 / edit 修改 */
    mode: "add" | "edit";
    /** 编辑时传入当前行（至少包含 id、roleId） */
    row?: any;
    /** 目标员工 ID，提交时使用 */
    userId: number;
    /** 已被分配的角色 ID，用于下拉去重（编辑时子弹窗会自动保留当前角色） */
    excludeRoleIds?: number[];
}

const props = withDefaults(defineProps<Props>(), {
    modelValue: false,
    mode: "add",
    row: null,
    userId: 0,
    excludeRoleIds: () => [],
});

const emit = defineEmits<{
    "update:modelValue": [value: boolean];
    success: [];
}>();

const visible = computed({
    get: () => props.modelValue,
    set: (v) => emit("update:modelValue", v),
});

const formRef = ref<FormInstance>();
const form = ref<{ roleId?: number }>({ roleId: undefined });
const submitting = ref(false);
const roleLoading = ref(false);
const allRoles = ref<any[]>([]);

const rules: FormRules = {
    roleId: [{ required: true, message: "请选择角色", trigger: "change" }],
};

/** 下拉选项：过滤掉已分配角色；编辑时把自己那一项放回来，便于回显 */
const roleOptions = computed(() => {
    const exclude = new Set(props.excludeRoleIds || []);
    if (props.mode === "edit" && props.row?.roleId != null) {
        exclude.delete(props.row.roleId);
    }
    return allRoles.value.filter((r: any) => !exclude.has(r.id));
});

// ====== 内部请求：全量角色 ======
const loadAllRoles = async () => {
    roleLoading.value = true;
    try {
        // isIncludeDisable 是否包含停用角色
        const res: any = await roleApi.getRoleList({ isIncludeDisable: false, roleName: "" });
        if (res.code === 200) {
            allRoles.value = res.data || [];
        } else {
            ElMessage.error(res.message || res.msg || "获取角色列表失败");
        }
    } catch {
        ElMessage.error("获取角色列表失败");
    } finally {
        roleLoading.value = false;
    }
};

// ====== 表单重置 ======
const resetForm = () => {
    form.value = {
        roleId: props.mode === "edit" ? props.row?.roleId : undefined,
    };
    submitting.value = false;
    // 等 DOM 渲染后清校验
    setTimeout(() => formRef.value?.clearValidate(), 0);
};

// ====== 新增 / 修改 ======
const handleConfirm = async () => {
    if (!formRef.value) return;
    const valid = await formRef.value.validate().catch(() => false);
    if (!valid) return;

    if (!props.userId) {
        ElMessage.error("未获取到员工ID，无法提交");
        return;
    }

    submitting.value = true;
    try {
        let res: any;
        if (props.mode === "add") {
            res = await userMangeApi.addMemberRole({
                roleId: form.value.roleId!,
                userId: props.userId,
            });
        } else {
            if (props.row?.id == null) {
                ElMessage.error("缺少成员行ID，无法修改");
                return;
            }
            res = await userMangeApi.editMemberRole({
                id: props.row.id,
                roleId: form.value.roleId!,
                userId: props.userId,
            });
        }

        if (res.code === 200) {
            ElMessage.success(props.mode === "add" ? "添加成功" : "修改成功");
            emit("success");
            visible.value = false;
        } else {
            ElMessage.error(res.message || res.msg || "保存失败");
        }
    } catch {
        ElMessage.error("保存失败");
    } finally {
        submitting.value = false;
    }
};

// ====== 打开时加载 ======
watch(
    () => props.modelValue,
    async (v) => {
        if (v) {
            resetForm();
            await loadAllRoles();
        }
    }
);
</script>

<style lang="scss" scoped>
.opt-name {
    float: left;
}

.opt-desc {
    float: right;
    margin-left: 12px;
    font-size: 12px;
    color: #909399;
    max-width: 220px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
</style>