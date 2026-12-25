import { http } from "@/axios/service";

export const userMangeApi = {
  /**
   * @name 用户列表
   * @param data.userId 员工id
   * @param data.empName 员工姓名
   * @param data.empStatus 员工状态  0试用  1正式  2离职
   */
  getUserList: (data: {
    userId?: number | string;
    empName?: string;
    empStatus?: number;
  }) => {
    return http.post("/auth/user/list", data);
  },
  /**
   * @name 获取员工角色列表
   * @param data.userId 员工id
   * @param data.empName 员工姓名
   * @param data.empStatus 员工状态  0试用  1正式  2离职
   */
  getMemberRoleList: (data: {
    userId: number | string;
    empName?: string;
    empStatus?: number;
  }) => {
    return http.post("/auth/user/getMemberRoleList", data);
  },
  /**
   * @name 添加员工角色
   * @param data.id 角色成员行ID
   * @param data.roleId 角色ID
   * @param data.userId 员工ID
   */
  addMemberRole: (data: { id?: number; roleId: number; userId: number }) => {
    return http.post("/auth/user/addMemberRole", data);
  },
  /**
   * @name 修改员工角色
   * @param data.id 角色成员行ID
   * @param data.roleId 角色ID
   * @param data.userId 员工ID
   */
  editMemberRole: (data: { id: number; roleId: number; userId: number }) => {
    return http.post("/auth/user/editMemberRole", data);
  },
  /**
   * @name 删除员工角色
   * @param data.id 角色成员行ID
   * @param data.roleId 角色ID
   * @param data.userId 员工ID
   */
  delMemberRole: (data: { id: number; roleId: number; userId: number }) => {
    return http.post("/auth/user/delMemberRole", data);
  },
  /**
   * @name 重置员工密码为身份证后6位
   * @param data.userId 员工ID
   * @param data.empName 姓名
   * @param data.empStatus 状态 0试用  1正式  2离职
   */
  resetUserPsw: (data: {
    empStatus: number;
    empName?: string;
    userId: number;
  }) => {
    return http.post("/auth/user/resetPsw", data);
  },
  /**
   * @name 获取员工查看项目权限列表
   * @param data.userId 员工ID
   * @param data.empName 姓名
   * @param data.empStatus 状态 0试用  1正式  2离职
   */
  getMemberDataPowerProjViewList: (data: {
    empStatus: number;
    empName?: string;
    userId: number;
  }) => {
    return http.post("/auth/user/getMemberDataPowerProjViewList", data);
  },
  /**
   * @name 获取员工选择项目权限列表
   * @param data.userId 员工ID
   * @param data.empName 姓名
   * @param data.empStatus 状态 0试用  1正式  2离职
   */
  getMemberDataPowerProjList: (data: {
    empStatus: number;
    empName?: string;
    userId: number;
  }) => {
    return http.post("/auth/user/getMemberDataPowerProjList", data);
  },
  /**
   * @name 人员同步
   */
  syncUserFromOa: () => {
    return http.post("/mainData/syncUserFromOa");
  },
};
