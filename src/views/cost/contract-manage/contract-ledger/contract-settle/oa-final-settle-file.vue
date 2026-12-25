<!-- 合同结算 OA弹窗上传 最终结算附件 -->
<template>
    <div class="final-settle-file-container">
        <div class="header-card">
            <div class="header-top">
                <h2>上传最终结算文件</h2>
                <div class="header-actions">
                    <el-button type="primary" :loading="saving" :disabled="isDisabled"
                        @click="handleSave">保存</el-button>
                </div>
            </div>
            <el-form ref="formRef" label-width="134px" class="adapt-form">
                <el-row :gutter="24">
                    <el-col :span="12">
                        <el-form-item label="最终结算文件" prop="finalSettleFileList">
                            <base-upload v-model:file-list="finalSettleFileList" :limit="9" :multiple="false"
                                :showIcon="true" :showTip="false" :unrestricted="true" :accept="''" button-text="选择文件"
                                @success="handleUploadSuccess" style="width: 100%" :disabled="isDisabled" />
                        </el-form-item>
                    </el-col>
                </el-row>
            </el-form>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { useRoute } from "vue-router";
import BaseUpload from "@/components/base/base-upload.vue";
import { ElMessage } from "element-plus";
import { contractLedgerApi } from "@/api/cost/contract-manage/contract-ledger-api";
import { contractSettleApi } from "@/api/cost/contract-manage/contract-settlement-api";
import { costAllocationApi } from "@/api/cost/contract-manage/cost-allocation-api";

defineOptions({ name: "oa-final-settle-file" });

const route = useRoute();
const billId: number | undefined = route.query?.billId
    ? Number(route.query.billId)
    : undefined;

// 最终结算文件列表（可编辑）
const finalSettleFileList = ref<any[]>([]);

// 保存时用于回传的完整原始数据（不参与 UI 渲染）
const rawDetail = ref<any>(null);

const saving = ref(false);
const loading = ref(false);

// 是否禁用,status为0草稿,10审批中 时可点击，否则禁用
const isDisabled = computed(() => {
    const { settle } = rawDetail.value || {};
    return !(settle?.status === 0 || settle?.status === 10);
})

// ============ 加载 ============
const initData = async () => {
    if (!billId) {
        ElMessage.warning("缺少单据参数 billId");
        return;
    }
    try {
        loading.value = true;
        // 1. billId → 子合同业务ID（即结算单 ID）
        const conSubRes = await contractLedgerApi.getSubConLiteInfo({ billId: billId });
        if (conSubRes?.code !== 200 || !conSubRes?.data) {
            ElMessage.error("未找到关联结算单");
            return;
        }
        const settleId = conSubRes.data;

        // 2. 拉取结算单完整详情
        const res = await contractSettleApi.getSettleById({
            id: settleId,
            isWithFlow: true,
        });
        if (res.code !== 200 || !res.data) {
            ElMessage.error("加载结算单失败");
            return;
        }

        // 3. 保留完整数据，仅用 annexFinalList 渲染
        rawDetail.value = res.data;
        finalSettleFileList.value = res.data?.annexFinalList || [];
    } catch (error) {
        console.error("初始化失败:", error);
    } finally {
        loading.value = false;
    }
};

// ============ 上传成功回调 ============
const handleUploadSuccess = (file: any) => {
    finalSettleFileList.value.push(file);
};

// ============ 保存 ============
const buildParams = () => {
    const {
        bill = {},
        settle = {},
        settleDeds = [],
        prodVals = [],
        annexApplyList = [],
        annexList = [],
        cstM,
    } = rawDetail.value || {};

    const params: any = {
        bill: { ...bill },
        settle: { ...settle },
        settleDeds,
        prodVals,
        annexApplyList,
        annexFinalList: finalSettleFileList.value || [],
        annexList,
    };
    // 成本分摊存在时才回传
    if (cstM?.allocDs?.length > 0) {
        params.cstM = { ...cstM };
    }
    return params;
};

const handleSave = async () => {
    if (!finalSettleFileList.value.length) {
        ElMessage.warning("请上传最终结算文件");
        return;
    }
    if (!rawDetail.value) {
        ElMessage.warning("结算数据未加载完成");
        return;
    }
    if (saving.value) return;
    try {
        saving.value = true;
        // const params = buildParams();
        const params = {
            billId: billId,
            annexFinalList: finalSettleFileList.value
        }
        const res = await contractSettleApi.saveAnnexFinal(params);
        if (res.code === 200) {
            // 保存成功后更新OA流程
            const flowRes = await costAllocationApi.saveSettleFlow({ billId: billId, allowEdit: true })
            if (flowRes.code === 200) {
                ElMessage.success("保存成功");
            }
        }
    } catch (error) {
        console.error("保存失败:", error);
    } finally {
        saving.value = false;
    }
};

onMounted(async () => {
    await initData();
});
</script>

<style scoped>
.final-settle-file-container {
    width: 100%;
    height: 100vh;
    margin: 0 auto;
    padding: 16px;
    box-sizing: border-box;
    background: #f3f4f6;
    font-size: 14px;
}

.header-card {
    width: 100%;
    height: 100%;
    background: #fff;
    border-radius: 12px;
    padding: 16px 20px;
    margin-bottom: 16px;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
    position: sticky;
    top: 0;
    z-index: 30;
}

.header-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;

    h2 {
        font-size: 18px;
        font-weight: 700;
        color: #1f2937;
    }
}
</style>