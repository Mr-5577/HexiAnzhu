<!-- 项目查看权限 -->
<template>
    <div class="permissions-container">
        <vxe-editable-table ref="vxeTableRef" v-model="tableData" :columns="columns" :rowKey="'treeId'"
            :loading="loading" :height="'100%'" :readonly="true" :pagination="false" :treeConfig="treeConfig">
            <!-- 列表外操作栏 -->
            <template #actionBar>
                <div class="actionBar-buttons">
                    <el-button type="primary" size="small" plain :icon="Sort" @click="toggleExpandAll">
                        展开/折叠
                    </el-button>
                    <el-button type="primary" size="small" plain :loading="saveLoading" @click="handleSave" :disabled="!menuStore.hasExactPermission(PERMISSIONS.PROJ_PERM_EDIT)
                        ">
                        保存设置
                    </el-button>
                </div>
            </template>
            <!-- 自定义插槽 ==> scope 包含：row, column, $index 等 -->
            <template #isPower="scope">
                <!-- 是否授权；已删除且无授权行的容器节点不允许新勾选 -->
                <el-checkbox v-model="scope.row.isPower" :disabled="isPowerCheckboxDisabled(scope.row)"
                    @change="handlePowerChange(scope.row)"></el-checkbox>
            </template>
            <template #isAutoRefresh="scope">
                <!-- 是否自动权限扩张 -->
                <el-checkbox v-model="scope.row.isAutoRefresh" :disabled="scope.row.isDelTarget === true"
                    @change="handleAutoRefreshChange(scope.row)"></el-checkbox>
            </template>
        </vxe-editable-table>
    </div>
</template>

<script setup lang="ts">
import { Sort } from "@element-plus/icons-vue";

import { nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { roleApi } from "@/api/system/role-api";
import { ElMessage } from "element-plus";
import { isPowerCheckboxDisabled, markPowerTargetNames } from "../data-power-util";

import type { TableColumnItem } from "@/components/base/base-table.vue";
import { useMenuStore } from "@/stores/menu-store";
import { PERMISSIONS } from "@/constants/permission";
const menuStore = useMenuStore();

interface Props {
    roleId?: number | null;
    isSuper?: boolean | null;
}
const props = withDefaults(defineProps<Props>(), {
    roleId: null,
    isSuper: null,
});
// ---------- 树形配置 ----------
const treeConfig = {
    childrenField: 'children',
    hasChildrenField: 'hasChildren',
    expandAll: false,
    accordion: false,
}
const vxeTableRef = ref();
const isExpandAll = ref(false);
const saveLoading = ref(false);
const loading = ref(false);
const columns: TableColumnItem[] = [
    // { type: "index", label: "序号", width: "60" },
    { prop: "orgName", label: "项目名称", treeNode: true, align: "left" },
    { prop: "isPower", label: "授权", slots: { default: "isPower" } },
    { prop: "isAutoRefresh", label: "自动权限扩张", slots: { default: "isAutoRefresh" }, },
];
const tableData = ref([]);
// 获取数据列表
const getDataList = async () => {
    try {
        loading.value = true;
        const res = await roleApi.getRoleDataPowerProjViewList({
            roleId: props.roleId,
        });
        if (res.code === 200) {
            // 已删除项目的名称追加「（已删除）」，便于区分历史节点
            tableData.value = markPowerTargetNames(res.data || [], "orgName");
        }
    } finally {
        loading.value = false;
    }
};
// 处理授权状态变化
const handlePowerChange = (row: any) => {
    // console.log("授权状态变化isPower:", row.isPower);
    if (row.children) {
        updateChildrenPower(row.children, row.isPower);
    }
};
// 递归更新所有子节点的授权状态
const updateChildrenPower = (nodes: any[], isPower: boolean) => {
    if (!nodes || !Array.isArray(nodes)) {
        return;
    }
    for (const node of nodes) {
        node.isPower = isPower;
        // 递归处理子节点
        if (node.children && node.children.length > 0) {
            updateChildrenPower(node.children, isPower);
        }
    }
};
// 处理自动权限扩张状态变化
const handleAutoRefreshChange = (row: any) => {
    console.log("自动权限扩张变化isAutoRefresh:", row.isAutoRefresh);
};

const handleSave = async () => {
    console.log(tableData.value);
    saveLoading.value = true;
    try {
        const params = {
            roleId: props.roleId,
            listProjView: tableData.value,
        };
        const res = await roleApi.editRoleDataPowerProjViewList(params);
        if (res.code === 200) {
            ElMessage.success("保存成功");
            getDataList();
        } else {
            ElMessage.error("保存失败");
        }
    } catch (error) {
        console.error("保存失败:", error);
        ElMessage.error("保存失败");
    } finally {
        saveLoading.value = false;
    }
};
// 展开/折叠
const toggleExpandAll = () => {
    isExpandAll.value = !isExpandAll.value;
    nextTick(() => {
        if (isExpandAll.value) {
            vxeTableRef.value?.expandAll();
        } else {
            vxeTableRef.value?.collapseAll();
        }
    });
};
watch(
    () => props.roleId,
    (val) => {
        if (val) {
            // console.log("新的ID：", val);
            nextTick(() => {
                getDataList();
            });
        }
    },
    { immediate: true }
);

// 生命周期
onMounted(() => { });
// 清理
onUnmounted(() => { });
</script>

<style lang="scss" scoped>
.permissions-container {
    margin-top: 8px;
    flex: 1;
    background: #fff;
    height: 100%;
    min-height: 0;
    display: flex;
    flex-direction: column;

    .actionBar-buttons {
        height: 24px;
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
}
</style>