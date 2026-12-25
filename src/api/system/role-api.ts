import { http } from "@/axios/service";
import {
  RoleSearchForm,
  RoleDelete,
  RoleFormData,
  MemberSearch,
  RoleUpdate,
  RoleMemberAdd,
  RoleMemberEdit,
} from "@/types/system/role-type";

export const roleApi = {
  // 获取角色列表
  getRoleList: (data: RoleSearchForm) => {
    return http.post("/auth/getRoleList", data);
  },
  // 新增角色
  addRole: (data: RoleFormData) => {
    return http.post("/auth/addRole", data);
  },
  // 删除角色
  delRole: (data: RoleDelete) => {
    return http.post("/auth/delRole", data);
  },
  // 修改角色
  editRole: (data: RoleUpdate) => {
    return http.post("/auth/editRole", data);
  },

  // 获取角色对应的成员列表
  getRoleMemberList: (data: { roleId: number | string }) => {
    return http.post("/auth/getRoleMemberList", data);
  },
  // 修改角色成员
  editRoleMember: (data: RoleMemberEdit) => {
    return http.post("/auth/editRoleMember", data);
  },
  // 删除角色成员
  delRoleMember: (data: { id: number; isDel: boolean }) => {
    return http.post("/auth/delRoleMember", data);
  },
  // 添加角色成员
  addRoleMember: (data: RoleMemberAdd) => {
    return http.post("/auth/addRoleMember", data);
  },
  /**
   * @name 获取人员列表（树形结构）
   * @param data.empId 人员id
   * @param data.empName 人员名称
   * @param data.isIncludeLeave 是否包含离职人员
   */
  getEmpTree: (data: MemberSearch) => {
    return http.post("/emp/getEmpTree", data);
  },
  /**
   * @name 获取人员列表（扁平结构）
   * @param data.empId 人员id
   * @param data.empName 人员名称
   * @param data.isIncludeLeave 是否包含离职人员
   */
  getEmpList: (data: MemberSearch) => {
    return http.post("/emp/getEmpList", data);
  },

  // 获取角色对应的菜单权限
  getRoleMenuPowerList: (data: { roleId: number | string }) => {
    return http.post("/auth/getRoleMenuPowerList", data);
  },
  // 保存角色对应的菜单权限
  editRoleMenuPowerList: (data: any) => {
    return http.post("/auth/editRoleMenuPowerList", data);
  },

  // 获取角色对应的组织权限
  getRoleDataPowerDeptList: (data: { roleId: number | string }) => {
    return http.post("/auth/getRoleDataPowerDeptList", data);
  },
  // 保存角色对应的组织权限
  editRoleDataPowerDeptList: (data: any) => {
    return http.post("/auth/editRoleDataPowerDeptList", data);
  },
  // 获取角色对应的项目权限
  getRoleDataPowerProjList: (data: { roleId: number | string }) => {
    return http.post("/auth/getRoleDataPowerProjList", data);
  },
  /**
   * @name 保存角色对应的项目权限
   * @param data.roleId 角色id
   * @param data.isSuper 是否是超级管理员
   * @param data.listProj 项目数据权限列表
   */
  editRoleDataPowerProjList: (data: any) => {
    return http.post("/auth/editRoleDataPowerProjList", data);
  },
  // 获取角色对应的专业权限
  getRoleDataPowerMajorList: (data: {
    roleId: number | string;
    isSuper: boolean;
  }) => {
    return http.post("/auth/getRoleDataPowerMajorList", data);
  },
  // 保存角色对应的专业权限
  editRoleDataPowerMajorList: (data: any) => {
    return http.post("/auth/editRoleDataPowerMajorList", data);
  },
  // 获取角色对应的人员权限
  getRoleDataPowerUserList: (data: { roleId: number | string }) => {
    return http.post("/auth/getRoleDataPowerUserList", data);
  },
  // 保存角色对应的人员权限
  editRoleDataPowerUserList: (data: any) => {
    return http.post("/auth/editRoleDataPowerUserList", data);
  },
  // 获取组织类型列表
  getDataTypeList: () => {
    // return http.post("/emp/getDataTypeList");
    return http.post("/mainData/getDataTypeList");
  },
  // 获取角色项目查看权限列表
  getRoleDataPowerProjViewList: (data: { roleId: number }) => {
    return http.post("/auth/getRoleDataPowerProjViewList", data);
  },
  /**
   * @name 修改角色项目查看权限列表
   * @param data.roleId 角色id
   * @param data.isSuper 是否是超级管理员
   * @param data.listProjView 项目查看列表
   */
  editRoleDataPowerProjViewList: (data: any) => {
    return http.post("/auth/editRoleDataPowerProjViewList", data);
  },
  // 获取角色合同分类权限列表
  getRoleDataPowerConTypeList: (data: {
    roleId: number;
    isSuper?: boolean;
  }) => {
    return http.post("/auth/getRoleDataPowerConTypeList", data);
  },
  /**
   * @name 修改角色合同分类权限列表
   * @param data.roleId 角色id
   * @param data.isSuper 是否是超级管理员
   * @param data.listConType 合同分类数据列表
   */
  editRoleDataPowerConTypeList: (data: any) => {
    return http.post("/auth/editRoleDataPowerConTypeList", data);
  },
  /**
   * @name 获取本人可编辑人员ID列表
   */
  getAuthUserList: () => {
    return http.post("/auth/getAuthUserList");
  },
};
