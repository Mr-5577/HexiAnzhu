<!-- 个人中心 -->
<template>
  <div class="user-container">
    <el-row :gutter="10" class="user-row">
      <!-- 左侧：个人信息卡片 -->
      <el-col :span="6" :xs="24" class="user-col user-col--left">
        <el-card class="box-card">
          <template #header>
            <div class="clearfix">
              <span>个人信息</span>
            </div>
          </template>
          <div>
            <!-- 头像区域 -->
            <div class="text-center">
              <user-avatar />
            </div>
            <!-- 用户信息列表 -->
            <ul class="list-group list-group-striped">
              <li class="list-group-item">
                <div class="pull-left">
                  <el-icon>
                    <User />
                  </el-icon>
                  <span>用户名称</span>
                </div>
                <!-- title 用于长文本悬浮提示，避免内容被省略后无法查看 -->
                <div class="pull-right" :title="userInfo.empName">{{ userInfo.empName }}</div>
              </li>
              <li class="list-group-item">
                <div class="pull-left">
                  <el-icon>
                    <Iphone />
                  </el-icon>
                  <span>手机号码</span>
                </div>
                <div class="pull-right" :title="userInfo.mobile">{{ userInfo.mobile }}</div>
              </li>
              <li class="list-group-item">
                <div class="pull-left">
                  <el-icon>
                    <Message />
                  </el-icon>
                  <span>用户邮箱</span>
                </div>
                <div class="pull-right" :title="userInfo.email">{{ userInfo.email }}</div>
              </li>
              <li class="list-group-item">
                <div class="pull-left">
                  <el-icon>
                    <OfficeBuilding />
                  </el-icon>
                  <span>所属部门</span>
                </div>
                <div class="pull-right" :title="userInfo.deptName">
                  {{ userInfo.deptName }}
                </div>
              </li>
            </ul>
          </div>
        </el-card>
      </el-col>
      <!-- 右侧：基本资料（我的角色 / 修改密码） -->
      <el-col :span="18" :xs="24" class="user-col user-col--right">
        <el-card>
          <template #header>
            <div class="clearfix">
              <span>基本资料</span>
            </div>
          </template>
          <el-tabs v-model="selectedTab" class="user-tabs">
            <el-tab-pane label="我的角色" name="roleInfo">
              <RoleInfo />
            </el-tab-pane>
            <el-tab-pane label="修改密码" name="resetPwd">
              <ResetPwd />
            </el-tab-pane>
            <el-tab-pane label="登录令牌" name="userKey">
              <UserKey />
            </el-tab-pane>
            <el-tab-pane label="超管模式" name="superAdmin" v-if="currentIsSuperAdmin">
              <div>
                <el-alert class="tip" type="warning" :closable="false" title=""
                  description="此处的超管模式仅用于前端控制，不会影响后端权限判断" />
                <el-switch v-model="isSuperAdmin" active-text="启用超管模式" inactive-text="禁用超管模式"
                  style="--el-switch-on-color: #13ce66; --el-switch-off-color: #ff4949" />
              </div>
              <div v-if="showOaSubmitSwitch">
                <el-alert class="tip" type="warning" :closable="false" title=""
                  description="开发/测试环境下，控制ERP单据提交操作是否提交到OA" />
                <el-switch v-model="isSubmitToOA" active-text="提交数据到OA" inactive-text="不提交数据到OA"
                  style="--el-switch-on-color: #13ce66; --el-switch-off-color: #ff4949" />
              </div>
            </el-tab-pane>
          </el-tabs>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from "vue";
import { useRoute } from "vue-router";
import UserAvatar from "./user-avatar.vue";
import RoleInfo from "./role-info.vue";
import ResetPwd from "./reset-pwd.vue";
import UserKey from "./user-key.vue";
import { useUserStore } from "@/stores/user-store";
import { isTest, isDev } from "@/utils/config";

const userStore = useUserStore();

const userInfo = computed(() => userStore.userInfo);

