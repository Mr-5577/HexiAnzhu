<!-- 主合同签署文件：根据 conId 拉取签署文件并展示 -->
<template>
    <el-form-item :label="label">
        <div class="main-con-files">
            <el-link v-for="item in fileList" :key="item.id ?? item.annexId ?? item.annexName" type="primary"
                :underline="'hover'" @click="handleView(item)">
                {{ item.annexName }}
            </el-link>
            <span v-if="!loading && fileList.length === 0" class="empty-tip">
                {{ emptyText }}
            </span>
        </div>
    </el-form-item>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { ElMessage } from "element-plus";
import { attachmentApi } from "@/api/cost/contract-manage/attachment-api";
import { commonApi } from "@/api/cost/common-api";
import { buildFileUrl, buildPreviewUrl, isOnlinePreview } from "@/utils/file-path-util";

defineOptions({ name: "MainConFiles" });

interface Props {
    /** 主合同 ID */
    conId?: number | undefined;
    /** 表单 label 文案，默认「主合同签署文件」 */
    label?: string;
    /** 附件类型过滤，默认只展示签署文件(1) */
    annexType?: number | number[];
    /** 空数据提示 */
    emptyText?: string;
}

const props = withDefaults(defineProps<Props>(), {
    conId: undefined,
    label: "主合同签署文件",
    annexType: 1, // 0电子文档  1签署文件
    emptyText: "暂无签署文件",
});

const fileList = ref<any[]>([]);
const loading = ref(false);

// 拉取签署文件
const getMainConFile = async (conId?: number) => {
    if (!conId) {
        fileList.value = [];
        return;
    }
    loading.value = true;
    try {
        const res = await attachmentApi.getAnnexList({ conId });
        if (res.code === 200) {
            const list = res.data || [];
            const types = Array.isArray(props.annexType) ? props.annexType : [props.annexType];
            fileList.value = types.length ? list.filter((f) => types.includes(f.annexType)) : list;
        }
    } catch (error) {
        console.error("获取主合同签署文件失败:", error);
    } finally {
        loading.value = false;
    }
};

// 打开附件地址：office/图片等走在线预览，其余直接打开（路径可为本地相对路径或外链完整 URL）
const openAnnexUrl = (annexPathOrUrl?: string) => {
    if (!annexPathOrUrl) {
        ElMessage.warning("文件路径不存在，无法预览");
        return;
    }
    const url = isOnlinePreview(annexPathOrUrl) ? buildPreviewUrl(annexPathOrUrl) : buildFileUrl(annexPathOrUrl);
    if (!url) {
        ElMessage.warning("文件路径不存在，无法预览");
        return;
    }
    window.open(url, "_blank", "noopener");
};

// 查看文件
const handleView = async (file: any) => {
    if (file.annexUrl) {
        openAnnexUrl(file.annexUrl);
        return;
    }
    if (file.annexId) {
        const res = await commonApi.getFileList({ annexId: file.annexId });
        if (res.code === 200 && res.data?.length) {
            const annexFile = res.data[0];
            const annexPath = annexFile?.annexPath || annexFile?.annexUrl;
            if (!annexPath) {
                ElMessage.error("附件不存在");
                return;
            }
            openAnnexUrl(annexPath);
        } else {
            ElMessage.error("附件不存在");
        }
    }
};

watch(
    () => props.conId,
    (val) => getMainConFile(val),
    { immediate: true },
);

defineExpose({
    refresh: () => getMainConFile(props.conId),
    fileList,
});
</script>

<style scoped lang="scss">
.main-con-files {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    min-height: 32px;
    justify-content: center;
}

.empty-tip {
    color: #909399;
    font-size: 13px;
}
</style>