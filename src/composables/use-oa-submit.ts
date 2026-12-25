// 开发/测试环境下，点击提交按钮是否提交到OA
import { computed } from "vue";
import { useUserStore } from "@/stores/user-store";
import { isTest, isDev } from "@/utils/config";

export const useOaSubmit = () => {
  const userStore = useUserStore();
  // 提交按钮是否提交到OA，开发/测试环境下，默认提交到OA，isSubmitToOA为false时，不提交到OA
  const skipOaSubmit = computed(
    () => (isTest() || isDev()) && !userStore.isSubmitToOA,
  );
  return { skipOaSubmit };
};
