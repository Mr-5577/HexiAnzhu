<!-- 文件上传组件 -->
<template>
  <el-upload ref="uploadRef" class="base-upload" :action="uploadUrl" :headers="headers" :file-list="internalFileList"
    :multiple="multiple" :limit="limit" :accept="accept" :before-upload="handleBeforeUpload" :on-success="handleSuccess"
    :on-error="handleError" :on-remove="handleRemove" :on-exceed="handleExceed" :on-preview="handlePreview"
    :disabled="disabled">
    <template #trigger>
      <el-button :link="isLink" :size="size" :type="buttonType" :loading="isUploading" :disabled="disabled">
        <el-icon v-if="showIcon">
          <Upload />
        </el-icon>
        {{ buttonText }}
      </el-button>
    </template>
    <template #tip>
      <div v-if="showTip" class="el-upload__tip">
        {{ tipTextComputed }}
      </div>
    </template>
    <!-- 自定义文件条目：文件名后跟 预览/下载 按钮，移除按钮在最后 -->
    <template #file="{ file }">
      <li class="el-upload-list__item is-success">
        <span class="file-item-name" :title="file.name">
          <el-icon>
            <Document />
          </el-icon>
          {{ file.name }}
        </span>
        <el-tooltip content="预览" placement="top">
          <el-icon class="file-item-action" @click="handlePreview(file)">
            <View />
          </el-icon>
        </el-tooltip>
        <el-tooltip content="下载" placement="top">
          <el-icon class="file-item-action" @click="handleDownload(file)">
            <Download />
          </el-icon>
        </el-tooltip>
        <el-tooltip v-if="!disabled" content="移除" placement="top">
          <el-icon class="file-item-close" @click="handleRemove(file, [])">
            <Close />
          </el-icon>
        </el-tooltip>
      </li>
    </template>
  </el-upload>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { Document, Download, View } from "@element-plus/icons-vue";
import { ElMessage } from "element-plus";
import type { UploadFile, UploadProps } from "element-plus";
import { getApiBaseUrl } from "@/utils/config";
import { buildFileUrl, buildPreviewUrl, isOnlinePreview } from "@/utils/file-path-util";
import { commonApi } from "@/api/cost/common-api";

// 附件信息接口
interface AnnexInfo {
  id: number;
  annexName: string;
  annexSize?: number;
  annexPath?: string;
  annexUrl?: string;
  annexExt?: string;
  [key: string]: any;
}

interface FileItem extends UploadFile {
  id?: number;
  annexName?: string;
  annexPath?: string;
  annexUrl?: string;
  annexSize?: number;
}

const props = withDefaults(
  defineProps<{
    /** 附件完整信息列表 */
    fileList?: AnnexInfo[];
    /** 是否多选 */
    multiple?: boolean;
    /** 最大上传数量 */
    limit?: number;
    /** 接受的文件类型 */
    accept?: string;
    /** 是否不限制文件格式 */
    unrestricted?: boolean;
    /** 最大文件大小(MB) */
    maxSize?: number;
    /** 上传地址 */
    action?: string;
    /** 是否禁用 */
    disabled?: boolean;
    /** 是否显示提示 */
    showTip?: boolean;
    /** 自定义提示文本 */
    tipText?: string;
    /** 按钮文本 */
    buttonText?: string;
    /** 是否显示上传图标 */
    showIcon?: boolean;
    /** 上传按钮尺寸 */
    size?: "small" | "default" | "large";
    /** 是否为链接样式 */
    isLink?: boolean;
    /** 按钮类型 */
    buttonType?:
    | "primary"
    | "success"
    | "warning"
    | "danger"
    | "info"
    | "default";
  }>(),
  {
    fileList: () => [],
    multiple: false,
    limit: 9,
    accept: ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.txt,.zip,.rar,.7z",
    unrestricted: false, // 默认不开启
    maxSize: 100,
    action: "/system/uploadFile",
    disabled: false,
    showTip: true,
    tipText: "",
    buttonText: "选择文件",
    showIcon: true,
    size: "default",
    isLink: false,
    buttonType: "default",
  },
);

const emit = defineEmits<{
  (e: "update:fileList", value: AnnexInfo[]): void;
  (e: "success", file: AnnexInfo): void;
  (e: "remove", file: AnnexInfo): void;
}>();

const uploadRef = ref();
const uploadingCount = ref(0);
const isUploading = computed(() => uploadingCount.value > 0);

