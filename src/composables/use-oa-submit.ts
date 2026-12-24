// 开发/测试环境下，点击提交按钮是否提交到OA
import { computed } from "vue";
import { useUserStore } from "@/stores/user-store";
import { isTest, isDev } from "@/utils/config";

export const useOaSubmit = () => {
  const userStore = useUserStore();
  // 开发/测试环境且“提交数据到OA”关闭时，提交走保存接口
  const skipOaSubmit = computed(
    () => (isTest() || isDev()) && !userStore.isSubmitToOA,
  );
  return { skipOaSubmit };
};
