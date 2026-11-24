<!-- 用户管理 列表 -->
<template>
    <div class="user-manage-wrapper">
        <BaseSearchCard :showExpandButton="false">
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
                    <el-form-item label="员工姓名" prop="empName">
                        <el-input v-model="queryParams.empName" placeholder="请输入姓名" clearable style="width:220px" />
                    </el-form-item>
                    <el-form-item label="员工状态" prop="empStatus">
                        <BaseEnumSelect v-model="queryParams.empStatus" :options="empStatusEnum" clearable
                            placeholder="请选择状态" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="">
                        <el-button type="primary" :loading="submitLoading" @click="handleSearch">
                            <el-icon>
                                <Search />
                            </el-icon> 搜索
                        </el-button>
                        <el-button :loading="submitLoading" @click="handleReset">
                            <el-icon>
                                <Refresh />
                            </el-icon> 重置
                        </el-button>
                        <el-button :loading="syncLoading" @click="handleSync">
                            <el-icon>
                                <Refresh />
                            </el-icon> 人员同步
                        </el-button>
                    </el-form-item>
                </el-form>
            </template>
        </BaseSearchCard>

        <div class="table-wrapper">
            <vxe-editable-table ref="vxeTableRef" v-model="paginatedData" :columns="columns" :rowKey="'mdUserId'"
                :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
                :current-page="currentPage" @pagination-change="handlePaginationChange">
                <template #empStatus="{ row }">
                    <el-tag size="small" :type="getEnumType(empStatusEnum, row?.empStatus || 0)">
                        {{ getEnumLabel(empStatusEnum, row?.empStatus || 0) }}
                    </el-tag>
                </template>

                <!-- 操作列：角色 / 权限 / 重置密码 -->
                <template #action="{ row }">
                    <el-button type="primary" link @click="handleRole(row)">已有角色</el-button>
                    <el-button type="primary" link @click="handleProjList(row, 'projectView')">可看项目</el-button>
                    <el-button type="primary" link @click="handleProjList(row, 'projectChoose')">可选项目</el-button>
                    <el-button type="warning" link @click="handleResetPwd(row)">重置密码</el-button>
                </template>
            </vxe-editable-table>
        </div>

        <!-- 角色分配弹窗 -->
        <RoleDialog v-model="roleVisible" :currentRow="currentRow" @success="handleOperateSuccess" />
        <!-- 员工项目列表 -->
        <ProjectListDialog v-model="projViewVisible" :currentRow="currentRow" :modeType="modeType" />
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import RoleDialog from "./components/role-dialog.vue";
import ProjectListDialog from "./components/project-list-dialog.vue";
import { userMangeApi } from "@/api/system/user-manage-api";
import { empStatusEnum } from "./enum";
import { getEnumLabel, getEnumType } from "@/utils/enum";

defineOptions({ name: "user-manage" });

const queryParams = ref<{ empName?: string; empStatus?: number }>({
    empName: undefined,
    empStatus: undefined,
});
const syncLoading = ref(false);
const submitLoading = ref(false);
const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref<any[]>([]);

const columns: TableColumnItem[] = [
    { type: "index", label: "序号", width: 60 },
    { prop: "empName", label: "姓名" },
    { prop: "mobile", label: "电话" },
    { prop: "deptName", label: "部门" },
    { prop: "mguName", label: "分部" },
    { label: "状态", slots: { default: "empStatus" } },
    { label: "操作", width: 300, slots: { default: "action" }, fixed: "right" },
];

// ====== 弹窗状态 ======
const roleVisible = ref(false);
const projViewVisible = ref(false);
const modeType = ref("projectChoose" as "projectChoose" | "projectView"); // <'projectChoose" | "projectView'>
const currentRow = ref<any>(null);

const handleRole = (row: any) => {
    currentRow.value = { ...row };
    roleVisible.value = true;
};
const handleProjList = (row: any, mode: "projectChoose" | "projectView") => {
    currentRow.value = { ...row };
    modeType.value = mode;
    projViewVisible.value = true;
};

const handleOperateSuccess = () => {
    // getDataList();
};

// 重置密码（二次确认 + 调接口）
const handleResetPwd = async (row: any) => {
    try {
        await ElMessageBox.confirm(
            `确认将员工【${row.empName}】的密码重置为身份证后 6 位吗？`,
            "重置密码",
            {
                type: "warning",
                confirmButtonText: "确定重置",
                cancelButtonText: "取消",
            }
        );
    } catch {
        return; // 用户取消
    }

    try {
        const res: any = await userMangeApi.resetUserPsw({
            userId: row.mdUserId,
            empName: row.empName,
            empStatus: row.empStatus,
        } as any);
        if (res.code === 200) {
            ElMessage.success("重置成功，初始密码为身份证后 6 位");
        } else {
            ElMessage.error(res.message || res.msg || "重置失败");
        }
    } catch {
        ElMessage.error("重置失败");
    }
};

// ====== 列表 ======
const getDataList = async () => {
    try {
        submitLoading.value = true;
        tableLoading.value = true;
        tableData.value = [];
        const res = await userMangeApi.getUserList(queryParams.value);
        if (res.code === 200) {
            tableData.value = res.data || [];
            total.value = res.data?.length || 0;
        }
    } catch (error) {
        console.error("获取列表失败:", error);
    } finally {
        submitLoading.value = false;
        tableLoading.value = false;
    }
};

const paginatedData = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value;
    const end = start + pageSize.value;
    return tableData.value.slice(start, end);
});

const handlePaginationChange = (params: any) => {
    currentPage.value = params.currentPage;
    pageSize.value = params.pageSize;
};

const resetPagination = () => {
    currentPage.value = 1;
    pageSize.value = 20;
};

const handleSearch = () => {
    resetPagination();
    getDataList();
};

const handleReset = () => {
    Object.keys(queryParams.value).forEach((key) => {
        (queryParams.value as any)[key] = undefined;
    });
    resetPagination();
    getDataList();
};
const handleSync = async () => {
    try {
        syncLoading.value = true
        const res = await userMangeApi.syncUserFromOa()
        if (res.code === 200) {
            const data = res.data || {}
            const userInsert = Number(data?.userInsert) || 0
            const userUpdate = Number(data?.userUpdate) || 0
            ElMessage.success(
                `同步成功：新增用户 ${userInsert} 个，更新用户 ${userUpdate} 个`
            )
        } else {
            ElMessage.error(res.message || res.msg || '同步失败')
        }
    } catch (error) {
        ElMessage.error(error?.message || '同步异常，请稍后重试')
    } finally {
        syncLoading.value = false
    }
}

onMounted(() => {
    getDataList();
});
</script>

<style lang="scss" scoped>
.user-manage-wrapper {
    height: 100%;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
    flex: 1;
    padding: 10px 14px;
    box-sizing: border-box;
    background: #f8f6f6;

    .table-wrapper {
        display: flex;
        flex-direction: column;
        flex: 1;
        background: #ffffff;
        border-radius: 12px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
        overflow: hidden;
        padding: 12px 12px;
    }
}
</style>