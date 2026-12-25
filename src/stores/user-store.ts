import { defineStore } from "pinia";
import { computed, ref } from "vue";

interface UserInfo {
  isDel: boolean; // 是否删除
  id: number; // 员工ID
  mdUserId: number; // 用户ID
  empName: string; // 员工姓名（包含工号）
  empStatus: number; // 员工状态
  empNo: string; // 员工工号
  segId: number; //板块ID
  segName: string; //板块名称
  deptId: number; // 部门ID
  deptName: string; //部门
  mguId: number; //所属分部
  mguName: string; //所属分部
  managerId: number; // 上级ID
  gender: boolean; // 性别（true: 男, false: 女）
  birthday: string; // 生日（字符串格式）
  cardNo: string; // 身份证号
  mobile: string; // 手机号
  email: string; // 邮箱
  sort: number; // 排序号
  userName: string; // 用户名
}
/** 角色 */
export interface RoleItem {
  id: number;
  /** 角色名称 */
  roleName: string;
  /** 角色描述 */
  roleDesc?: string;
  /** 是否内置角色（内置角色不可删除） */
  isInner?: boolean;
  /** 是否超管角色，由后端返回 */
  isSuper?: boolean;
  /** 是否启用 */
  isEnable?: boolean;
  /** 是否已删除 */
  isDel?: boolean;
  [key: string]: any;
}

export const useUserStore = defineStore(
  "user-store",
  () => {
    const userInfo = ref<UserInfo | null>(null);
    const token = ref<string>("");
    const isFullScreen = ref<boolean>(false);
    const stateTag = ref<string>("");
    const isQueryFast = ref<boolean>(true); // 请求是否加速,初始值需要和大屏头部的加速字段值保持一致
    const empNo = ref(""); // 员工工号
    const roleList = ref<RoleItem[]>([]); // 角色列表
    const isSuperAdmin = ref<boolean>(false); // 是否是超管
    const isSubmitToOA = ref<boolean>(true); // 是否提交到OA，默认提交到OA

    const setUserInfo = (info: UserInfo) => {
      userInfo.value = info;
    };

    const setToken = (newToken: string) => {
      token.value = newToken;
    };

    const clearUserInfo = () => {
      userInfo.value = null;
      token.value = "";
    };

    const setFullScreen = (flag: boolean) => {
      isFullScreen.value = flag;
    };

    const setStateTag = (stateVal: string) => {
      stateTag.value = stateVal;
    };
    const setQueryFast = (state: boolean) => {
      isQueryFast.value = state;
    };
    const setEmpNo = (num: string) => {
      empNo.value = num;
    };
    const setRoleList = (data: RoleItem[]) => {
      roleList.value = data || [];
      // 判断当前用户是否是超管
      isSuperAdmin.value = (roleList.value ?? []).some((role) => role.isSuper);
    };
    //  resetUserStore 方法
    const resetUserStore = () => {
      userInfo.value = null;
      token.value = "";
      isFullScreen.value = false;
      stateTag.value = "";
      isQueryFast.value = true;
      empNo.value = "";
      roleList.value = [];
      isSuperAdmin.value = false;
      isSubmitToOA.value = true;
    };

    return {
      // 数据
      userInfo,
      token,
      isFullScreen,
      stateTag,
      isQueryFast,
      empNo,
      roleList,
      isSuperAdmin,
      isSubmitToOA,

      // 方法
      setUserInfo,
      setToken,
      clearUserInfo,
      setFullScreen,
      setStateTag,
      setQueryFast,
      setEmpNo,
      setRoleList,
      resetUserStore,
    };
  },
  {
    // persist: true, // 添加持久化配置
    persist: {
      key: "user-store", // 存储的 key，可选
      storage: localStorage, // 默认 localStorage，可选
      pick: [
        "token",
        "userInfo",
        "isFullScreen",
        "empNo",
        "isQueryFast",
        "stateTag",
      ], // 只持久化这些字段
    },
  },
);
