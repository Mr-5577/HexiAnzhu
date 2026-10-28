<!-- 我的角色 -->
<template>
    <div class="role-display">
        <div class="role-tags">
            <el-tag v-for="role in userRoles" :key="role.id" size="default" effect="plain" class="role-tag"
                :style="{ color: getColor(role), borderColor: getColor(role), backgroundColor: getColor(role) + '15' }">
                {{ role.roleName }}
            </el-tag>
            <span v-if="!userRoles.length" class="no-role">暂无角色</span>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useUserStore } from "@/stores/user-store";
import { userApi } from '@/api/system/user-api';

const userStore = useUserStore();

const userRoles = computed(() => userStore.roleList);

const colors = [
    '#6B7B8D', // 灰蓝
    '#7F8C8D', // 灰绿
    '#6C8B8B', // 灰青
    '#9A8B7A', // 灰棕
];

const getColor = (role: any) => {
    if (role.isSuper) return '#F56C6C';
    return colors[role.id % colors.length];
};
// 后期角色列表
// const getRoleList = async () => {
//     try {
//         const res = await userApi.getMyRoleList();
//         if (res.code === 200) {
//             console.log(res.data,'用户角色');
//         }
//     } catch (error) {

//     }
// };

onMounted(() => {
});
</script>

<style scoped>
/* 角色展示区域：给出最小高度，避免无内容时区域塌陷 */
.role-display {
    min-height: 60px;
}

.role-tags {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    padding: 16px 4px;
}

/* 单个角色标签：胶囊圆角 + 悬浮微动效，视觉更精致 */
.role-tag {
    cursor: default;
    height: 30px;
    line-height: 28px;
    padding: 0 14px;
    border-radius: 15px;
    font-weight: 500;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.role-tag:hover {
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
}

/* 无角色时的空状态提示 */
.no-role {
    color: #999;
    font-size: 14px;
    padding: 4px 0;
}
</style>