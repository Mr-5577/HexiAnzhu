<template>
  <div class="member-setting-page">
    <base-table :columns="columns" :tableData="tableData" :loading="loading" :total="total" :current-page="currentPage"
      :page-size="pageSize" :dictData="dictData" :pagination="false" @pagination-change="handlePaginationChange"
      @refresh="handleRefresh" @selection-change="handleSelectionChange">
      <!-- 列表外操作栏 -->
      <template #actionBar>
        <div class="actionBar-buttons">
          <el-button type="primary" size="small" plain @click="handleAdd()"
            :disabled="!menuStore.hasExactPermission(PERMISSIONS.MEMBER_ADD)">
            新增
          </el-button>
        </div>
      </template>
      <!-- 列表内操作列自定义插槽 -->
      <template #action="scope">
        <div class="action-buttons">
          <el-button link type="primary" @click="handleEdit(scope.row)"
            :disabled="!menuStore.hasExactPermission(PERMISSIONS.MEMBER_EDIT)">
            编辑
          </el-button>
          <el-button link type="danger" @click="handleDelete(scope.row)"
            :disabled="!menuStore.hasExactPermission(PERMISSIONS.MEMBER_DEL)">
            删除
          </el-button>
        </div>
      </template>
    </base-table>
    <!-- 新增/编辑成员 -->
    <add-edit-member v-model="modalVisible" :edit-data="currentData" :roleId="props?.roleId" @success="handleSuccess" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";

import type { TableColumnItem } from "@/components/base/base-table.vue";
import { roleApi } from "@/api/system/role-api.ts";
import { RoleMemberItem } from "@/types/system/role-type.ts";
import AddEditMember from "./components/add-edit-member.vue";
import { useMenuStore } from "@/stores/menu-store";
import { useRoleStore } from "@/stores/role-store";
import { PERMISSIONS } from "@/constants/permission.ts";
import { confirmAction } from "@/utils/confirm-action.ts";
const menuStore = useMenuStore();
const roleStore = useRoleStore();

interface Props {
  roleId?: number;
}

const props = withDefaults(defineProps<Props>(), {
  roleId: 0,
});

// 字典数据
const dictData = computed(() => {
  // 转换 roleStore.dataTypeList 的键为value，label
  const memberTypeDict = (roleStore.dataTypeList || []).map((item) => ({
    label: item.dataTypeName,
    value: item.dataType,
  }));
  return {
    memberType: memberTypeDict,
  };
});
// 响应式数据
const loading = ref(false);
const currentPage = ref(1);
const pageSize = ref(10);
const total = ref(0);
const columns: TableColumnItem[] = [
  {
    type: "selection",
    width: "60",
  },
  {
    type: "index",
    label: "序号",
    width: "60",
  },
  {
    prop: "memberType",
    label: "成员类型",
    dict: "memberType",
  },
  {
    prop: "memberName",
    label: "成员名称",
  },
  {
    label: "操作",
    slot: "action",
  },
];
const tableData = ref<RoleMemberItem[]>([]);
// 获取成员列表
const getMemberListByRoleId = async () => {
  try {
    loading.value = true;
    const res = await roleApi.getRoleMemberList({ roleId: props.roleId });
    if (res.code === 200) {
      tableData.value = res.data || [];
    }
  } finally {
    loading.value = false;
  }
};
// 分页变化
const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
};

// 刷新
const handleRefresh = () => { };
const selectionData = ref<RoleMemberItem[]>([]);
// 多选
const handleSelectionChange = (selection: RoleMemberItem[]) => {
  // console.log("选中的数据:", selection);
  selectionData.value = selection;
};

// 当前选中的成员
const currentData = ref<RoleMemberItem | null>(null);
const modalVisible = ref(false);
// 新增
const handleAdd = () => {
  currentData.value = null;
  modalVisible.value = true;
};
// 编辑
const handleEdit = (row: RoleMemberItem) => {
  currentData.value = row;
  modalVisible.value = true;
};
// 单个删除
const handleDelete = async (row: RoleMemberItem) => {
  await confirmAction({
    message: "确定删除这个的成员吗?",
    successMessage: "删除成功",
    errorMessage: false,
    action: () => roleApi.delRoleMember({ id: row.id, isDel: true }),
    onSuccess: () => {
      // 重新获取列表
      getMemberListByRoleId();
    },
    onException: (error) => console.error("删除失败:", error),
  });
};

// 新增/编辑操作成功
const handleSuccess = () => {
  getMemberListByRoleId();
};

// 获取组织类型
const getDataTypeList = async () => {
  const res = await roleApi.getDataTypeList();
  if (res.code === 200) {
    roleStore.setDataTypeList(res.data || []);
  }
};

watch(
  () => props.roleId,
  (val) => {
    if (val) {
      // console.log("新的ID：", val);
      getMemberListByRoleId();
      getDataTypeList();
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
.member-setting-page {
  flex: 1;

  .actionBar-buttons {
    display: flex;
    justify-content: flex-end;
  }
}
</style>
