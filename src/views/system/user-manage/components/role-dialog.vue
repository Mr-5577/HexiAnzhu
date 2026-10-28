<!-- 角色分配弹窗 -->
<template>
    <base-modal v-model="visible" title="角色分配" width="920px" :show-confirm-button="false" :show-cancel-button="false">
        <div v-loading="loading" class="role-dialog">
            <!-- 员工信息 -->
            <el-descriptions :column="2" border label-width="100px" class="user-info">
                <el-descriptions-item label="姓名">{{ currentRow?.empName || "-" }}</el-descriptions-item>
                <el-descriptions-item label="状态">
                    <el-tag size="small" :type="getEnumType(empStatusEnum, currentRow?.empStatus || 0)">
                        {{ getEnumLabel(empStatusEnum, currentRow?.empStatus || 0) }}
                    </el-tag>
                </el-descriptions-item>
            </el-descriptions>

            <!-- 工具栏 -->
            <div class="toolbar">
                <span class="section-title">角色列表（{{ tableData.length }}）</span>
                <el-button type="primary" size="small" @click="handleAdd">
                    <el-icon>
                        <Plus />
                    </el-icon>
                    添加角色
                </el-button>
            </div>

            <!-- 角色表格 -->
            <vxe-editable-table ref="vxeTableRef" v-model="tableData" :columns="roleColumns" :rowKey="'id'"
                :loading="loading" :readonly="true" :pagination="false" :height="'400px'">
                <template #isEnable="{ row }">
                    <el-tag size="small" :type="row?.isEnable ? 'success' : 'danger'">
                        {{ row?.isEnable ? "启用" : "禁用" }}
                    </el-tag>
                </template>

                <template #action="{ row }">
                    <el-button type="primary" link :disabled="!row?.editable" @click="handleEdit(row)">
                        编辑
                    </el-button>
                    <el-button type="danger" link :disabled="!row?.editable" @click="handleDelete(row)">
                        删除
                    </el-button>
                </template>
            </vxe-editable-table>
        </div>

        <!-- 添加/编辑弹窗 -->
        <RoleEditDialog v-model="roleEditVisible" :mode="editMode" :row="editRow" :user-id="currentRow?.mdUserId"
            :exclude-role-ids="excludeRoleIds" @success="handleSuccess" />
    </base-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Plus } from "@element-plus/icons-vue";
import RoleEditDialog from "./role-edit-dialog.vue";
import { userMangeApi } from "@/api/system/user-manage-api";
import { empStatusEnum } from "../enum.ts";
import { getEnumLabel, getEnumType } from "@/utils/enum";

interface Props {
    modelValue: boolean;
    currentRow?: any;
}
const props = withDefaults(defineProps<Props>(), { modelValue: false, currentRow: null });
const emit = defineEmits<{
    "update:modelValue": [value: boolean];
    success: [];
}>();

const visible = computed({
    get: () => props.modelValue,
    set: (v) => emit("update:modelValue", v),
});

const loading = ref(false);
const tableData = ref<any[]>([]);

// ====== 子弹窗状态 ======
const editMode = ref<"add" | "edit">("add");
const editRow = ref<any>(null);
const roleEditVisible = ref(false);
const excludeRoleIds = computed(() =>
    tableData.value
        .map((r: any) => r.roleId)
        .filter((id: any) => id != null)
);

const roleColumns = [
    { type: "index", label: "序号", width: 60 },
    { prop: "roleName", label: "角色名称" },
    { prop: "roleDesc", label: "角色描述" },
    { prop: "sourceName", label: "角色来源", width: 150 },
    { label: "角色状态", slots: { default: "isEnable" }, width: 100 },
    { label: "操作", width: 150, slots: { default: "action" }, fixed: "right" },
];

// ====== 数据加载 ======
const loadRoles = async () => {
    if (!props.currentRow?.mdUserId) return;
    loading.value = true;
    try {
        const res: any = await userMangeApi.getMemberRoleList({
            userId: props.currentRow.mdUserId,
            empStatus: props.currentRow.empStatus,
        });
        if (res.code === 200) {
            tableData.value = res?.data || []
        }
    } catch (e) {
        ElMessage.error("获取角色失败");
    } finally {
        loading.value = false;
    }
};

// 添加
const handleAdd = async () => {
    editMode.value = "add";
    editRow.value = null;
    roleEditVisible.value = true;
};
// 编辑
const handleEdit = async (row: any) => {
    editMode.value = "edit";
    editRow.value = { ...row };
    roleEditVisible.value = true;
};

// 删除
const handleDelete = async (row: any) => {
    try {
        await ElMessageBox.confirm(
            `确定要删除角色【${row.roleName}】吗？删除后该员工将失去此角色权限。`,
            "删除确认",
            {
                type: "warning",
                confirmButtonText: "确定删除",
                cancelButtonText: "取消",
            }
        );
    } catch {
        return;
    }

    try {
        const res: any = await userMangeApi.delMemberRole({
            id: row.id,
            roleId: row.roleId,
            userId: props.currentRow.mdUserId,
        });
        if (res.code === 200) {
            ElMessage.success("删除成功");
            emit("success");
            loadRoles();
        } else {
            ElMessage.error(res.message || res.msg || "删除失败");
        }
    } catch {
        ElMessage.error("删除失败");
    }
};
const handleSuccess = () => {
    emit("success");
    loadRoles();
};

// ====== 打开时加载 ======
watch(
    () => props.modelValue,
    (v) => {
        if (v) {
            tableData.value = [];
            loadRoles();
        }
    },
    { immediate: true }
);
</script>

<style lang="scss" scoped>
.role-dialog {
    min-height: 120px;

    .user-info {
        margin-bottom: 16px;
    }

    .toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 8px;
    }

    .section-title {
        font-size: 14px;
        font-weight: 600;
        color: #303133;
    }
}
</style>