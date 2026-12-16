/**
 * 文件路径处理工具
 */

// 附件访问服务地址
const ANNEX_BASE_URL =
  import.meta.env.VITE_ANNEX_BASE_URL || "http://annex.hexianzhu.com:9090";

// 在线预览服务地址（kkFileView）
const PREVIEW_BASE_URL = "https://online.hexianzhu.com";

// 需要走在线预览服务的文件后缀
const PREVIEW_OFFICE_EXTS = [
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "pdf",
  "jpg",
  "jpeg",
  "png",
];
/**
 * 规范化文件路径：将反斜杠 \ 替换为正斜杠 /
 */
const normalizeFilePath = (filePath: string): string => {
  if (!filePath) return "";
  // 将所有反斜杠替换为正斜杠
  return filePath.replace(/\\/g, "/");
};

/**
 * 构建完整的附件访问URL
 * @param filePath 文件路径
 * @returns 完整的URL
 */
export const buildFileUrl = (filePath: string): string => {
  if (!filePath) return "";

  // 1. 规范化路径（替换反斜杠）
  let normalizedPath = normalizeFilePath(filePath);

  // 2. 去除路径开头的斜杠（避免双斜杠）
  if (normalizedPath.startsWith("/")) {
    normalizedPath = normalizedPath.substring(1);
  }

  // 3. 拼接完整URL
  return `${ANNEX_BASE_URL}/${normalizedPath}`;
};

/**
 * 批量构建文件URL
 */
export const buildFileUrls = (filePaths: string[]): string[] => {
  return filePaths.map((path) => buildFileUrl(path));
};

/**
 * 判断文件是否需要走在线预览服务
 * @param filePath 文件路径
 */
export const isOnlinePreview = (filePath: string): boolean => {
  if (!filePath) return false;
  const ext = normalizeFilePath(filePath).split(".").pop()?.toLowerCase() || "";
  return PREVIEW_OFFICE_EXTS.includes(ext);
};

/**
 * 构建在线预览URL
 * 转码规则：url = encodeURIComponent(Base64(文件完整URL的UTF-8字节))
 * @param filePath 文件路径
 * @returns 预览服务完整URL，路径为空时返回空字符串
 */
export const buildPreviewUrl = (filePath: string): string => {
  const fileUrl = buildFileUrl(filePath);
  if (!fileUrl) return "";

  // btoa 不支持中文（文件名可能含中文），先转 UTF-8 字节序列再编码
  const bytes = new TextEncoder().encode(fileUrl);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  const encodedUrl = btoa(binary);

  return `${PREVIEW_BASE_URL}/rewrite/onlinePreview?url=${encodeURIComponent(encodedUrl)}`;
};

export default {
  buildFileUrl,
  buildFileUrls,
  isOnlinePreview,
  buildPreviewUrl,
  normalizeFilePath,
  ANNEX_BASE_URL,
};