// 请求头
const headers = computed(() => ({
  Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
}));

// 上传地址
const uploadUrl = computed(() => {
  const baseUrl = getApiBaseUrl() || "";
  return baseUrl + props.action;
});

// 提示文本
const tipTextComputed = computed(() => {
  if (props.tipText) return props.tipText;
  if (props.unrestricted) {
    return `单个文件不超过 ${props.maxSize}MB，最多上传 ${props.limit} 个文件`;
  }
  return `支持 ${props.accept} 格式，单个文件不超过 ${props.maxSize}MB，最多上传 ${props.limit} 个文件`;
});

/**
 * 核心方法：将 AnnexInfo 转换为 UploadFile 格式
 * 自动生成 url 字段，无需父组件处理
 */
const convertToUploadFile = (annex): UploadFile => {
  return {
    ...annex,
    name: annex.annexName,
    // 外链附件后端 annexPath 已是完整 URL（同时 annexUrl 也有值），本地附件仍为相对路径
    url: annex.annexPath || annex.annexUrl,
  };
};

/**
 * 内部文件列表（自动转换）
 */
const internalFileList = computed(() => {
  return props.fileList.map(convertToUploadFile);
});

// 上传前校验
const handleBeforeUpload: UploadProps["beforeUpload"] = (file) => {
  // console.log("handleBeforeUpload", file);
  // 检查数量限制
  const successFiles = props.fileList.filter((f) => f.id);
  if (successFiles.length >= props.limit) {
    ElMessage.warning(`最多只能上传 ${props.limit} 个文件`);
    return false;
  }

  // 检查文件大小
  const isLtMax = file.size / 1024 / 1024 < props.maxSize;
  if (!isLtMax) {
    ElMessage.error(`文件 ${file.name} 大小不能超过 ${props.maxSize}MB！`);
    return false;
  }

  // 只有在非无限制模式下才检查文件类型
  if (!props.unrestricted) {
    const acceptTypes = props.accept
      .split(",")
      .map((t) => t.trim().toLowerCase());
    const fileExt = "." + file.name.split(".").pop()?.toLowerCase();
    if (!acceptTypes.includes(fileExt)) {
      ElMessage.error(`文件 ${file.name} 格式不支持，只支持 ${props.accept}`);
      return false;
    }
  }

  uploadingCount.value++;
  return true;
};

// 上传成功
const handleSuccess: UploadProps["onSuccess"] = (res, file) => {
  uploadingCount.value--;
  // 文件上传成功返回的结构数据
  // const res = {
  //   code: 200,
  //   message: "success",
  //   data: {
  //     id: 5,
  //     annexName: "附件1.xls",
  //     annexSize: 20992,
  //     annexMd5: "fe1cb77a59d6e88424d838313c3cd8ce",
  //     annexPath:
  //       "D:\\annex\\temporary\\20260707\\fe1cb77a59d6e88424d838313c3cd8ce.xls",
  //     annexExt: "xls",
  //     uploadStatus: 0, // 文件状态，0-临时文件 1-正式文件
  //     expireTime: "2026-07-22T15:38:30.1855396",
  //     createDate: "2026-07-07T15:38:30.185",
  //     createId: 15,
  //   },
  // };
  if (res.code === 200 && res.data) {
    const { data } = res;

    // 构建新的附件信息
    const newAnnex: AnnexInfo = {
      id: data.id,
      name: data.annexName || file.name, // 文件名称
      url: data.annexPath, // 文件名称
      annexName: data.annexName || file.name, // 文件名称
      annexPath: data.annexPath, // 文件路径
      annexSize: data.annexSize, // 文件尺寸
      annexExt: data.annexExt, // 文件类型
      uploadStatus: data.uploadStatus, // 文件状态，0-临时文件 1-正式文件
    };

    // 通知父组件更新列表
    emit("success", newAnnex);
    ElMessage.success(`${file.name} 上传成功`);
  } else {
    ElMessage.error(res.message || `${file.name} 上传失败`);
  }
};

// 上传失败
const handleError: UploadProps["onError"] = (_, file) => {
  uploadingCount.value--;
  ElMessage.error(`${file.name} 上传失败`);
};

