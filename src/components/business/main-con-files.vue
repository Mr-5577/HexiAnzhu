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
import { buildFileUrl } from "@/utils/file-path-util";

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

// 查看文件
const handleView = async (file: any) => {
    if (file.annexUrl) {
        window.open(file.annexUrl, "_blank");
        return;
    }
    if (file.annexId) {
        try {
            const res = await commonApi.getFileList({ annexId: file.annexId });
            if (res.code === 200 && res.data?.length) {
                const target = res.data[0];
                if (target?.annexPath) {
                    window.open(buildFileUrl(target.annexPath), "_blank");
                } else {
                    ElMessage.error("无法获取附件地址");
                }
            } else {
                ElMessage.error("附件不存在");
            }
        } catch (error) {
            console.error("预览失败:", error);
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