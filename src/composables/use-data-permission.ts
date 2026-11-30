import { computed } from "vue";
import { useUserStore } from "@/stores/user-store";
import { useAuthUserStore } from "@/stores/auth-user-store";

/**
 * @description 列表行数据的操作权限判断
 * 规则：本人创建 或 创建人在我代理的人员列表内
 */
export function useDataPermission() {
  const userStore = useUserStore();
  const authUserStore = useAuthUserStore();

  // 当前登录人ID
  const myUserId = computed(() => userStore.userInfo?.mdUserId);

  /**
   * @description 判断当前登录人是否可操作该行数据
   * @param row 行数据
   * @param createIdKey 创建人字段名，个别列表字段名不同时可指定
   */
  const canOperate = (row: any, createIdKey = "createId"): boolean => {
    const createId = row?.[createIdKey];
    if (createId === null || createId === undefined || createId === "") {
      return false;
    }
    // 本人创建
    const myId = myUserId.value;
    if (myId !== null && myId !== undefined && String(createId) === String(myId)) {
      return true;
    }
    // 我代理的人员创建
    return authUserStore.isAuthUser(createId);
  };

  return { canOperate, myUserId, isAuthUser: authUserStore.isAuthUser };
}
