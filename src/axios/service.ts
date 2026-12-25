import axios, {
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import { ElMessage } from "element-plus";
import { saveAs } from "file-saver";

// 扩展 AxiosRequestConfig 和 InternalAxiosRequestConfig 类型
declare module "axios" {
  interface AxiosRequestConfig {
    // 是否显示错误消息
    showErrorMessage?: boolean;
    // 是否显示成功消息
    showSuccessMessage?: boolean;
    // 自定义错误消息
    errorMessage?: string;
    // 自定义成功消息
    successMessage?: string;
    // 是否添加 isQueryFast 参数，默认 true
    addQueryFast?: boolean;
  }

  // 扩展 InternalAxiosRequestConfig 以支持在拦截器中使用 addQueryFast
  interface InternalAxiosRequestConfig {
    // 是否添加 isQueryFast 参数，默认 true
    addQueryFast?: boolean;
  }
}

// 创建 Axios 实例
const service = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 90000,
  withCredentials: true,
});

// 请求队列，用于取消请求
const pendingRequests = new Map<string, (message: string) => void>();

// 生成请求的 key
function generateRequestKey(config: AxiosRequestConfig): string {
  const { method, url, params, data } = config;
  return [method, url, JSON.stringify(params), JSON.stringify(data)].join("&");
}

// 读取 user-store 中的加速开关
// 不做跨请求缓存：缓存在首次请求时就把值冻结了，用户在大屏切换开关（setQueryFast）后请求里仍是旧值，
// 甚至首次请求早于持久化写入时会一直是 undefined。这里每次读一次 localStorage，成本可忽略。
function getIsQueryFast(): boolean {
  try {
    const store = JSON.parse(localStorage.getItem("user-store") || "{}");
    // 与 user-store 中 isQueryFast 的初始值保持一致
    return store?.isQueryFast ?? true;
  } catch {
    return true;
  }
}

// 把 isQueryFast 合并进 query 参数（GET/DELETE、无 body 或 body 不可合并时使用），
// 已由业务传入时不覆盖
function injectQueryFastParam(params: any, isQueryFast: boolean): any {
  if (params instanceof URLSearchParams) {
    if (!params.has("isQueryFast")) {
      params.set("isQueryFast", String(isQueryFast));
    }
    return params;
  }
  if (typeof params === "string") {
    if (params.includes("isQueryFast=")) return params;
    return `${params}${params ? "&" : ""}isQueryFast=${isQueryFast}`;
  }
  if (params && typeof params === "object") {
    return params.isQueryFast === undefined
      ? { ...params, isQueryFast }
      : params;
  }
  return { isQueryFast };
}

