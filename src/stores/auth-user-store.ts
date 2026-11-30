import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { roleApi } from "@/api/system/role-api";

/**
 * @description 可编辑人员权限
 * 维护「本人代理的人员ID列表」，用于列表页逐行判断编辑/删除按钮是否可用
 */
export const useAuthUserStore = defineStore("auth-user-store", () => {
  // 接口返回的可编辑人员ID集合（不含本人，本人需单独判断）
  const authUserIds = ref<number[]>([]);
  // 是否已成功加载，避免重复请求
  const loaded = ref(false);
  // 进行中的请求，用于并发去重（非响应式）
  let pending: Promise<void> | null = null;

  // 判定用 Set，避免模板中逐行 includes 造成 O(n) 开销
  const authUserSet = computed(() => new Set(authUserIds.value.map(Number)));

  /**
   * @description 判断指定人员是否在可编辑人员列表内
   */
  const isAuthUser = (id: any): boolean => {
    if (id === null || id === undefined || id === "") return false;
    return authUserSet.value.has(Number(id));
  };

  /**
   * @description 加载可编辑人员列表，已加载或加载中均不会重复请求
   */
  const ensureLoaded = (): Promise<void> => {
    if (loaded.value) return Promise.resolve();
    if (pending) return pending;
    pending = roleApi
      .getAuthUserList()
      .then((res: any) => {
        if (res.code === 200) {
          authUserIds.value = Array.isArray(res.data) ? res.data : [];
          loaded.value = true;
        }
      })
      .catch((error: any) => {
        console.error("获取本人可编辑人员列表失败:", error);
      })
      .finally(() => {
        pending = null;
      });
    return pending;
  };

  /**
   * @description 强制重新加载（代理关系变更后调用）
   */
  const refreshAuthUserStore = (): Promise<void> => {
    loaded.value = false;
    return ensureLoaded();
  };

  /**
   * @description 清空（退出登录时调用）
   */
  const resetAuthUserStore = () => {
    authUserIds.value = [];
    loaded.value = false;
    pending = null;
  };

  return {
    authUserIds,
    authUserSet,
    loaded,
    isAuthUser,
    ensureLoaded,
    refreshAuthUserStore,
    resetAuthUserStore,
  };
});
