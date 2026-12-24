<!-- 树形层级控制条：全部展开 / 全部收起 / 按层级展开 -->
<template>
  <div class="level-controls" :class="{ 'is-bare': bare }">
    <span class="control-label">{{ label }}</span>
    <div class="level-btn-group">
      <el-button size="small" :type="modelValue === TREE_EXPAND_ALL ? 'primary' : ''"
        @click="handleClick(TREE_EXPAND_ALL)">全部展开</el-button>
      <el-button size="small" :type="modelValue === TREE_COLLAPSE_ALL ? 'primary' : ''"
        @click="handleClick(TREE_COLLAPSE_ALL)">全部收起</el-button>
      <el-button v-for="level in maxDepth" :key="level" size="small" :type="modelValue === level ? 'primary' : ''"
        @click="handleClick(level)">
        {{ levelMap[level] || level + "级" }}
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { levelMap } from "@/utils/common";
import { TREE_COLLAPSE_ALL, TREE_EXPAND_ALL } from "@/composables/use-tree-expand";

defineOptions({ name: "level-controls" });

interface Props {
  /** 当前展开层级：999-全部展开，0-全部收起，1~N-展开到对应层级 */
  modelValue: number;
  /** 树的最大层级，决定按钮个数 */
  maxDepth: number;
  /** 左侧标题 */
  label?: string;
  /** 去掉自带外框（背景、内边距），用于嵌入已有工具栏 */
  bare?: boolean;
}

withDefaults(defineProps<Props>(), {
  label: "科目层级",
  bare: false,
});

const emit = defineEmits<{
  change: [level: number];
}>();

const handleClick = (level: number) => {
  emit("change", level);
};
</script>

<style lang="scss" scoped>
.level-controls {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 12px;

  // 独立成条时自带背景与内边距；bare 模式嵌入已有工具栏
  &:not(.is-bare) {
    padding: 8px 12px;
    background: #fafbfc;
  }

  .control-label {
    font-size: 14px;
    font-weight: 500;
    color: #4a5568;
    white-space: nowrap;
    user-select: none;
  }

  .level-btn-group {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
}
</style>
