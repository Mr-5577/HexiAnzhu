import { useRoute, useRouter } from "vue-router";
import { useTagsStore } from "@/stores/tags-store";

interface GoBackOptions {
  /** 无历史栈时的兜底路径 */
  fallback?: string;
  /** 是否使用 replace（默认 go(-1) 本身就是替换历史） */
  useReplace?: boolean;
  /** 是否需要关闭当前页 tag，默认 true */
  closeTag?: boolean;
  /** 要关闭的 tag 路径，默认取当前 route.path */
  closePath?: string;
}

export function useGoBack() {
  const route = useRoute();
  const router = useRouter();
  const tagsStore = useTagsStore();

  /** 关闭当前页 tag 并返回 */
  const goBack = (options: GoBackOptions | string = {}) => {
    const opts: GoBackOptions =
      typeof options === "string" ? { fallback: options } : options;

    const { fallback, useReplace = false, closeTag = true, closePath } = opts;

    if (closeTag) {
      tagsStore.closeTagByPath(closePath ?? route.path);
    }

    if (window.history.length > 1 && !useReplace) {
      router.go(-1);
    } else if (fallback) {
      router.replace(fallback);
    }
  };

  /** 关闭当前页 tag 并跳到指定路径（用于提交成功后跳详情/列表） */
  const goTo = (path: string, query?: Record<string, any>) => {
    tagsStore.closeTagByPath(route.path);
    router.replace({ path, query });
  };

  return { goBack, goTo };
}
