import { computed } from "vue";
import { useUserStore } from "@/stores/user-store";
import { useAuthUserStore } from "@/stores/auth-user-store";

/**
 * @description canOperate 的选项
 */
export interface CanOperateOptions {
  /** 创建人字段名，列表字段名不同时可指定，默认 createId */
  createIdKey?: string;
  /** 状态字段名，默认 status，仅在传入 allowStatus 时生效 */
  statusKey?: string;
  /**
   * 允许操作的状态值，不传则不做状态校验
   * 单据不处于这些状态时一律不可操作
   */
  allowStatus?: Array<string | number>;
}

/**
 * @description 列表行数据的操作权限判断
 * 规则（按顺序短路）：
 * 1. 超管模式开启时可操作所有数据
 * 2. 状态校验：传了 allowStatus 时，状态不在允许范围内直接不可操作
 * 3. 创建人 ID 缺失则不可操作
 * 4. 本人创建 或 创建人在我代理的人员列表内
 */
export function useDataPermission() {
  const userStore = useUserStore();
  const authUserStore = useAuthUserStore();

  // 当前登录人ID
  const myUserId = computed(() => userStore.userInfo?.mdUserId);
  // 超管模式是否开启（超管用户在前端打开的开关，不是"是否超管角色"）
  const isSuperAdmin = computed(() => userStore.isSuperAdmin);

  /**
   * @description 判断当前登录人是否可操作该行数据
   * @param row 行数据
   * @param options 选项：创建人字段名、状态字段名、允许操作的状态值
   * @example
   * // 仅草稿（status = 0）可编辑/删除
   * canOperate(row, { allowStatus: [0] })
   * // 状态字段名不同的列表
   * canOperate(row, { statusKey: "conStatus", allowStatus: [0] })
   * // 只看数据归属，不看状态
   * canOperate(row)
   */
  const canOperate = (row: any, options: CanOperateOptions = {}): boolean => {
    const { createIdKey = "createId", statusKey = "status", allowStatus } = options;

    // 1. 超级管理员可操作所有数据
    if (isSuperAdmin.value) {
      return true;
    }
    // 2. 状态校验：不在允许的状态内则不可操作
    if (allowStatus && allowStatus.length > 0) {
      const status = row?.[statusKey];
      const statusAllowed = allowStatus.some((item) => String(item) === String(status));
      if (!statusAllowed) return false;
    }
    // 3. 没有创建人ID字段，无法判断权限，默认不可操作
    const createId = row?.[createIdKey];
    if (createId === null || createId === undefined || createId === "") {
      return false;
    }
    // 4. 本人创建
    const myId = myUserId.value;
    if (myId !== null && myId !== undefined && String(createId) === String(myId)) {
      return true;
    }
    // 5. 我代理的人员创建
    return authUserStore.isAuthUser(createId);
  };

  return { canOperate, myUserId, isAuthUser: authUserStore.isAuthUser };
}
