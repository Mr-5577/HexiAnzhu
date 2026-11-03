<!-- 登录令牌 -->
<template>
    <div class="user-key">
        <el-alert class="tip" type="warning" :closable="false" show-icon title="「获取令牌」会生成新令牌并使旧令牌立即失效。" />

        <el-form class="key-form" :model="form" label-width="80px" :disabled="loading" @submit.prevent>
            <el-form-item label="账号">
                <el-input v-model.trim="form.username" placeholder="请输入登录账号" clearable />
            </el-form-item>

            <el-form-item label="密码">
                <el-input v-model="form.password" type="password" show-password placeholder="请输入登录密码"
                    @keyup.enter="handleGenerate" />
            </el-form-item>

            <el-form-item>
                <el-button :loading="loading" @click="handleView">查看令牌</el-button>
                <el-button type="primary" :loading="loading" :disabled="!form.username || !form.password"
                    @click="handleGenerate">
                    {{ userKey ? "重新获取" : "获取令牌" }}
                </el-button>
                <el-button v-if="userKey" @click="handleCopy">复制令牌</el-button>
            </el-form-item>
        </el-form>

        <div v-if="userKey" class="token-box">
            <div class="token-header">
                <span class="token-label">当前令牌</span>
                <el-button link type="primary" size="small" @click="visible = !visible">
                    <el-icon>
                        <component :is="visible ? Hide : View" />
                    </el-icon>
                    <span>{{ visible ? "隐藏" : "显示" }}</span>
                </el-button>
            </div>
            <!-- 只用 model-value 单向绑定，避免打码值被写回 userKey -->
            <el-input :model-value="visible ? userKey : maskedKey" type="textarea" :rows="3" readonly resize="none"
                class="token-input" @copy="handleCopyEvent" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { reactive, ref, computed, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { View, Hide } from "@element-plus/icons-vue";
import { md5 } from "@/utils/crypto.ts";
import { userApi } from "@/api/system/user-api.ts";
import { useUserStore } from "@/stores/user-store";

const userStore = useUserStore();

const form = reactive({
    username: "",
    password: "",
});

const userKey = ref("");
const loading = ref(false);
// 令牌是否显示明文
const visible = ref(false);

// 打码后的展示文本
const maskedKey = computed(() => {
    const key = userKey.value;
    if (!key) return "";
    if (key.length <= 8) return "*".repeat(key.length);
    // return `${key.slice(0, 4)}******${key.slice(-4)}`;  // 首尾各保留 4 位，中间固定 6 个星号
    return `${key.slice(0, 4)}${"*".repeat(Math.max(6, key.length - 8))}${key.slice(-4)}`; // 首尾各保留 4 位，中间星号数量根据长度变化
});

// 查看已有令牌 
const handleView = async () => {
    loading.value = true;
    try {
        const res: any = await userApi.viewUserKey();
        if (res?.code !== 200) return ElMessage.error(res?.msg || "查看令牌失败!");

        const key = res.data?.userKey ?? "";
        if (!key) return ElMessage.info("当前账号还未生成令牌，请点击「获取令牌」生成。");

        userKey.value = key;
        visible.value = false;
    } catch (error) {
        console.error(error);
    } finally {
        loading.value = false;
    }
};

// 获取/重新获取令牌：写操作，会生成新令牌并让旧令牌失效
const handleGenerate = async () => {
    if (!form.username) return ElMessage.warning("请输入账号");
    if (!form.password) return ElMessage.warning("请输入密码");

    try {
        await ElMessageBox.confirm("重新获取会让旧令牌失效，是否继续？", "重新获取令牌", {
            type: "warning",
            confirmButtonText: "继续获取",
            cancelButtonText: "取消",
        });
    } catch {
        return; // 用户取消
    }

    loading.value = true;
    try {
        const formData = new FormData();
        formData.append("username", form.username);
        formData.append("password", md5(form.password));

        const res: any = await userApi.getUserKey(formData);
        const key = res?.data?.userKey ?? "";
        if (res?.code !== 200 || !key) return ElMessage.error(res?.msg || "令牌获取失败!");

        userKey.value = key;
        // 重新获取后默认收起明文
        visible.value = false;
        // 密码用完即清，避免留在内存里
        form.password = "";
        ElMessage.success("新令牌已生成，请立即复制保存！");
    } catch (error) {
        console.error(error);
    } finally {
        loading.value = false;
    }
};

// 复制到剪贴板：始终复制明文 userKey
const handleCopy = async () => {
    if (!userKey.value) return;

    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(userKey.value);
        } else {
            // 非 https 环境降级
            const textarea = document.createElement("textarea");
            textarea.value = userKey.value;
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand("copy");
            document.body.removeChild(textarea);
        }
        ElMessage.success("已复制完整令牌到剪贴板，请妥善保管！");
    } catch {
        ElMessage.error("复制失败，请手动选择复制");
    }
};

// 打码状态下禁止用户 Ctrl+C 选中复制到星号，引导用按钮复制
const handleCopyEvent = (e: ClipboardEvent) => {
    if (visible.value) return; // 明文状态允许正常复制
    e.preventDefault();
    handleCopy();
};

onMounted(() => {
    // 账号默认回填当前登录用户
    form.username = userStore.userInfo?.mobile ?? "";
});
</script>

<style lang="scss" scoped>
.user-key {
    .tip {
        margin-bottom: 16px;
    }

    .key-form {
        max-width: 480px;
    }

    .token-box {
        margin-top: 8px;

        .token-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 6px;
        }

        .token-label {
            font-size: 13px;
            color: #909399;
        }

        .token-input :deep(.el-textarea__inner) {
            font-family: Consolas, Monaco, monospace;
            font-size: 13px;
            line-height: 1.6;
            word-break: break-all;
            background-color: #f7f9fc;
        }
    }
}
</style>
