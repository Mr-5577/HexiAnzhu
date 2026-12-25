<template>
  <div class="card owner-card">
    <div class="owner-head" @click="collapsed = !collapsed" title="点击展开 / 收起业主信息">
      <h3>👤 业主信息 <span class="sub">共 {{ owners.length }} 位 · 只读</span></h3>
      <span class="owner-toggle">{{ collapsed ? '展开 ▼' : '收起 ▲' }}</span>
    </div>
    <div class="owner-body" :class="{ collapsed }">
      <div style="overflow-x:auto;">
        <table class="owner-tbl">
          <thead>
            <tr>
              <th>业主类型</th><th>业主标识（ID）</th><th>业主姓名</th><th>电话号码</th>
              <th>身份证号码</th><th>是否上传身份证</th><th>身份证Token</th><th>来访登记标识</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in owners" :key="o.id">
              <td>
                <select class="sel" disabled>
                  <option v-for="t in ownerTypes" :key="t" :selected="t === o.type">{{ t }}</option>
                </select>
              </td>
              <td class="mono">{{ o.id }}</td>
              <td><b>{{ o.name }}</b></td>
              <td class="mono">{{ o.phone }}</td>
              <td class="mono">{{ o.idcard }}</td>
              <td><span class="badge" :class="o.uploaded ? 'b-green' : 'b-orange'">{{ o.uploaded ? '已上传' : '未上传' }}</span></td>
              <td class="mono">{{ o.token }}</td>
              <td class="mono">{{ o.visit }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="note">业主信息为只读数据（来源：客户档案 / 访客登记）。业主类型为枚举下拉字段，此处按只读方式展示；身份证号与 Token 已脱敏。是否上传身份证、来访登记标识分别关联认购实名校验与访客登记记录。</div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
defineProps({
  owners: { type: Array, default: () => [] },
  ownerTypes: { type: Array, default: () => [] }
})
const collapsed = ref(false)
</script>