// 从响应头中获取文件名（兼容 RFC5987 的 filename*=UTF-8''xxx 与 ASCII filename）
function getFilenameFromHeaders(headers: any): string {
  const contentDisposition =
    headers["content-disposition"] || headers["Content-Disposition"];
  if (contentDisposition) {
    // 优先解析 RFC5987 编码（支持中文）：filename*=UTF-8''xxx
    const rfc5987Match = contentDisposition.match(
      /filename\*=(?:UTF-8'')?([^;]+)/i,
    );
    if (rfc5987Match && rfc5987Match[1]) {
      try {
        return decodeURIComponent(rfc5987Match[1].trim());
      } catch {
        // 解码失败则回退到普通 filename
      }
    }
    const filenameMatch = contentDisposition.match(
      /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/,
    );
    if (filenameMatch && filenameMatch[1]) {
      let filename = filenameMatch[1].replace(/['"]/g, "").trim();
      // 处理中文文件名编码问题（%XX 形式）
      if (filename.includes("%")) {
        try {
          filename = decodeURIComponent(filename);
        } catch (e) {
          console.warn("文件名解码失败:", e);
        }
      }
      // 移除可能包含的路径
      return filename.split("/").pop() || filename;
    }
  }
  return "";
}

// 检查是否是 JSON 错误响应（仅当响应类型为 JSON 时解析，避免误判小体积正常文件）
async function checkBlobError(blob: Blob): Promise<void> {
  if (blob.type === "application/json") {
    const text = await blob.text();
    try {
      const errorData = JSON.parse(text);
      throw new Error(errorData.message || "导出文件失败");
    } catch (e) {
      // 如果不是 JSON，可能是其他错误信息
      if (text.includes("error") || text.includes("Error")) {
        throw new Error(text.slice(0, 100));
      }
    }
  }
}

// 请求拦截器
service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // 添加 Token
    const token =
      localStorage.getItem("token") || sessionStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // 判断是否需要添加 isQueryFast 参数（默认为 true）
    const shouldAddQueryFast = config.addQueryFast !== false;

    if (shouldAddQueryFast) {
      const isQueryFast = getIsQueryFast();
      const method = config.method?.toLowerCase();
      const data = config.data;
      // 普通对象才能安全合并字段（FormData、字符串、数组、Blob 等不能直接展开）
      const isPlainData =
        !!data &&
        typeof data === "object" &&
        !Array.isArray(data) &&
        !(data instanceof FormData) &&
        !(data instanceof Blob) &&
        !(data instanceof URLSearchParams);

      // isQueryFast 优先走请求体（后端用 @RequestBody 反序列化，如销售 XsBIParam），
      // query string 收不到该字段；仅在 body 不可合并时退化为 query，保证参数一定被带上。
      if (method === "get" || method === "delete") {
        // GET/DELETE 无请求体，只能走 query
        config.params = injectQueryFastParam(config.params, isQueryFast);
      } else if (data instanceof FormData) {
        // 表单上传：后端用 @RequestParam 接收
        if (!data.has("isQueryFast")) {
          data.append("isQueryFast", String(isQueryFast));
        }
      } else if (isPlainData) {
        if (data.isQueryFast === undefined) {
          config.data = { ...data, isQueryFast };
        }
      } else {
        // 无 body（undefined/null）或 body 为字符串等不可合并类型：
        // 不篡改原 body 结构，改为放进 query，确保参数随请求发出
        config.params = injectQueryFastParam(config.params, isQueryFast);
      }
    }

    // 添加请求时间戳，防止缓存
    if (config.method?.toLowerCase() === "get" && config.params) {
      config.params._t = Date.now();
    }

    // 检查并取消重复请求
    const requestKey = generateRequestKey(config);
    // 若已存在相同 key 的未完成请求，先取消旧的再发起新的，避免内存泄漏与并发覆盖
    // if (pendingRequests.has(requestKey)) {
    //   pendingRequests.get(requestKey)!("取消重复请求");
    //   pendingRequests.delete(requestKey);
    // }

    config.cancelToken = new axios.CancelToken((cancel) => {
      pendingRequests.set(requestKey, cancel);
    });

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// 响应拦截器
service.interceptors.response.use(
  (response: AxiosResponse) => {
    // 请求完成后，从 pendingRequests 中移除
    const requestKey = generateRequestKey(response.config);
    pendingRequests.delete(requestKey);

    // 如果是导出文件的响应，直接返回整个 response
    if (response.config.responseType === "blob") {
      return response;
    }

    const { data } = response;
    const resMessage = data.message;
    // 根据后端返回的 code 进行判断
    switch (data.code) {
      case 200:
        // 显示成功消息
        if (response.config.showSuccessMessage) {
          ElMessage.success(
            response.config.successMessage || resMessage || "操作成功",
          );
        }
        return data;
      case 400:
        ElMessage.error(resMessage || "业务数据异常");
        return Promise.reject(new Error(resMessage || "业务数据异常"));
      case 401:
        ElMessage.warning("登录已过期，请重新登录");
        localStorage.clear();
        sessionStorage.clear();
        setTimeout(() => {
          window.location.href = "/login";
        }, 1500);
        return Promise.reject(new Error("未授权"));
      case 403:
        ElMessage.error("没有权限访问:" + resMessage);
        return Promise.reject(new Error("禁止访问"));
      case 404:
        ElMessage.error(resMessage || "请求资源不存在");
        return Promise.reject(new Error("资源不存在"));
      case 500:
        ElMessage.error(resMessage || "服务器内部错误");
        return Promise.reject(new Error(resMessage || "服务器内部错误"));
      case 502:
        ElMessage.error("正在升级中，请稍后再试...");
        return Promise.reject(new Error("正在升级中，请稍后再试..."));
      case 503:
        ElMessage.error("服务不可用");
        return Promise.reject(new Error("服务不可用"));
      default:
        if (data.code !== 200 && response.config.showErrorMessage !== false) {
          ElMessage.error(resMessage || "请求失败");
        }
        return Promise.reject(new Error(resMessage || "Error"));
    }
  },
  (error) => {
    // 请求完成后，从 pendingRequests 中移除
    if (error.config) {
      const requestKey = generateRequestKey(error.config);
      pendingRequests.delete(requestKey);
    }

    if (axios.isCancel(error)) {
      console.log("请求被取消:", error.message);
      return Promise.reject(error);
    }

    // 处理 blob 类型的错误响应
    if (
      error.config?.responseType === "blob" &&
      error.response?.data instanceof Blob
    ) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const errorData = JSON.parse(reader.result as string);
          ElMessage.error(errorData.message || "文件操作失败");
        } catch (e) {
          ElMessage.error("文件操作失败");
        }
      };
      reader.readAsText(error.response.data);
      return Promise.reject(error);
    }
    console.log("响应err", error.response); // for debug

    if (error.response) {
      const { status, data } = error.response;
      const errorMessage = data?.message || error.message;

      switch (status) {
        case 400:
          // 传 showErrorMessage: false：不提示，走自定义提示逻辑
          if (error.config?.showErrorMessage !== false) {
            ElMessage.error(errorMessage || "业务数据异常");
          }
          // ElMessage.error(errorMessage || "业务数据异常");
          break;
        case 401:
          ElMessage.warning("登录已过期，请重新登录");
          localStorage.clear();
          sessionStorage.clear();
          setTimeout(() => {
            window.location.href = "/login";
          }, 1500);
          break;
        case 403:
          ElMessage.error("没有权限访问");
          break;
        case 404:
          ElMessage.error("请求资源不存在");
          break;
        case 408:
          ElMessage.error("请求超时");
          break;
        case 500:
          ElMessage.error(errorMessage || "服务器内部错误");
          break;
        case 502:
          ElMessage.error("升级中，请稍后再试");
          break;
        case 503:
          ElMessage.error("服务不可用");
          break;
        case 504:
          ElMessage.error("网关超时");
          break;
        default:
          if (error.config?.showErrorMessage !== false) {
            ElMessage.error(errorMessage || "网络错误");
          }
      }
    } else if (error.request) {
      ElMessage.error("网络连接失败，请检查网络");
    } else {
      ElMessage.error(error.message || "网络错误");
    }

    return Promise.reject(error);
  },
);