// 组件name，需要和菜单配置里面的name一致
defineOptions({ name: "user" });

const route = useRoute();
const selectedTab = ref<string>("roleInfo");

// 当前用户是否是超管，这个由角色来定义，不随前端更改而变化
const currentIsSuperAdmin = computed(() => userStore.roleList?.some((role) => role?.isSuper));

// 是否开启超管模式，这个是前端的超管状态，由超管用户自己控制，此状态仅作为前端的权限控制依据，不会影响后端的权限判断
const isSuperAdmin = computed({
  get: () => userStore.isSuperAdmin,
  set: (value: boolean) => { userStore.isSuperAdmin = value },
});

// 开发/测试环境才显示“提交数据到OA”开关
const showOaSubmitSwitch = isTest() || isDev();

// 单据是否提交到OA，开发/测试环境下由超管用户自己控制，此状态仅用来判断单据的提交
const isSubmitToOA = computed({
  get: () => userStore.isSubmitToOA,
  set: (value: boolean) => { userStore.isSubmitToOA = value },
});

onMounted(() => {
  const activeTab = route.params?.activeTab as string;
  if (activeTab) {
    selectedTab.value = activeTab;
  }
});
</script>

<style lang="scss" scoped>
.user-container {
  padding: 20px;
  background-color: #fff;
  height: 100%;
  // 使用 border-box，避免 padding 把高度撑破
  box-sizing: border-box;

  // 统一卡片外观：圆角 + 轻阴影 + 悬浮反馈
  :deep(.el-card) {
    border-radius: 10px;
    border: 1px solid #ebeef5;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
    transition: box-shadow 0.3s ease;

    &:hover {
      box-shadow: 0 4px 18px rgba(0, 0, 0, 0.08);
    }
  }

  // 卡片头部：轻微渐变背景，让标题更醒目
  :deep(.el-card__header) {
    padding: 14px 20px;
    background: linear-gradient(90deg, #f7f9fc, #ffffff);
    border-bottom: 1px solid #ebeef5;
  }

  // 卡片主体内边距微调，避免内容贴边
  :deep(.el-card__body) {
    padding: 18px 20px;
  }

  .text-center {
    text-align: center;
    margin-bottom: 20px;
    // 头像区域加一点上内边距，视觉更舒展
    padding-top: 4px;
  }

  .list-group {
    padding: 0;
    margin: 0;
    list-style: none;

    &-striped {
      .list-group-item {
        font-size: 14px;

        .pull-left {
          display: flex;
          align-items: center;
          // 左侧标签不参与压缩，保证图标 + 文字完整显示
          flex-shrink: 0;
        }
      }
    }

    &-item {
      padding: 12px 8px;
      border-bottom: 1px solid #ebeef5;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-radius: 6px;
      // 行悬浮高亮，增强信息行反馈
      transition: background-color 0.2s ease;

      &:hover {
        background-color: #f5f7fa;
      }

      &:last-child {
        border-bottom: none;
      }

      .el-icon {
        margin-right: 8px;
        color: #409eff;
        font-size: 16px;
        // 图标不被压缩，保证对齐
        flex-shrink: 0;
      }

      .pull-right {
        color: #606266;
        // 长文本单行省略，避免撑破布局
        max-width: 60%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        margin-left: 12px;
        text-align: right;
      }
    }
  }

  .clearfix {
    font-size: 16px;
    font-weight: 600;
    color: #2c3e50;

    // 清除浮动（兼容旧写法）
    &:before,
    &:after {
      display: table;
      content: "";
    }

    &:after {
      clear: both;
    }
  }

  // 标签页头部与内容之间留出呼吸感
  .user-tabs {
    :deep(.el-tabs__header) {
      margin-bottom: 20px;
    }
  }
}

// 响应式：小屏（xs）下左右卡片堆叠，补充垂直间距
@media (max-width: 767px) {
  .user-container {
    padding: 12px;

    .user-col--left {
      margin-bottom: 12px;
    }
  }
}
</style>