// 移除文件
const handleRemove: UploadProps["onRemove"] = (file, fileData) => {
  // console.log("handleRemove", file, fileData);
  if (props.disabled) {
    ElMessage.warning("当前处于禁用状态，无法删除文件");
    return;
  }
  const fileId = (file as FileItem).id;
  if (fileId) {
    const newFileList = props.fileList.filter((f) => f.id !== fileId);
    emit("update:fileList", newFileList);

    const removedFile = props.fileList.find((f) => f.id === fileId);
    if (removedFile) {
      emit("remove", removedFile);
    }
  }
};

// 预览文件
const handlePreview: UploadProps["onPreview"] = (file: any) => {
  const filePath = file?.annexPath || file?.annexUrl;
  if (!filePath) {
    ElMessage.warning("文件路径不存在，无法预览");
    return;
  }
  // 判断文件是否走在线预览服务，其余文件直接打开原始地址
  if (isOnlinePreview(filePath)) {
    const previewUrl = buildPreviewUrl(filePath);
    if (!previewUrl) {
      ElMessage.warning("文件路径不存在，无法预览");
      return;
    }
    window.open(previewUrl, "_blank");
  } else {
    window.open(buildFileUrl(filePath), "_blank");
  }
};

// 下载文件
const handleDownload = async (file: any) => {
  if (file.id) {
    try {
      await commonApi.downloadAnnex({ annexId: file.id });
      await new Promise((resolve) => setTimeout(resolve, 3000));
    } catch (error) {
      console.error("下载失败:", error);
    }
  } else {
    ElMessage.warning("暂无附件ID，无法下载");
  }
};

// 超出数量限制
const handleExceed: UploadProps["onExceed"] = () => {
  ElMessage.warning(`最多只能上传 ${props.limit} 个文件`);
};

// 清空所有文件
const clearFiles = () => {
  emit("update:fileList", []);
};

// 暴露触发文件选择的方法
const triggerFileSelect = () => {
  if (props.disabled) return;
  // 获取 el-upload 内部的 input 元素并触发点击
  const uploadInstance = uploadRef.value;
  if (uploadInstance) {
    // 方式1：通过 el-upload 的内部方法
    if (typeof uploadInstance.handleClick === "function") {
      uploadInstance.handleClick();
    } else {
      // 方式2：查找内部的 input 元素
      const input = uploadInstance.$el?.querySelector('input[type="file"]');
      if (input) {
        input.click();
      }
    }
  }
};

// 暴露方法
defineExpose({
  clearFiles,
  submit: () => uploadRef.value?.submit(),
  triggerFileSelect,
  uploadRef,
});
</script>

<style lang="scss" scoped>
// ✅ 组件根节点约束：base-upload 常被放进外层 flex 容器（如 el-form-item__content），
// 作为 flex 子项默认 min-width:auto 不收缩，长文件名会把整个组件撑宽、导致整行溢出，
// 条目内的省略号也随之失效。min-width:0 允许根节点跟随父容器收缩，max-width:100% 兜底。
.base-upload {
  min-width: 0;
  max-width: 100%;
}

:deep(.el-upload) {
  display: block;
}

:deep(.el-upload-list) {
  margin-top: 12px;

  .el-upload-list__item {
    width: 100%;
    transition: all 0.3s;
    display: flex;
    align-items: center;
    gap: 12px;

    &:hover {
      background-color: #f5f7fa;
    }
  }
}

// ✅ 禁用状态下隐藏删除按钮
:deep(.el-upload-list--disabled) {
  .el-upload-list__item {
    .el-upload-list__item-actions {
      .el-upload-list__item-delete {
        display: none !important;
      }
    }
  }
}

.el-upload__tip {
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}

// ✅ 自定义文件条目：文件名 + 预览/下载 按钮 + 移除按钮
.file-item-name {
  // 占满剩余宽度 → 操作按钮固定靠右对齐，名称长短不影响条目布局统一性
  flex: 1;
  // 允许 flex 收缩（默认 min-width:auto 不收缩），名称过长时截断省略，按钮始终可见
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 24px; // 单行名称与操作图标的垂直对齐
}

// 预览 / 下载操作按钮（内联图标）
.file-item-action {
  flex-shrink: 0;
  cursor: pointer;
  color: var(--el-color-primary);
  outline: none;

  &:hover {
    color: var(--el-color-primary-light-3);
  }
}

.file-item-close {
  margin-left: 6px;
  cursor: pointer;
  color: var(--el-text-color-secondary);

  &:hover {
    color: var(--el-color-danger);
  }
}
</style>