// 封装通用请求方法
export const http = {
  get<T = any>(
    url: string,
    params?: any,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    return service.get(url, { params, ...config }) as Promise<T>;
  },

  post<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    return service.post(url, data, config) as Promise<T>;
  },

  formPost<T = any>(
    url: string,
    data?: Record<string, any>,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const formData = new FormData();
    if (data && typeof data === "object") {
      Object.keys(data).forEach((key) => {
        const value = data[key];
        if (value !== null && value !== undefined) {
          if (value instanceof File || value instanceof Blob) {
            formData.append(key, value);
          } else if (Array.isArray(value)) {
            value.forEach((v) => formData.append(`${key}[]`, String(v)));
          } else if (typeof value === "object") {
            formData.append(key, JSON.stringify(value));
          } else {
            formData.append(key, String(value));
          }
        } else {
          formData.append(key, "");
        }
      });
    }

    return this.post(url, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      ...config,
    });
  },

  put<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    return service.put(url, data, config) as Promise<T>;
  },

  patch<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    return service.patch(url, data, config) as Promise<T>;
  },

  delete<T = any>(
    url: string,
    params?: any,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    return service.delete(url, { params, ...config }) as Promise<T>;
  },

  // 上传文件
  upload<T = any>(
    url: string,
    formData: FormData,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    return service.post(url, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      ...config,
    }) as Promise<T>;
  },

  // 下载文件（直接下载）
  async download(
    url: string,
    params?: any,
    filename?: string,
    config?: AxiosRequestConfig,
  ): Promise<Blob> {
    const response = await service.get(url, {
      params,
      responseType: "blob",
      ...config,
    });
    const blob = response.data;
    // 检查是否是错误响应
    await checkBlobError(blob);
    const finalFilename =
      filename || getFilenameFromHeaders(response.headers) || "文件";
    saveAs(blob, finalFilename);
    return await blob;
  },

  // 导出文件（支持 POST 请求和更复杂的参数）
  async exportFile(
    url: string,
    data?: any,
    filename?: string,
    method: "get" | "post" = "post",
    config?: AxiosRequestConfig,
  ): Promise<Blob> {
    const requestConfig: AxiosRequestConfig = {
      responseType: "blob",
      ...config,
    };

    let request: Promise<AxiosResponse>;

    if (method === "get") {
      request = service.get(url, { params: data, ...requestConfig });
    } else {
      request = service.post(url, data, requestConfig);
    }

    const response = await request;
    const blob = response.data;
    // 检查是否是错误响应
    await checkBlobError(blob);
    const finalFilename =
      filename || getFilenameFromHeaders(response.headers) || "export";
    saveAs(blob, finalFilename);
    return await blob;
  },

  // 获取文件 Blob 对象（不直接下载，用于预览等场景）
  getFileBlob(
    url: string,
    params?: any,
    config?: AxiosRequestConfig,
  ): Promise<Blob> {
    return service
      .get(url, {
        params,
        responseType: "blob",
        ...config,
      })
      .then(async (response) => {
        const blob = response.data;

        // 检查是否是错误响应
        await checkBlobError(blob);

        return blob;
      });
  },

  // 带进度回调的导出
  async exportWithProgress(
    url: string,
    data: any,
    filename: string,
    onProgress?: (progress: number) => void,
    method: "get" | "post" = "post",
  ): Promise<Blob> {
    const response = await service.request({
      url,
      method,
      data: method === "post" ? data : undefined,
      params: method === "get" ? data : undefined,
      responseType: "blob",
      onDownloadProgress: (progressEvent_1) => {
        if (onProgress && progressEvent_1.total) {
          const progress_1 =
            (progressEvent_1.loaded / progressEvent_1.total) * 100;
          onProgress(Math.round(progress_1));
        }
      },
    });
    const blob = response.data;
    // 检查是否是错误响应
    await checkBlobError(blob);
    const finalFilename =
      filename || getFilenameFromHeaders(response.headers) || "export";
    saveAs(blob, finalFilename);
    return await blob;
  },
};

// 取消请求
export const cancelRequest = (key: string) => {
  if (pendingRequests.has(key)) {
    pendingRequests.get(key)!("手动取消请求");
    pendingRequests.delete(key);
  }
};

// 取消所有 pending 的请求
export const cancelAllRequests = () => {
  pendingRequests.forEach((cancel, key) => {
    cancel("取消所有请求");
    pendingRequests.delete(key);
  });
};

// 获取所有 pending 的请求
export const getPendingRequests = () => {
  return Array.from(pendingRequests.keys());
};

export default service;
