<!-- 项目列表 -->
<template>
    <base-modal v-model="visible" :title="modalTitle" width="900px" :show-confirm-button="false"
        :show-cancel-button="false">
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
                <span class="section-title">项目列表（{{ tableData.length }}）</span>
            </div>

            <!-- 角色表格 -->
            <vxe-editable-table ref="vxeTableRef" v-model="tableData" :columns="roleColumns" :rowKey="'id'"
                :loading="loading" :readonly="true" :pagination="false" :height="'400px'">
            </vxe-editable-table>
        </div>
    </base-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { ElMessage } from "element-plus";
import { userMangeApi } from "@/api/system/user-manage-api";
import { empStatusEnum } from "../enum.ts";
import { getEnumLabel, getEnumType } from "@/utils/enum";

interface Props {
    modelValue: boolean;
    modeType: string; // "projectChoose" | "projectView"; // 项目选择 / 项目查看
    currentRow?: any;
}

const props = withDefaults(defineProps<Props>(), { modelValue: false, currentRow: null, modeType: "projectChoose" });

const emit = defineEmits<{
    "update:modelValue": [value: boolean];
    success: [];
}>();

const visible = computed({
    get: () => props.modelValue,
    set: (v) => emit("update:modelValue", v),
});

const modalTitle = computed(() => {
    return props.modeType === "projectChoose" ? "可选项目列表" : "可看项目列表";
})

const loading = ref(false);
const tableData = ref<any[]>([]);

const roleColumns = [
    { type: "index", label: "序号", width: 60 },
    { prop: "projName", label: "项目名称" },
    { prop: "roleName", label: "角色名称" },
    // { prop: "projSort", label: "项目排序" },
];

// ====== 数据加载 ======
const loadRoles = async () => {
    if (!props.currentRow?.mdUserId) return;
    loading.value = true;
    try {
        const interFaceApi = props.modeType === "projectChoose" ? userMangeApi.getMemberDataPowerProjList : userMangeApi.getMemberDataPowerProjViewList;
        const res = await interFaceApi({
            userId: props.currentRow.mdUserId,
            empStatus: props.currentRow.empStatus,
        });
        if (res.code === 200) {
            tableData.value = res?.data || []
        }
    } catch (e) {
        ElMessage.error("获取数据失败");
    } finally {
        loading.value = false;
    }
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