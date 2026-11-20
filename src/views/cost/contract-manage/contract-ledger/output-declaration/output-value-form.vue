<!-- 产值申报 审批 -->
<template>
  <div class="basic-form-content">
    <BillHeader :title="'产值申报'" :contract-no="billData.bizNo || ''" :submitter="formData.userName || ''"
      :submit-time="formData.createDate || ''" :status="billData.status || 0" :show-status="true"
      :button-loading="submitLoading" :save-disabled="isReadonly" :submit-disabled="isReadonly"
      :delete-disabled="isReadonly || isAdd" :void-disabled="isReadonly || isAdd" :view-disabled="isAdd"
      @save="handleSave" @submit="handleSubmit" @delete="handleDelete" @void="handleCancel"
      @viewFlow="handleViewProcess" @archiving="handleArchiving">
    </BillHeader>
    <div class="form-scroll-area">
      <el-form ref="formRef" :model="formData" :rules="formRules" :disabled="isReadonly || loadingForm"
        :validate-on-rule-change="false" label-width="130px" class="adapt-form">
        <BillInfo v-model="formData" :status="billData?.status || 0" :disabled="isReadonly"
          @project-change="changeProject" @compChange="handleCompChange" />

        <!-- 合同信息 -->
        <FormCard id="card-base" icon="📋" title="合同信息" v-model:collapsed="collapsedCards.base">
          <el-button type="primary" plain size="small" v-if="userStore.isSuperAdmin" @click="refreshConSumData"
            style="position: absolute; left: 150px; top: 24px;">
            刷新
          </el-button>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12">
              <el-form-item label="合同名称" prop="conId" required>
                <PickInput v-model="formData.conName" placeholder="请选择付款合同" :readonly="isReadonly || !formData.projId"
                  v-model:model-value-id="formData.conId" @pick="openMainConDialog" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="合同编号" prop="conSysNo">
                <el-input v-model="formData.conSysNo" placeholder=" " style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="合同分类" prop="conTypeName">
                <el-input v-model="formData.conTypeName" placeholder=" " style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12">
              <el-form-item label="供应商名称" prop="supName">
                <el-input v-model="formData.supName" placeholder=" " style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="签约合同金额" prop="signAmt">
                <el-input-number v-model="formData.signAmt" :precision="2" :controls="false" placeholder="0.00"
                  style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="补充合同金额" prop="addAmt">
                <el-input-number v-model="formData.addAmt" :precision="2" :controls="false" placeholder="0.00"
                  style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="累计变更签证" prop="sumChangeAmt">
                <el-input-number v-model="formData.sumChangeAmt" :precision="2" :controls="false" placeholder="0.00"
                  style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="预结算合同金额" prop="preSettleAmt">
                <el-input-number v-model="formData.preSettleAmt" :precision="2" :controls="false" placeholder="0.00"
                  style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="期初产值金额" prop="sumProdVal">
                <el-input-number v-model="formData.sumProdVal" :precision="2" :controls="false" placeholder="0.00"
                  style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="期初应付金额" prop="sumPayAmt">
                <el-input-number v-model="formData.sumPayAmt" :precision="2" :controls="false" placeholder="0.00"
                  style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="是否甲供材" prop="isSelfSupply">
                <el-select v-model="formData.isSelfSupply" placeholder="是否甲供材" style="width: 100%" disabled>
                  <el-option label="否" :value="false" />
                  <el-option label="是" :value="true" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="甲供材类型" prop="selfSupplyType">
                <el-select v-model="formData.selfSupplyType" placeholder="" style="width: 100%"
                  :disabled="formData.isSelfSupply === false">
                  <el-option label="甲供材-主材" :value="1" />
                  <el-option label="甲供材-零星" :value="2" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="税率" prop="taxRate">
                <el-input v-model="formData.taxRate" placeholder=" " style="width: 100%" disabled>
                  <template #append>%</template>
                </el-input>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="已付预付款金额" prop="prepaidAmt">
                <el-input v-model="formData.prepaidAmt" placeholder=" " style="width: 100%" disabled />
              </el-form-item>
            </el-col>
          </el-row>
        </FormCard>

        <!-- 产值信息 -->
        <FormCard id="card-prod" icon="📋" title="产值信息" v-model:collapsed="collapsedCards.prod">
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="产值申报方式">
                <el-select v-model="formData.payMethod" placeholder="请选择" style="width: 100%" disabled>
                  <el-option v-for="item in PayTypeEnum" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </el-form-item>
            </el-col>
            <!-- 产值申报方式是：按进度确认时展示 -->
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6" v-if="formData.payMethod == 1">
              <el-form-item label="款项类型">
                <el-select v-model="cust_pay_type" placeholder="请选择" style="width: 100%" :disabled="isReadonly">
                  <el-option v-for="item in payTypeList" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="产值期间" prop="prodValPeriod">
                <el-date-picker v-model="formData.prodValPeriod" type="month" value-format="YYYY-MM-DD"
                  placeholder="请选择归属月份" disabled />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="本次申报产值" prop="applyProdVal" required>
                <el-input-number v-model="formData.applyProdVal" :min="0" :precision="2" :controls="false"
                  placeholder="请输入申报产值" style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="本次申报应付" prop="applyPayAmt" required>
                <el-input-number v-model="formData.applyPayAmt" :min="0" :precision="2" :controls="false"
                  placeholder="请输入申报应付" style="width: 100%" :disabled="isReadonly || formData.payMethod !== 2"
                  @change="recalcMaterialPayAmt" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="本次成本复核产值" prop="costProdVal">
                <el-input-number v-model="formData.costProdVal" :min="0" :precision="2" :controls="false"
                  placeholder="成本复核产值" style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="本次成本复核应付" prop="costPayAmt">
                <el-input-number v-model="formData.costPayAmt" :min="0" :precision="2" :controls="false"
                  placeholder="成本复核应付" style="width: 100%" disabled />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24">
              <el-form-item label="申报说明" prop="applyDesc">
                <el-input v-model="formData.applyDesc" type="textarea" :rows="2" maxlength="500" show-word-limit
                  placeholder="请输入申报说明" :disabled="isDetail" />
              </el-form-item>
            </el-col>
            <!-- <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24">
              <el-form-item label="申报附件">
                <base-upload
                  v-model:file-list="declaraFileList"
                  :limit="9"
                  :multiple="false"
                  :showIcon="true"
                  :showTip="true"
                  :unrestricted="true"
                  :accept="''"
                  :maxSize="300"
                  button-text="选择文件"
                  size="default"
                  :disabled="isReadonly"
                  @success="declaraFileSuccess"
                />
              </el-form-item>
            </el-col> -->
          </el-row>
        </FormCard>

        <!-- 材料合同产值 -->
        <FormCard id="card-con" icon="📋" title="合同产值" v-model:collapsed="collapsedCards.con">
          <!-- 非甲供材  产值申报方式：按进度确认 -> 显示非甲供材  -->
          <div class="detail-table" v-if="formData.payMethod == 1">
            <editable-table ref="nonSelfSupplyRef" :row-key="'uuid'" :height="'200px'"
              v-model="displayNonSelfSupplyTable" :columns="prodColumns" :pagination="false"
              :highlight-current-row="false" :show-summary="true" :summary-method="nonSelfSupplySummary"
              :compactEmpty="true" :on-save="handleNonSelfSupplySave">
              <template #edit-buildPeriod="{ row, update }">
                <el-date-picker v-model="row.buildPeriod" type="month" value-format="YYYY-MM-DD" format="YYYY-MM"
                  size="small" style="width: 100%" :disabled="isReadonly || !!billData.status"
                  :disabled-date="disabledBuildPeriod"
                  @change="row.buildPeriod = toMonthEnd(row.buildPeriod); update(row.buildPeriod)" />
              </template>
              <template #edit-payDate="{ row, update }">
                <el-date-picker v-model="row.payDate" type="month" value-format="YYYY-MM-DD" format="YYYY-MM"
                  size="small" style="width: 100%" :disabled="isReadonly || row.isCtrl"
                  @change="row.payDate = toMonthEnd(row.payDate); update(row.payDate)" />
              </template>
              <template #actions="{ row }">
                <el-button link type="danger" :disabled="isReadonly" @click="deleteNonSelfSupply(row)">
                  删除
                </el-button>
              </template>
            </editable-table>
          </div>

          <!-- 产值明细（甲供材-主材） -->
          <div class="detail-table" v-if="
            formData.payMethod == 2 &&
            formData.isSelfSupply == true &&
            formData.selfSupplyType == 1
          ">
            <div class="header-content">
              <span class="header-title">产值明细（甲供材-主材）</span>
              <div class="header-btns">
                <el-upload :before-upload="importMaterial" accept=".xlsx,.xls" :show-file-list="false">
                  <el-button size="small" type="primary" :disabled="isReadonly">导入并更新</el-button>
                </el-upload>
                <el-button type="primary" size="small" :disabled="isReadonly" @click="exportMaterial">
                  导出
                </el-button>
                <el-button type="primary" size="small" :disabled="isReadonly" @click="openMaterialDialog">
                  新增明细
                </el-button>
                <el-button type="primary" size="small" :disabled="isReadonly || hasAdjustRow" @click="addAdjustRow">
                  调差新增
                </el-button>
                <el-button type="primary" size="small" :disabled="isReadonly" @click="clearMaterialTable">
                  清空
                </el-button>
              </div>
            </div>
            <editable-table ref="materialRef" :row-key="'uuid'" :height="'400px'" v-model="materialTable"
              :columns="materialColumns" :pagination="false" :highlight-current-row="false" :show-summary="true"
              :summary-method="materialSummary" :compactEmpty="true" :editable="!isDetail && !billData.status"
              :on-save="handleMaterialSave">
              <template #edit-buildPeriod="{ row, update }">
                <el-date-picker v-model="row.buildPeriod" type="month" value-format="YYYY-MM-DD" format="YYYY-MM"
                  size="small" style="width: 100%" :disabled="isReadonly || !!billData.status"
                  :disabled-date="disabledBuildPeriod"
                  @change="row.buildPeriod = toMonthEnd(row.buildPeriod); update(row.buildPeriod)" />
              </template>
              <template #edit-payDate="{ row, update }">
                <el-date-picker v-model="row.payDate" type="month" value-format="YYYY-MM-DD" format="YYYY-MM"
                  size="small" style="width: 100%" :disabled="isReadonly || row.hasVal"
                  @change="row.payDate = toMonthEnd(row.payDate); update(row.payDate)" />
              </template>
              <template #edit-payRate="{ row, update }">
                <span v-if="isReadonly || billData.status" class="pct-text">{{ formatPercent(row.payRate) }}</span>
                <div v-else class="pct-edit">
                  <el-input-number v-model="row.payRate" :controls="false" :precision="2" size="small"
                    style="width: 100%" @change="update(row.payRate)" />
                  <span class="pct-suffix">%</span>
                </div>
              </template>
              <template #actions="{ row }">
                <el-button link type="danger" :disabled="isReadonly" @click="deleteMaterial(row)">
                  删除
                </el-button>
              </template>
            </editable-table>
          </div>

          <!-- 产值明细 - 甲供材-零星  -->
          <div class="detail-table" v-if="
            (formData.payMethod == 2 && formData.isSelfSupply === false) ||
            (formData.payMethod == 2 &&
              formData.isSelfSupply === true &&
              formData.selfSupplyType == 2)
          ">
            <div class="header-content">
              <span class="header-title">产值明细（甲供材-零星）</span>
              <div class="header-btns">
                <el-upload :before-upload="importMaterialMinor" accept=".xlsx,.xls" :show-file-list="false">
                  <el-button size="small" type="primary" :disabled="isReadonly">导入并更新</el-button>
                </el-upload>
                <el-button type="primary" size="small" :disabled="isReadonly" @click="exportMaterialMinor">
                  导出
                </el-button>
                <el-button type="primary" size="small" :disabled="isReadonly" @click="openMaterialDialog">
                  新增明细
                </el-button>
                <el-button type="primary" size="small" :disabled="isReadonly || hasAdjustRow" @click="addAdjustRow">
                  调差新增
                </el-button>
                <el-button type="primary" size="small" :disabled="isReadonly" @click="clearMaterialTableMinor">
                  清空
                </el-button>
              </div>
            </div>
            <editable-table ref="materialMinorRef" :row-key="'uuid'" :height="'400px'" v-model="materialMinorTable"
              :columns="materialMinorColumns" :pagination="false" :highlight-current-row="false" :show-summary="true"
              :summary-method="materialMinorSummary" :compactEmpty="true" :editable="!isDetail && !billData.status"
              :on-save="handleMaterialMinorSave">
              <template #edit-buildPeriod="{ row, update }">
                <el-date-picker v-model="row.buildPeriod" type="month" value-format="YYYY-MM-DD" format="YYYY-MM"
                  size="small" style="width: 100%" :disabled="isReadonly || !!billData.status"
                  :disabled-date="disabledBuildPeriod"
                  @change="row.buildPeriod = toMonthEnd(row.buildPeriod); update(row.buildPeriod)" />
              </template>
              <template #edit-payDate="{ row, update }">
                <el-date-picker v-model="row.payDate" type="month" value-format="YYYY-MM-DD" format="YYYY-MM"
                  size="small" style="width: 100%" :disabled="isReadonly || row.hasVal"
                  @change="row.payDate = toMonthEnd(row.payDate); update(row.payDate)" />
              </template>
              <template #edit-payRate="{ row, update }">
                <span v-if="isReadonly || billData.status" class="pct-text">{{ formatPercent(row.payRate) }}</span>
                <div v-else class="pct-edit">
                  <el-input-number v-model="row.payRate" :controls="false" :precision="2" size="small"
                    style="width: 100%" @change="update(row.payRate)" />
                  <span class="pct-suffix">%</span>
                </div>
              </template>
              <!-- 接收明细附件列 - 自定义上传按钮 -->
              <!-- <template #annex="{ row }">
                <div class="annex-cell">
                  <el-link
                    v-if="row.annexId"
                    type="primary"
                    :underline="'hover'"
                    @click="handleViewAnnex(row)"
                  >
                    {{ row.annexName || row.annex || "查看附件" }}
                  </el-link>
                </div>
              </template> -->
              <template #actions="{ row }">
                <!-- <el-button
                  link
                  type="primary"
                  :disabled="isReadonly"
                  @click="openUploadForRow(row)"
                >
                  上传附件
                </el-button> -->
                <el-button link type="danger" :disabled="isReadonly" @click="deleteMaterialMinor(row)">
                  删除
                </el-button>
              </template>
            </editable-table>
          </div>
        </FormCard>

        <!-- 本次申报后累计情况 -->
        <FormCard id="card-sum" icon="📋" title="累计产值" v-model:collapsed="collapsedCards.sum">
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="期末产值(含本单)" prop="totalProdVal" required>
                <el-input-number v-model="formData.totalProdVal" :min="0" :precision="2" :controls="false"
                  placeholder="0" style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="期末应付(含本单)" prop="totalPayVal">
                <el-input-number v-model="formData.totalPayVal" :min="0" :precision="2" :controls="false"
                  placeholder="0" style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <!-- <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="累计未付(含本单)" prop="totalOwedVal">
                <el-input-number
                  v-model="formData.totalOwedVal"
                  :min="0"
                  :precision="2"
                  :controls="false"
                  placeholder="0"
                  style="width: 100%"
                  disabled
                />
              </el-form-item>
            </el-col> -->
          </el-row>
        </FormCard>

        <!-- 相关附件 -->
        <FormCard id="card-annex" icon="📋" title="相关附件" v-model:collapsed="collapsedCards.annex">
          <el-form-item label="上传附件">
            <base-upload v-model:file-list="annexFileList" :limit="9" :multiple="false" :showIcon="true" :showTip="true"
              :maxSize="300" :unrestricted="true" :accept="''" button-text="选择文件" size="default" :disabled="isReadonly"
              @success="handleFileSuccess" />
          </el-form-item>
        </FormCard>
      </el-form>

      <!-- 成本分摊  合同产值只有甲供材才有成本分摊 -->
      <CostAllocCard v-if="menuStore.hasExactPermission(PERMISSIONS.COST_ALLOC_CON_PROD)" style="margin-top: 15px;"
        :visible="!isAdd && formData.isSelfSupply" :allocation-status="cstMData.allocStatus"
        :warning-status="cstMData.allocWarn" :bizType="'CON_PROD'" :bizBillId="billData.id"
        @selectData="getSelectCostAlloc" />
    </div>

    <!-- 隐藏的上传组件 -->
    <Teleport to="body">
      <div style="display: none" @click.stop @mousedown.stop>
        <base-upload ref="annexUploadRef" key="minorAnnex" v-model:file-list="tempFileList" :limit="1" :maxSize="300"
          :multiple="false" :showIcon="true" :showTip="false" button-text="选择文件" size="default" button-type="primary"
          @success="handleUploadSuccess" />
      </div>
    </Teleport>
    <!-- ============ 悬浮定位栏 ============ -->
    <FloatNav :items="visibleNavCards" />
    <!-- ============ 选择主合同弹窗 ============ -->
    <choose-contract-dialog ref="contractDialogRef" v-model="mainConDialogVisible" :selectionMode="'single'"
      :projId="formData.projId" :compId="formData.compId" @select="handleMainConSelect" />
    <!-- 选择材料合同到货记录弹窗 -->
    <choose-material-val-dialog ref="materialDialogRef" v-model="mtDialogVisible" :selectionMode="'multiple'"
      :conNo="formData.conSysNo" :cgType="formData.selfSupplyType" :is-uesd="false" @select="handleMaterialSelect" />
  </div>
</template>

<script setup lang="ts">
// ============================================================
// 1. 依赖与类型导入
// ============================================================
import { ref, computed, onMounted, watch, nextTick, useTemplateRef } from "vue";
import { ElMessage, ElMessageBox, type FormInstance } from "element-plus";
import { v4 as uuidv4 } from "uuid";
import { useRoute, useRouter } from "vue-router";
import { useUserStore } from "@/stores/user-store";
import { useTagsStore } from "@/stores/tags-store";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";
import { commonApi } from "@/api/cost/common-api";
import BaseUpload from "@/components/base/base-upload.vue";
import EditableTable from "@/components/base/editable-table.vue";
import type { EditableColumn } from "@/components/base/editable-table.vue";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";
import { contractLedgerApi } from "@/api/cost/contract-manage/contract-ledger-api";
import { ACCEPT_PAY_TYPE, ADVANCE_PAY_TYPE, PayTypeEnum, PROGRESS_PAY_TYPE } from "@/constants/contract-manage/enums";
import { buildFileUrl } from "@/utils/file-path-util";
import { cumulativeDataApi } from "@/api/cost/contract-manage/cumulative-data-api";
import { formType } from "@/types/form/form-types";
import { dateUtil } from "@/utils/date-util";
import { outputDeclarationApi } from "@/api/cost/contract-manage/output-declaration-api";
import ChooseMaterialValDialog from "./choose-martrial-val-dialog.vue";
import { createProdColumns, materialColumns, materialMinorColumns, NAV_CARDS, parseDateInput } from "./output-value-config";
import { useFormLayout } from "@/composables/use-form-layout";
import FormCard from "@/components/base/base-form-card.vue";
import PickInput from "@/components/base/base-pick-input.vue";
import FloatNav from "@/components/base/base-float-nav.vue";
import { moneyRule, requiredInputRule, requiredRule } from "@/utils/form-rule-validate";
import { useDict } from "@/composables/use-dict";
import { dictMapping } from "@/utils/dict-mapping";
import CostAllocCard from "@/views/cost/cost-allocation/cost-alloc-card.vue";
import { useMenuStore } from "@/stores/menu-store";
import { toBig, formatDecimal, BigNumber } from "@/utils/big-number.ts";
import "vue-virtual-scroller/dist/vue-virtual-scroller.css";
import { PERMISSIONS } from "@/constants/permission.ts";
import * as XLSX from 'xlsx';
import dayjs from "dayjs";
import { useGoBack } from "@/composables/use-go-back";

defineOptions({ name: "output-value-approval-form" });

// ============================================================
// 3. Props / Emits
// ============================================================
interface Props {
  mode?: "add" | "edit" | "detail";
  prodId?: number;
  conId?: number;
}
const props = withDefaults(defineProps<Props>(), {
  mode: "add",
  prodId: undefined,
  conId: undefined,
});
const emit = defineEmits<{
  (e: "success", data: any): void;
  (e: "cancel"): void;
}>();

const menuStore = useMenuStore();
const { goBack } = useGoBack();
// ============================================================
// 4. 全局实例（store / route / router）
// ============================================================
const router = useRouter();
const route = useRoute();
const userStore = useUserStore();
const tagsStore = useTagsStore();
const { collapsedCards, toggleCard, formatMoney } = useFormLayout(NAV_CARDS);

// ============================================================
// 5. 业务枚举与字典
// ============================================================
const { getDictList, loadDicts } = useDict([dictMapping.paymentType]);
const paymentTypeOptions = computed(() => getDictList(dictMapping.paymentType));
const initDictData = async () => {
  await loadDicts();
};

// ============================================================
// 6. 基础状态与页面模式
// ============================================================
const formRef = ref<FormInstance>();
const submitLoading = ref(false);
const loadingForm = ref(false);

// 单据主体
const billData = ref({
  id: undefined,
  bizTitle: "",
  bizNo: "",
  status: 0,
  bizItemCode: formType.CON_PROD,
  flowId: null,
  createDate: null,
});
const conMainData = ref(null)
// 成本分摊明细数据
const cstMData = ref({
  id: undefined,
  projId: undefined,
  bizType: "",
  bizBillId: undefined,
  bizKeyId: 0,
  allocAmt: "",
  allocExclAmt: "",
  allocStatus: undefined,
  allocWarn: undefined,
  allocDs: [], // 分摊明细
});
const flowListData = ref<any>(null);
const flowBaseData = ref<any>(null);
// ==========自定义字段=========
const cust_pay_type = ref<any>('all');
const payTypeList = ref([
  { label: '全部', value: 'all' },
  { label: '进度款', value: 2062 },
  { label: '验收款', value: 2063 },
])


// 页面模式
const mode = ref<"add" | "edit" | "detail">(props.mode);
const prodId = ref<number | undefined>(props.prodId);
const conId = ref<number | undefined>(props.conId);

const isDetail = computed(() => mode.value === "detail");
const isEdit = computed(() => mode.value === "edit");
const isAdd = computed(() => mode.value === "add");
const isReadonly = computed(() => {
  // 超管保留编辑权限
  if (userStore.isSuperAdmin) return false;
  return isDetail.value || !!billData.value.status
});

// 产值申报方式派生（payMethod：1=按进度确认/非甲供材，2=甲供材）
const notMaterial = computed(() => formData.value.payMethod === 1); // 非甲供材
const mainMaterial = computed(() => formData.value.payMethod === 2 && formData.value.selfSupplyType === 1); // 甲供材-主材
const miscMaterial = computed(() => formData.value.payMethod === 2 && formData.value.selfSupplyType === 2); // 甲供材-零星
const visibleNavCards = computed(() => NAV_CARDS);

// 选项 / 附件
const declaraFileList = ref([]);
const annexFileList = ref([]);

// 行附件上传
const annexUploadRef = useTemplateRef("annexUploadRef");
const tempFileList = ref([]);
const currentUploadRow = ref<any>(null);

// 表单初始值
const initFormData = () => ({
  // 单据信息
  id: undefined as number | undefined,
  bizTitle: "",
  segId: undefined,
  segName: "",
  segNo: "",
  projId: undefined,
  projName: "",
  compId: null,
  compName: "",
  conBillId: undefined as number | undefined,
  flowId: null,
  bizNo: "",
  userName: userStore.userInfo?.empName,
  createDate: dateUtil().format("YYYY-MM-DD"),
  deptName: userStore.userInfo?.deptName,
  mguName: userStore.userInfo?.mguName,

  // 合同信息
  conId: undefined,
  conName: "", // 合同名称
  conSysNo: "", // 合同编号
  conPhyNo: "", // 合同编号
  supId: undefined,
  supName: "", // 供应商名称
  conTypeId: undefined,
  status: 0,
  conTypeName: "", // 合同分类
  productionMajor: "", // 生产专业
  signAmt: 0, // 签约合同金额
  addAmt: 0, // 补充合同金额
  preSettleAmt: 0, // 预结算合同金额
  sumChangeAmt: 0, // 累计变更签证
  sumProdVal: 0, // 累计产值
  sumPayAmt: 0, // 累计应付
  sumAppyAmt: 0, // 累计请款
  sumPaidAmt: 0, // 累计实付
  sumOwedAmt: 0, // 累计欠款
  isSelfSupply: false, // 是否甲供材，0-否，1-是
  selfSupplyType: null, // 甲供材类型，1-主材，2-零星
  taxRate: 0, // 税率
  prepaidAmt: 0, // 已付预付款金额

  // 产值信息
  payMethod: undefined, // 产值确认方式
  applyProdVal: 0, // 本次申报产值
  applyPayAmt: 0, // 本次申报应付
  costProdVal: 0, // 本次成本复核产值
  costPayAmt: 0, // 本次成本复核应付
  applyDesc: "", // 申报说明
  prodValPeriod: dateUtil().format("YYYY-MM-DD"), // 产值月份

  // 本次申报后累计情况
  totalProdVal: 0, // 累计产值
  totalPayVal: 0, // 累计应付
  totalOwedVal: 0, // 累计未付
});
const formData = ref(initFormData());

// 表单校验规则
const formRules = computed(() => {
  const rules: Record<string, any> = {
    bizTitle: requiredInputRule("标题"),
    projId: requiredRule("项目"),
    compId: requiredRule("公司"),
    conId: requiredRule("合同名称"),
    applyPayAmt: [
      ...moneyRule("本次申报应付"),
      {
        // 按材料到货确认：应付不能大于本次申报产值（产值由明细实时汇总）
        validator: (_rule: any, value: any) => {
          if (formData.value.payMethod !== 2) return true;
          if (value === null || value === undefined || value === "") return true;
          return toBig(value).isLessThanOrEqualTo(toBig(formData.value.applyProdVal || 0));
        },
        message: "本次申报应付不能大于本次申报产值",
        trigger: "blur",
      },
    ],
  };
  return rules;
});

// ============================================================
// 7. 公共工具（日期 / 格式化 / 合计）
// ============================================================
/** 当前月份（当月月末最后一天 YYYY-MM-DD，与数据库 DATE 类型对齐） */
const currentMonth = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const last = 1;//new Date(y, m, 0).getDate();
  return `${y}-${String(m).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
};

/** YYYY-MM / YYYY-MM-DD 加上 n 个月，返回 YYYY-MM-DD（月末最后一天，完整日期，存储用） */
const addMonths = (yyyymm: string, n: number): string => {
  if (!yyyymm) return "";
  const ym = yyyymm.slice(0, 7); // 兼容 YYYY-MM 与 YYYY-MM-DD
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1 + (n || 0), 1); // 先取进位后的年月
  const ny = d.getFullYear();
  const nm = d.getMonth() + 1;
  const last = 1;//new Date(ny, nm, 0).getDate(); // 该月月末最后一天
  return `${ny}-${String(nm).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
};

/** 将任意 YYYY-MM / YYYY-MM-DD 规整为该月月末最后一天 YYYY-MM-DD（手动选月后用） */
const toMonthEnd = (val: string): string => {
  if (!val) return "";
  const ym = val.slice(0, 7); // 兼容 YYYY-MM 与 YYYY-MM-DD
  const [y, m] = ym.split("-").map(Number);
  const last = 1;//new Date(y, m, 0).getDate(); // 0 号 = 上月最后一天 = 本月月末
  return `${y}-${String(m).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
};

/** 日期显示：YYYY-MM-DD / YYYY-MM -> YYYY-MM；空值返回 "--" */
const formatYM = (val: any): string => {
  if (val === undefined || val === null || val === "") return "--";
  return String(val).slice(0, 7);
};

/** 施工期间禁用：只能选择上月及以前（禁用当月及以后） */
const disabledBuildPeriod = (time: Date): boolean => {
  const now = new Date();
  const firstOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  return time.getTime() >= firstOfThisMonth.getTime();
};

/** 百分比显示：80 -> 80% */
const formatPercent = (val: any): string => {
  if (val === undefined || val === null || val === "") return "--";
  return `${Number(val)}%`;
};

/** 通用合计方法：仅对指定金额字段求和 */
const summaryBuilder = (columns: any[], data: any[], amountProps: string[]): string[] =>
  columns.map((col: any, index: number) => {
    if (index === 0) return "合计";
    const p = col.property || col.prop;
    if (amountProps.includes(p)) {
      let total = new BigNumber(0);
      data.forEach((r: any) => {
        total = total.plus(toBig(r[p] || 0));
      });
      return total.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber()
        .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return "";
  });

// ============================================================
// 8. 明细表 - 非甲供材（按进度确认）
// ============================================================
const nonSelfSupplyTable = ref([]);
const nonSelfSupplyRef = ref();
const billPayratesList = ref([]);


// 当前款项类型筛选后的明细（校验 / 提交 / 汇总都用它）
const filteredNonSelfSupplyTable = computed(() => {
  const type = cust_pay_type.value;
  if (type === 'all' || type === undefined || type === null) {
    return nonSelfSupplyTable.value;
  }
  return nonSelfSupplyTable.value.filter((r: any) => r.payTypeId === type);
});

// 按款项类型过滤展示：all=全量；2062=进度款；2063=验收款
const displayNonSelfSupplyTable = computed({
  get() {
    return filteredNonSelfSupplyTable.value;
  },
  set(val: any[]) {
    const type = cust_pay_type.value;
    if (type === 'all' || type === undefined || type === null) {
      nonSelfSupplyTable.value = val;
      return;
    }
    // 只替换当前类型的行，其余类型原样保留
    const valMap = new Map(val.map((r: any) => [r.uuid, r]));
    const merged = nonSelfSupplyTable.value.map((r: any) =>
      r.payTypeId === type && valMap.has(r.uuid) ? valMap.get(r.uuid) : r
    );
    const existUuids = new Set(merged.map((r: any) => r.uuid));
    val.forEach((r: any) => {
      if (!existUuids.has(r.uuid)) merged.push(r);
    });
    nonSelfSupplyTable.value = merged;
  },
});

// 非甲供材明细中是否存在「进度款」行：存在时产值只能填在进度款行，验收款不得填产值
const hasProgressRow = computed(() => nonSelfSupplyTable.value.some((r) => r.payTypeId === PROGRESS_PAY_TYPE));

const prodColumns = createProdColumns({ paymentTypeOptions });

const nonSelfSupplySummary = (param: any) =>
  summaryBuilder(param.columns, param.data, ["prodVal", "payAmt", "costProdVal", "costPayAmt"]);

const addNonSelfSupply = () => {
  const newRow = {
    uuid: uuidv4(),
    id: undefined,
    conBillId: undefined,
    payTypeId: undefined,
    payRate: undefined,
    isCtrl: false,
    payIntvl: 0,
    prodVal: 0,
    payAmt: 0,
    buildPeriod: "",
    prodValPeriod: currentMonth(),
    payDate: "",
    costProdVal: 0,
    costPayAmt: 0,
  };
  nonSelfSupplyTable.value = [...nonSelfSupplyTable.value, newRow];
};

const deleteNonSelfSupply = (row: any) => {
  nonSelfSupplyTable.value = nonSelfSupplyTable.value.filter((item) => item.uuid !== row.uuid);
};

const recomputeNonSelfSupply = (row: any, column: string) => {
  // 选择款项类型时回填应付比例、是否强控、支付周期
  if (column === "payTypeId") {
    const target = billPayratesList.value.find((i) => i.payTypeId === row.payTypeId);
    const { payRate, isCtrl, payIntvl } = target || {};
    row.payRate = payRate;
    row.isCtrl = isCtrl;
    row.payIntvl = payIntvl;
  }
  const prodVal = toBig(row.prodVal || 0);
  const payRate = toBig(row.payRate || 0);
  // 本次应付 = 本次产值 × 应付比例（强控时锁定，不强控也给默认值，仍可手改）
  if (["prodVal", "payRate", "payTypeId", "isCtrl"].includes(column)) {
    row.payAmt = prodVal.times(payRate).dividedBy(100)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
  }
  // 付款期间 = 产值期间 + 支付周期(月)
  const payIntvl = Number(row.payIntvl) || 0;
  if (
    (column === "prodValPeriod" || column === "payTypeId" || column === "payIntvl") &&
    row.prodValPeriod
  ) {
    row.payDate = addMonths(row.prodValPeriod, payIntvl);
  }
  // 进度款/验收款互斥承载产值：存在进度款时，验收款行的产值强制为 0
  if (hasProgressRow.value && row.payTypeId === ACCEPT_PAY_TYPE) {
    row.prodVal = 0;
  }
};
const updateNonSelfSupplyRow = (row: any, data: any) => {
  const idx = nonSelfSupplyTable.value.findIndex((item: any) => item.uuid === row.uuid);
  if (idx === -1) return;
  const newData = [...nonSelfSupplyTable.value];
  newData[idx] = { ...newData[idx], ...data };
  nonSelfSupplyTable.value = newData;
};
const handleNonSelfSupplySave = async (data: any) => {
  const { row, column, newValue, oldValue, rowIndex } = data;
  // recomputeNonSelfSupply(row, column);

  if (column === 'costProdVal' || column === 'costPayAmt') {
    updateNonSelfSupplyRow(row, { [column]: newValue });
    return
  }
  // 选择款项类型时回填应付比例、是否强控、支付周期
  if (column === "payTypeId") {
    const target = billPayratesList.value.find((i) => i.payTypeId === row.payTypeId);
    const { payRate, isCtrl, payIntvl } = target || {};
    row.payRate = payRate;
    row.isCtrl = isCtrl;
    row.payIntvl = payIntvl;
  }
  const prodVal = toBig(row.prodVal || 0);
  const payRate = toBig(row.payRate || 0);
  // 本次应付 = 本次产值 × 应付比例（强控时锁定，不强控也给默认值，仍可手改）
  if (["prodVal", "payRate", "payTypeId", "isCtrl"].includes(column)) {
    row.payAmt = prodVal.times(payRate).dividedBy(100)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
  }
  // 付款期间 = 产值期间 + 支付周期(月)
  const payIntvl = Number(row.payIntvl) || 0;
  if (
    (column === "prodValPeriod" || column === "payTypeId" || column === "payIntvl") &&
    row.prodValPeriod
  ) {
    row.payDate = addMonths(row.prodValPeriod, payIntvl);
  }
  // 进度款/验收款互斥承载产值：存在进度款时，验收款行的产值强制为 0
  if (hasProgressRow.value && row.payTypeId === ACCEPT_PAY_TYPE) {
    row.prodVal = 0;
  }
  updateNonSelfSupplyRow(row, { ...row });
};

// ============================================================
// 9. 明细表 - 甲供材-主材
// ============================================================
const materialTable = ref([]);
const materialRef = ref();

// materialColumns 由 ./output-value-config 统一维护
const materialSummary = (param: any) =>
  summaryBuilder(param.columns, param.data, ["prodVal", "fineAmt", "prodVal", "payAmt", "costProdVal", "costPayAmt"]);

const addMaterial = (mtName?: string) => {
  const newRow = {
    uuid: uuidv4(),
    id: undefined,
    conBillId: undefined,
    mtId: undefined,
    mtName: mtName || "",
    mtModel: "",
    mtBrand: "",
    recvNum: 0,
    mtUnit: "",
    recvBillNo: "",
    recvPrice: 0,
    fineAmt: 0,
    prodVal: 0,
    payRate: 0,
    payAmt: 0,
    buildPeriod: "",
    prodValPeriod: currentMonth(),
    payDate: "",
    costProdVal: 0,
    costPayAmt: 0,
  };
  materialTable.value = [...materialTable.value, newRow];
};

const deleteMaterial = (row: any) => {
  materialTable.value = materialTable.value.filter((item) => item.uuid !== row.uuid);
  recalcMaterialPayAmt();
};

// ============================================================
// 10. 明细表 - 甲供材-零星
// ============================================================
const materialMinorTable = ref([]);
const materialMinorRef = ref();

// materialMinorColumns 由 ./output-value-config 统一维护
const materialMinorSummary = (param: any) =>
  summaryBuilder(param.columns, param.data, ["prodVal", "fineAmt", "prodVal", "payAmt", "costProdVal", "costPayAmt"]);

const addMaterialMinor = (mtName?: string) => {
  const newRow = {
    uuid: uuidv4(),
    id: undefined,
    conBillId: undefined,
    recvBillNo: "",
    mtName: mtName || "",
    prodVal: 0,
    fineAmt: 0,
    payRate: 0,
    payAmt: 0,
    buildPeriod: "",
    prodValPeriod: currentMonth(),
    payDate: "",
    costProdVal: 0,
    costPayAmt: 0,
    remark: "",
    annex: "",
    annexId: undefined,
    annexName: "",
  };
  materialMinorTable.value = [...materialMinorTable.value, newRow];
};

const deleteMaterialMinor = (row: any) => {
  materialMinorTable.value = materialMinorTable.value.filter((item) => item.uuid !== row.uuid);
  recalcMaterialPayAmt();
};

// ---- 行附件上传（功能暂未启用，模板中已注释触发按钮） ----
const openUploadForRow = (row: any) => {
  if (isDetail.value || !!billData.value.status) return;
  currentUploadRow.value = row;
  tempFileList.value = [];
  nextTick(() => {
    annexUploadRef.value?.triggerFileSelect();
  });
};
const handleUploadSuccess = (file: any) => {
  tempFileList.value = [file];
  if (currentUploadRow.value) {
    const annexId = file.id;
    const annexName = file.annexName || file.name;
    const rowIndex = materialMinorTable.value.findIndex((item) => item.uuid === currentUploadRow.value.uuid);
    if (rowIndex !== -1) {
      const newData = [...materialMinorTable.value];
      newData[rowIndex] = { ...newData[rowIndex], annexId, annexName };
      materialMinorTable.value = newData;
    }
    currentUploadRow.value = null;
  }
};
const handleViewAnnex = async (row: any) => {
  if (!row.annexId) {
    ElMessage.warning("该附件不存在");
    return;
  }
  try {
    const res = await commonApi.getFileList({ annexId: row.annexId });
    if (res.code === 200 && res.data && res.data.length > 0) {
      const file = res.data[0];
      const fileUrl = file.annexPath;
      if (fileUrl) {
        window.open(buildFileUrl(fileUrl), "_blank");
      } else {
        ElMessage.error("无法获取附件地址");
      }
    } else {
      ElMessage.error("附件不存在");
    }
  } catch (error) {
    ElMessage.error("查看附件失败，请稍后重试");
  }
};

// ============================================================
// 11. 弹窗（合同选择 / 材料收货选择）
// ============================================================
// ---- 主合同选择 ----
const mainConDialogVisible = ref(false);
const openMainConDialog = () => {
  if (userStore.isSuperAdmin) {
    // 超级管理员操作
    if (!formData.value.projId) {
      ElMessage.warning(`请先选择项目！`);
      return;
    }
    mainConDialogVisible.value = true;
  } else {
    if (isDetail.value) return;
    if (!formData.value.projId) {
      ElMessage.warning(`请先选择项目！`);
      return;
    }
    mainConDialogVisible.value = true;
  }
};
const handleMainConSelect = async (data) => {
  if (data && data.length > 0) {
    const newData = data || [];
    await getConDetail(newData[0].id);
    await getConTotal(newData[0].id);
    // 查询并带回款项类型数据
    await getConPayTypeData(newData[0].id);
  }
};
// 更新合同累计数据
const refreshConSumData = async () => {
  if (!formData.value.conId) return;
  await getConTotal(formData.value.conId);
}

// ---- 材料收货选择 ----
const mtDialogVisible = ref(false);
const openMaterialDialog = () => {
  if (!userStore.isSuperAdmin) {
    if (isDetail.value) return;
  };
  if (!formData.value.projId) {
    ElMessage.warning(`请先选择项目！`);
    return;
  }
  mtDialogVisible.value = true;
};
const handleMaterialSelect = async (data) => {
  if (data && data.length > 0) {
    const list = data || [];
    // 当合同产值确认方式为：“按材料到货确认” 时计划付款期间为当前月份
    const payDateMonth = formData.value.payMethod == 2 ? currentMonth() : addMonths(currentMonth(), 1);
    if (formData.value.selfSupplyType === 1) {
      // 甲供材-主材
      list.forEach((item) => {
        const exists = materialTable.value.some((recd) => recd.srcKeyId === item.keyid);
        if (!exists) {
          addMaterial();
          const prodVal = toBig(item.recvVal ?? 0).minus(toBig(item.dedAmt ?? 0))
            .decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
          const dataIndex = materialTable.value.length - 1;
          materialTable.value[dataIndex].srcKeyId = item.keyid;
          materialTable.value[dataIndex].recvBillNo = item.requestmark;
          materialTable.value[dataIndex].mtName = item.mtName;
          materialTable.value[dataIndex].mtModel = item.mtGg;
          materialTable.value[dataIndex].mtBrand = item.mtPp;
          materialTable.value[dataIndex].mtCz = item.mtCz;
          materialTable.value[dataIndex].mtUnit = item.mtUnit;
          materialTable.value[dataIndex].recvNum = item.recvNum;
          materialTable.value[dataIndex].recvPrice = item.recvPrice;
          const recvProdAmt = toBig(item.recvVal ?? 0)
            .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
            .toNumber();
          materialTable.value[dataIndex].recvProdAmt = recvProdAmt;
          materialTable.value[dataIndex].fineAmt = item.dedAmt;
          materialTable.value[dataIndex].prodVal = prodVal;
          materialTable.value[dataIndex].payRate = 100;
          materialTable.value[dataIndex].payAmt = prodVal;
          materialTable.value[dataIndex].buildPeriod = item.recvDate;
          materialTable.value[dataIndex].payIntvl = 1;
          // 当合同产值确认方式为：“按材料到货确认” 时计划付款期间为当前月份
          materialTable.value[dataIndex].payDate = payDateMonth;
          materialTable.value[dataIndex].srcOaRequestId = item.oaRequestId;
        }
      });
    } else {
      // 甲供材-零星
      list.forEach((item) => {
        const exists = materialMinorTable.value.some((recd) => recd.srcKeyId === item.keyid);
        if (!exists) {
          addMaterialMinor();
          const prodValMinor = toBig(item.recvVal ?? 0).minus(toBig(item.dedAmt ?? 0))
            .decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
          const dataIndex = materialMinorTable.value.length - 1;
          materialMinorTable.value[dataIndex].srcKeyId = item.keyid;
          materialMinorTable.value[dataIndex].recvBillNo = item.requestmark;
          materialMinorTable.value[dataIndex].mtName = item.mtTypeName;
          materialMinorTable.value[dataIndex].recvNum = item.recvNum;
          materialMinorTable.value[dataIndex].recvPrice = item.recvPrice;
          const recvProdAmt = toBig(item.recvVal ?? 0)
            .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
            .toNumber();
          materialMinorTable.value[dataIndex].recvProdAmt = recvProdAmt;
          materialMinorTable.value[dataIndex].fineAmt = item.dedAmt;
          materialMinorTable.value[dataIndex].prodVal = prodValMinor;
          materialMinorTable.value[dataIndex].payRate = 100;
          materialMinorTable.value[dataIndex].payAmt = prodValMinor;
          materialMinorTable.value[dataIndex].buildPeriod = item.recvDate;
          materialMinorTable.value[dataIndex].payIntvl = 1;
          // 当合同产值确认方式为：“按材料到货确认” 时计划付款期间为当前月份
          materialMinorTable.value[dataIndex].payDate = payDateMonth;
          materialMinorTable.value[dataIndex].srcOaRequestId = item.oaRequestId;
        }
      });
    }
    recalcMaterialPayAmt();
  }
};
const clearMaterialTable = async (data) => {
  materialTable.value = [];
};
const clearMaterialTableMinor = async (data) => {
  materialMinorTable.value = [];
};

// ============================================================
// 12. 主表字段联动（watch）
// ============================================================
// 三张明细表互斥显示（由 payMethod / 甲供材类型决定显示哪张），
// 主表只汇总「当前实际显示的那张表」，不把隐藏表的脏数据也算进来。
const activeDetailTable = computed(() => {
  const f = formData.value;
  // if (f.payMethod == 1) return nonSelfSupplyTable.value; // 非甲供材
  if (f.payMethod == 1) return filteredNonSelfSupplyTable.value;
  if (f.payMethod == 2 && f.isSelfSupply === true && f.selfSupplyType == 1)
    return materialTable.value; // 甲供材-主材
  if (
    (f.payMethod == 2 && f.isSelfSupply === false) ||
    (f.payMethod == 2 && f.isSelfSupply === true && f.selfSupplyType == 2)
  )
    return materialMinorTable.value; // 甲供材-零星
  return [];
});

/** 主表本次申报产值 = 当前显示明细表的本次产值之和 */
const detailApplyProdVal = computed(() => {
  let total = new BigNumber(0);
  const tableData = activeDetailTable.value;
  for (const item of tableData) {
    total = total.plus(toBig(item.prodVal || 0));
  }
  return total.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
});

/** 主表本次申报应付 = 当前显示明细表的本次应付之和（甲供材用 payAmt，非甲供材用 applyPayAmt） */
const detailApplyPayAmt = computed(() => {
  let total = new BigNumber(0);
  const tableData = activeDetailTable.value;
  for (const item of tableData) {
    total = total.plus(toBig(item.payAmt ?? item.applyPayAmt ?? 0));
  }
  return total.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
});
/** 明细表 - 成本复核产值汇总 */
const detailCostProdVal = computed(() => {
  let total = new BigNumber(0);
  const tableData = activeDetailTable.value;
  for (const item of tableData) {
    total = total.plus(toBig(item.costProdVal || 0));
  }
  return total.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
});

/** 明细表 - 成本复核应付汇总 */
const detailCostPayAmt = computed(() => {
  let total = new BigNumber(0);
  const tableData = activeDetailTable.value;
  for (const item of tableData) {
    total = total.plus(toBig(item.costPayAmt || 0));
  }
  return total.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
});

watch(
  [
    detailApplyProdVal,
    detailApplyPayAmt,
    detailCostProdVal,
    detailCostPayAmt,
    () => formData.value.costProdVal,
    () => formData.value.costPayAmt,
    () => formData.value.sumProdVal,
    () => formData.value.sumPayAmt,
  ],
  () => {
    const f = formData.value;
    f.applyProdVal = detailApplyProdVal.value;
    // 按材料到货确认(payMethod=2)时，本次申报应付由用户在卡片手输，不能由明细汇总覆盖
    if (f.payMethod !== 2) {
      f.applyPayAmt = detailApplyPayAmt.value;
    }
    f.costProdVal = detailCostProdVal.value;
    f.costPayAmt = detailCostPayAmt.value;
    // 含本单累计产值 = 累计产值 + 本次申报产值（有成本复核产值则用成本复核值）
    const sumProdVal = toBig(f.sumProdVal || 0);
    const costProdVal = toBig(f.costProdVal || 0);
    const applyProdVal = toBig(detailApplyProdVal.value);
    f.totalProdVal = sumProdVal.plus(costProdVal.isZero() ? applyProdVal : costProdVal)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();

    // 含本单累计应付 = 累计应付 + 本次申报应付（有成本复核应付则用成本复核值）
    // 按材料到货确认时取卡片手输的应付，其余情况仍取明细汇总
    const sumPayAmt = toBig(f.sumPayAmt || 0);
    const costPayAmt = toBig(f.costPayAmt || 0);
    const applyPayAmt = toBig(f.payMethod === 2 ? (f.applyPayAmt || 0) : detailApplyPayAmt.value);
    f.totalPayVal = sumPayAmt.plus(costPayAmt.isZero() ? applyPayAmt : costPayAmt)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
  },
  { immediate: true },
);

// ============================================================
// 12.1 按材料到货确认：按卡片应付比例分摊明细应付（payMethod=2）
// ============================================================
// 分摊比例的小数位，位数越多逐行保留2位后的累计尾差越小
const PAY_RATIO_DECIMALS = 12;

/**
 * 比例 = 卡片本次申报应付 / 当前明细本次申报产值之和
 * 行应付 = 行本次申报产值 × 比例（保留2位）；最后一行用「应付总额 - 前面各行之和」吸收尾差，
 * 使明细应付合计严格等于卡片手输的应付。产值之和实时汇总、不依赖联动 watch 的异步结果，
 * 因此与"先填应付 / 先出明细"的顺序无关。
 */
const recalcMaterialPayAmt = () => {
  const f = formData.value;
  // 仅产值申报方式为 2（按材料到货）时才需要重算，其他方式直接跳过
  if (f.payMethod !== 2) return;
  const table = activeDetailTable.value;
  // 明细表为空，无需计算
  if (!table || table.length === 0) return;

  // 1. 汇总所有明细行的产值（用 BigNumber 累加，保证金额精度）
  let prodValTotal = new BigNumber(0);
  table.forEach((row: any) => { prodValTotal = prodValTotal.plus(toBig(row.prodVal || 0)); });

  // 2. 计算分摊比例 = 本次申报应付金额 / 申报产值总和
  //    产值总和 <= 0 时分母无效，比例置 0（此时各行的本次申报应付金额也会被算成 0）
  const ratio = prodValTotal.isLessThanOrEqualTo(0)
    ? new BigNumber(0)
    : toBig(f.applyPayAmt || 0).dividedBy(prodValTotal)
      .decimalPlaces(PAY_RATIO_DECIMALS, BigNumber.ROUND_HALF_UP);
  console.log("分摊比例:", ratio.toString());
  // 3. 前 n-1 行按比例分摊并保留 2 位，同时累加已分摊金额
  let allocated = new BigNumber(0);
  for (let i = 0; i < table.length - 1; i++) {
    const payAmt = toBig(table[i].prodVal || 0).times(ratio)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
    table[i].payAmt = payAmt;
    allocated = allocated.plus(payAmt);
  }
  // 4. 最后一行吸收尾差：应付总额 - 前面各行之和，保证明细合计 = 卡片应付
  const last = table[table.length - 1];
  const lastPayAmt = toBig(f.applyPayAmt || 0).minus(allocated)
    .decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
  if (last.payAmt !== lastPayAmt) last.payAmt = lastPayAmt;
};

// 当前明细表是否已有调差行（srcKeyId = -1），每张表只允许一条
const hasAdjustRow = computed(() =>
  activeDetailTable.value.some((row: any) => row.srcKeyId === -1)
);

// 新增调差行：接收产值固定 1（约束本次申报产值 ≤ 1），其余字段沿用默认模板且保持可编辑
const addAdjustRow = () => {
  if (formData.value.payMethod !== 2) return;
  if (hasAdjustRow.value) {
    ElMessage.warning("调差明细只能新增一条");
    return;
  }
  // 与主表 activeDetailTable 的判断保持一致，决定往哪张表新增
  const isMain = formData.value.isSelfSupply === true && formData.value.selfSupplyType == 1;
  if (isMain) {
    addMaterial('产值调差新增')
  } else {
    addMaterialMinor('产值调差新增');
  }
  const rows = isMain ? materialTable.value : materialMinorTable.value;
  const row = rows[rows.length - 1];
  row.srcKeyId = -1; // 调差新增的srcKeyId默认-1，后端根据此字段判断是否为调差行
  row.recvProdAmt = 1; // 调差行接收产值固定为1，用于处理尾差
  // 调差行参与比例分摊与尾差吸收（它位于末尾，吸收全部尾差）
  recalcMaterialPayAmt();
};

// 非甲供材：存在进度款行时，自动清空所有验收款行的产值/应付，保证「产值只由进度款承载」
watch(
  nonSelfSupplyTable,
  () => {
    if (!hasProgressRow.value) return;
    let changed = false;
    const next = nonSelfSupplyTable.value.map((r: any) => {
      if (r.payTypeId === ACCEPT_PAY_TYPE && !toBig(r.prodVal || 0).isZero()) {
        changed = true;
        return { ...r, prodVal: 0, payAmt: 0 };
      }
      return r;
    });
    if (changed) nonSelfSupplyTable.value = next;
  },
  { deep: true },
);

// 产值申报方式切换：非甲供材(payMethod=1)时强制 isSelfSupply=false，否则为甲供材
watch(
  notMaterial,
  () => {
    if (notMaterial.value === true) {
      formData.value.isSelfSupply = false;
    } else formData.value.isSelfSupply = true;
  },
  { immediate: true },
);

// ============================================================
// 13. 数据加载
// ============================================================

// 生成业务流水号
const generateApplyNo = async () => {
  try {
    const res = await commonApi.getBillNo({ bizType: formType.CON_PROD });
    if (res.code === 200 && res.data) {
      billData.value.bizNo = res.data;
    }
  } catch (error) {
    console.error("生成请款单号失败:", error);
  }
};

// 选择项目：回填公司/片区信息并清空原合同
const changeProject = async (value: number) => {
  if (value) {
    const res = await projectAreaApi.getInfoByProjId({ id: value });
    if (res.code === 200 && res.data) {
      const { compName, compId, segId, segName, segNo } = res.data;
      formData.value.compId = compId || "";
      formData.value.compName = compName || "";
      formData.value.segId = segId || "";
      formData.value.segName = segName || "";
      formData.value.segNo = segNo || "";
      // 清空原合同相关信息
      clearContractInfo();
    }
  }
};
// 处理公司变更
const handleCompChange = () => {
  // 切换公司时，清除已选合同及相关明细
  clearContractInfo();
  // 以下按需清空，建议一起清空避免脏数据
  // nonSelfSupplyTable.value = [];
  // materialTable.value = [];
  // materialMinorTable.value = [];
  // payTypeList.value = [{ label: '全部', value: 'all' }];
  // cust_pay_type.value = 'all';
};
// 清空与合同相关的回填字段（切换项目时调用）
const clearContractInfo = () => {
  const f = formData.value;
  f.conId = null;
  f.conName = "";
  f.supId = null;
  f.supName = "";
  f.conTypeId = null;
  f.conTypeName = "";
  f.conSysNo = "";
  f.conPhyNo = "";
  f.signAmt = 0;
  f.addAmt = 0;
  f.sumChangeAmt = 0;
  f.preSettleAmt = 0;
  f.sumProdVal = 0;
  f.sumPayAmt = 0;
  f.sumAppyAmt = 0;
  f.sumPaidAmt = 0;
  f.sumOwedAmt = 0;
  f.taxRate = 0;
  f.prepaidAmt = 0;
};

// 查询合同详情
const getConDetail = async (inputConId) => {
  if (!inputConId) return;
  try {
    const res = await contractLedgerApi.getContractLedgerById({ id: inputConId });
    if (res.code === 200 && res.data) {
      const { conMain, billPayrates } = res.data;
      if (formData.value.projId != conMain.projId) {
        await changeProject(conMain.projId);
        formData.value.projId = conMain.projId;
      }
      formData.value.segId = conMain.segId;
      formData.value.segName = conMain.segName;
      formData.value.compId = conMain.companyId;
      formData.value.compName = conMain.companyName || "";

      billPayratesList.value = billPayrates || []; // 产值明细（非甲供材）的款项类型
      formData.value.conId = conMain?.id;
      formData.value.conName = conMain?.conName || "";
      formData.value.conPhyNo = conMain?.conPhyNo || "";
      formData.value.conSysNo = conMain?.conSysNo || "";
      formData.value.supId = conMain?.supId;
      formData.value.supName = conMain?.supName || "";
      formData.value.conTypeId = conMain?.conTypeId;
      formData.value.conTypeName = conMain?.conTypeName || "";
      formData.value.signAmt = conMain?.signAmt || 0;
      formData.value.payMethod = conMain?.payMethod;
      formData.value.taxRate = conMain?.taxRate || 0;
    }
  } catch (error) {
    console.error("查询合同详情失败:", error);
  }
};

// 查询合同累计数据
const getConTotal = async (inputConId) => {
  if (!inputConId) return;
  try {
    // 0=产值,1=应付,2=请款,3=已付,4=欠款,5=扣款,6=已扣,7=变更,8=签证，10=补充合同, 14=已付预付款金额
    formData.value.sumProdVal = 0;
    formData.value.sumPayAmt = 0;
    formData.value.sumChangeAmt = 0;
    formData.value.addAmt = 0;
    formData.value.prepaidAmt = 0;
    const res = await cumulativeDataApi.getAccumData({
      conId: inputConId,
      typeList: [0, 1, 7, 8, 10, 14],
    });
    if (res.code === 200 && res.data) {
      const list = res.data || [];
      list.forEach((item) => {
        // 归档 + 在途
        const total = toBig(item.archAmt || 0).plus(toBig(item.inTransAmt || 0));
        switch (item.type) {
          case 0: // 产值
            formData.value.sumProdVal = toBig(formData.value.sumProdVal).plus(total).toNumber();
            break;
          case 1: // 应付
            formData.value.sumPayAmt = toBig(formData.value.sumPayAmt).plus(total).toNumber();
            break;
          case 7: // 变更
            formData.value.sumChangeAmt = toBig(formData.value.sumChangeAmt).plus(total).toNumber();
            break;
          case 8: // 签证
            formData.value.sumChangeAmt = toBig(formData.value.sumChangeAmt).plus(total).toNumber();
            break;
          case 10: // 补充合同
            formData.value.addAmt = toBig(formData.value.addAmt).plus(total).toNumber();
            break;
          case 14: // 已付预付款金额
            formData.value.prepaidAmt = toBig(formData.value.prepaidAmt).plus(total).toNumber();
            break;
          default:
            break;
        }
      });
    }
  } catch (error) {
    console.error("查询合同累计数据失败:", error);
  }

  // 取预结算金额
  try {
    const res = await cumulativeDataApi.getSettleData({
      conId: inputConId,
      typeList: [0, 1],
    });

    if (res.code !== 200 || !res.data) {
      console.warn("获取合同结算信息失败:", res.message);
      return;
    }

    const stMap = new Map();
    res.data.forEach((item) => {
      stMap.set(item.type, item.archAmt || 0);
    });

    const [preSettleAmt, settledAmt] = [0, 1].map((type) => stMap.get(type) || 0);

    if ((settledAmt || 0) > 0)
      formData.value.preSettleAmt = settledAmt;
    else formData.value.preSettleAmt = preSettleAmt;
  } catch (error) {
    console.error("获取合同结算信息失败:", error);
  }
};

// 查询合同款项类型数据，自动新增非甲供材明细行
const getConPayTypeData = async (inputConId) => {
  if (!inputConId) return;
  try {
    const res = await contractLedgerApi.getContractPayRateList({ conId: inputConId });
    if (res.code === 200 && res.data) {
      cust_pay_type.value = 'all';
      let defaultList: any = [{ label: '全部', value: 'all' }];
      nonSelfSupplyTable.value = [];
      const list = res.data || [];
      // 是否有进度款
      const hasProgress = list?.some((item) => item.payTypeId === PROGRESS_PAY_TYPE);

      // 预付款比例（用于与进度款/验收款累加）
      const advanceItem = list.find((item) => item.payTypeId === ADVANCE_PAY_TYPE);
      const advanceRate = toBig(advanceItem?.payRate ?? 0);

      list.forEach((item) => {
        // 仅处理进度款、验收款
        if (item.payTypeId === PROGRESS_PAY_TYPE || item.payTypeId === ACCEPT_PAY_TYPE) {
          // 2062-进度 2063-验收
          addNonSelfSupply();
          const lastIndex = nonSelfSupplyTable.value.length - 1;
          const row = nonSelfSupplyTable.value[lastIndex];
          row.payTypeId = item.payTypeId;
          // row.payRate = item.payRate; // 应付比例
          row.isCtrl = item.isCtrl;
          row.payIntvl = item.payIntvl;
          row.payDate = addMonths(currentMonth(), item.payIntvl);
          // 应付比例
          const baseRate = toBig(item.payRate ?? 0);

          if (item.payTypeId === PROGRESS_PAY_TYPE) {
            row.hasVal = true;

            // 有进度款场景 - 进度款行
            // 应付比例 = 预付款比例 + 进度款比例；承载产值
            row.payRate = advanceRate
              .plus(baseRate)
              .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
              .toNumber();
            // 进度款
            defaultList.push({ label: '进度款', value: 2062 })
          } else if (item.payTypeId === ACCEPT_PAY_TYPE) {
            if (hasProgress) {
              row.hasVal = false;

              // 有进度款场景 - 验收款行：只能录应付，不能录产值
              // 应付比例维持合同原验收款比例
              row.payRate = baseRate
                .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
                .toNumber();
            } else {
              row.hasVal = true;

              // 无进度款场景 - 验收款行：承载产值
              // 应付比例 = 预付款比例 + 验收款比例
              row.payRate = advanceRate
                .plus(baseRate)
                .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
                .toNumber();
            }
            // 验收款
            defaultList.push({ label: '验收款', value: 2063 })
          }
        }
      });
      // 保存款项类型
      payTypeList.value = defaultList;
    }
  } catch (error) {
    console.error("加载合同支付比例信息失败:", error);
  }
};

const getContractYskAmt = async (inputConId) => {
  if (!inputConId) return;
  try {
    // 1-应收款最大可填金额
    const res = await contractLedgerApi.getContractYskAmt({
      conId: inputConId,
      typeList: [0, 1],
    });
    let yskAmt = new BigNumber(0);
    let yskTotalAmt = new BigNumber(0);
    for (const item of res.data) {
      if (item.type === 1) {
        yskTotalAmt = toBig(item.amount ?? 0);
      } else if (item.type === 0) {
        yskAmt = toBig(item.amount ?? 0);
      }
    }
    return yskTotalAmt.minus(yskAmt).toNumber();
  } catch (error) {
    console.error("查询合同验收数据失败:", error);
  }
};

// 加载产值申报详情
const loadDetail = async () => {
  if (!prodId.value) return;
  const res = await outputDeclarationApi.getProdValById({ id: prodId.value, isWithFlow: true });
  if (res.code === 200 && res.data) {
    const { flowList, flowBase, bill, prodVal, conMain, billPayrates, billMaterials, annexList, cstM } = res.data;
    billData.value = { ...billData.value, ...bill };
    conMainData.value = { ...conMainData.value, ...conMain };
    flowListData.value = { ...flowListData.value, ...flowList };
    flowBaseData.value = { ...flowBaseData.value, ...flowBase };
    cstMData.value = { ...cstMData.value, ...cstM };

    formData.value.projId = flowBase.projId;
    formData.value.projName = flowBase.projName;
    await changeProject(formData.value.projId);
    await getConInfoAmt(bill.conId);
    formData.value.conBillId = prodVal.conBillId;
    formData.value.flowId = billData.value.flowId;
    formData.value.segId = flowBaseData.value.segId;
    formData.value.segNo = flowBaseData.value.segNo;
    formData.value.segName = flowBaseData.value.segName;
    formData.value.deptName = flowBaseData.value.deptName;
    formData.value.mguName = flowBaseData.value.mguName;
    formData.value.compId = flowBaseData.value.compId;
    formData.value.compName = flowBaseData.value.compName;
    formData.value.userName = flowBaseData.value.userName || "";
    formData.value.createDate = billData.value.createDate || "";
    formData.value.bizNo = billData.value.bizNo || "";
    formData.value.bizTitle = billData.value.bizTitle || "";

    formData.value.id = prodVal.id;
    formData.value.conId = bill.conId;
    formData.value.conName = prodVal.conName;
    formData.value.conSysNo = prodVal?.conSysNo || "";
    formData.value.supId = prodVal.supId;
    formData.value.supName = prodVal.supName;
    formData.value.conTypeId = prodVal.conTypeId;
    formData.value.conTypeName = prodVal.conTypeName;
    formData.value.payMethod = prodVal.payMethod;

    formData.value.signAmt = prodVal.signAmt;
    formData.value.addAmt = prodVal.addAmt;
    formData.value.sumChangeAmt = prodVal.sumChangeAmt;
    formData.value.preSettleAmt = prodVal.preSettleAmt;

    formData.value.sumProdVal = prodVal.sumProdVal;
    formData.value.sumPayAmt = prodVal.sumPayAmt;
    formData.value.sumOwedAmt = prodVal.sumOwedAmt;
    formData.value.status = prodVal.status;

    formData.value.applyProdVal = prodVal.applyProdVal;
    formData.value.applyPayAmt = prodVal.applyPayAmt;
    formData.value.applyDesc = prodVal.applyDesc;
    formData.value.costProdVal = prodVal.costProdVal;
    formData.value.costPayAmt = prodVal.costPayAmt;
    formData.value.totalProdVal = prodVal.totalProdVal;
    formData.value.totalPayVal = prodVal.totalPayVal;
    formData.value.isSelfSupply = prodVal.isMaterial;
    formData.value.selfSupplyType = prodVal.materialType;
    formData.value.taxRate = conMain.taxRate;

    cust_pay_type.value = 'all'; // 初始化为全部
    let defaultList: any = [{ label: '全部', value: 'all' }];
    nonSelfSupplyTable.value = billPayrates?.map((item) => ({ ...item, uuid: uuidv4() })) || [];
    billPayrates?.forEach(el => {
      if (el.payTypeId == PROGRESS_PAY_TYPE) {
        // 进度款 2062
        defaultList.push({ label: '进度款', value: PROGRESS_PAY_TYPE })
      }
      if (el.payTypeId == ACCEPT_PAY_TYPE) {
        // 验收款 2063
        defaultList.push({ label: '验收款', value: ACCEPT_PAY_TYPE })
      }
    });
    // 保存款项类型
    payTypeList.value = defaultList;

    if (formData.value.payMethod == 2 && formData.value.isSelfSupply === true && formData.value.selfSupplyType == 1) {
      materialTable.value = billMaterials?.map((item) => ({ ...item, uuid: uuidv4() })) || [];
    } else {
      materialMinorTable.value = billMaterials?.map((item) => ({ ...item, uuid: uuidv4() })) || [];
    }

    if (annexList && annexList.length > 0) {
      annexFileList.value = annexList.map((item: any) => ({
        ...item,
        name: item.annexName,
        url: item.annexPath,
      }));
    }
  }
};
// 单独获取 已付预付款金额 
const getConInfoAmt = async (conId: any) => {
  if (!conId) return;
  try {
    const res = await cumulativeDataApi.getAccumData({
      conId: conId,
      typeList: [14], // 14: 已付预付款金额
    });
    if (res.code === 200 && res.data) {
      const list = res.data || [];
      const tagetData = list.find((item) => item.type == 14);
      if (tagetData) {
        // 归档 + 在途
        const total = toBig(tagetData.archAmt || 0).plus(toBig(tagetData.inTransAmt || 0));
        formData.value.prepaidAmt = total.toNumber();
      }
    }
  } catch (error) {

  }
}
// 初始化（新增/编辑/详情）
const initData = async () => {
  loadingForm.value = true;
  try {
    await initDictData();
    if (isAdd.value) {
      await generateApplyNo();
      if (conId.value) {
        await getConDetail(conId.value); // 查询合同详情
        await getConTotal(conId.value); // 查询合同累计数据
        await getConPayTypeData(conId.value); // 查询合同款项类型并自动新增明细行
      }
    } else if (prodId.value) {
      await loadDetail();
      if (isEdit.value) formData.value.prodValPeriod = dateUtil().format("YYYY-MM-DD");
    }
  } catch (error) {
    console.log("initData error", error);
  } finally {
    loadingForm.value = false;
  }
};

// ============================================================
// 14. 校验
// ============================================================
// 提交前校验明细表
const validateProdTables = async () => {
  const f = formData.value;

  if (f.payMethod == 1) {
    const allRows = nonSelfSupplyTable.value || [];              // 全量
    const rows = filteredNonSelfSupplyTable.value || [];         // 当前筛选

    // 空判断用全量
    if (allRows.length === 0) {
      ElMessage.error("请先添加产值明细！");
      return false;
    }
    // 当前筛选下没有可校验的行
    if (rows.length === 0) {
      ElMessage.error("当前款项类型下没有可校验的明细！");
      return false;
    }
    // 通用：每行必须有款项类型
    for (const row of rows) {
      if (!row.payTypeId) {
        ElMessage.error("请选择款项类型！");
        return false;
      }
    }

    // ★ 是否存在进度款：以全量为准
    const hasProgress = allRows.some((r) => r.payTypeId === PROGRESS_PAY_TYPE);
    const progressRows = rows.filter((r) => r.payTypeId === PROGRESS_PAY_TYPE);
    const acceptRows = rows.filter((r) => r.payTypeId === ACCEPT_PAY_TYPE);

    let appYskAmt = new BigNumber(0);
    let yskRate = new BigNumber(0);

    // 有进度款时：验收款不得有产值（用 hasProgress 判断，不受筛选影响）
    if (hasProgress) {
      for (const row of allRows) {
        if (row.payTypeId === ACCEPT_PAY_TYPE && !toBig(row.prodVal || 0).isZero()) {
          ElMessage.error("已存在进度款，验收款不得填写产值金额！");
          return false;
        }
      }
    }

    // 进度款行逐行校验（只校验筛选出来的）
    if (progressRows.length > 0) {
      for (const row of progressRows) {
        // 本次申报产值、本次申报应付是否有值
        const hasAmount = !toBig(row.prodVal || 0).isZero() || !toBig(row.payAmt || 0).isZero();

        if ((!row.buildPeriod || !row.prodValPeriod || !row.payDate) && hasAmount) {
          ElMessage.error("进度款行的施工期间、产值期间、计划付款期间均不能为空！");
          return false;
        }
        if (dayjs(row.payDate).startOf("month").isBefore(dayjs(row.prodValPeriod).startOf("month")) && hasAmount) {
          ElMessage.error("计划付款期间不能早于产值期间！");
          return false;
        }
        if (dayjs(row.prodValPeriod).startOf("month").isBefore(dayjs(row.buildPeriod).startOf("month")) && hasAmount) {
          ElMessage.error("产值期间不能早于施工期间！");
          return false;
        }
      }
    }

    // 验收款行逐行校验
    if (acceptRows.length > 0) {
      // 无进度款：产值必须填在验收款行
      // if (acceptRows.length === 0 && progressRows.length === 0) {
      //   ElMessage.error("无进度款时，必须存在验收款明细并填写产值！");
      //   return false;
      // }
      for (const row of acceptRows) {
        if (
          (!row.buildPeriod || !row.prodValPeriod || !row.payDate) &&
          (!toBig(row.prodVal || 0).isZero() || !toBig(row.payAmt || 0).isZero())
        ) {
          ElMessage.error("验收款行的施工期间、产值期间、计划付款期间均不能为空！");
          return false;
        }
        // 拆开：月份比较 + 金额判断
        if (
          dayjs(row.payDate).startOf("month").isBefore(dayjs(row.prodValPeriod).startOf("month")) &&
          (!toBig(row.prodVal || 0).isZero() || !toBig(row.payAmt || 0).isZero())
        ) {
          ElMessage.error("计划付款期间不能早于产值期间！");
          return false;
        }
        if (
          dayjs(row.prodValPeriod).startOf("month").isBefore(dayjs(row.buildPeriod).startOf("month")) &&
          (!toBig(row.prodVal || 0).isZero() || !toBig(row.payAmt || 0).isZero())
        ) {
          ElMessage.error("产值期间不能早于施工期间！");
          return false;
        }
        yskRate = toBig(row.payRate || 0);
        appYskAmt = appYskAmt.plus(toBig(row.payAmt || 0));
      }

      // ★ 这里原来是 progressRows.length > 0，改成 hasProgress
      if (hasProgress) {
        const yskAmt = await getContractYskAmt(formData.value.conId);
        const safeYskAmt = toBig(yskAmt ?? 0);
        const safeApplyProdVal = toBig(formData.value.applyProdVal ?? 0);
        const yskOverAmt = safeYskAmt
          .plus(safeApplyProdVal.times(yskRate).dividedBy(100))
          .minus(appYskAmt);
        const yskCanAmt = safeYskAmt.plus(safeApplyProdVal.times(yskRate).dividedBy(100));
        if (yskOverAmt.isLessThan(0)) {
          ElMessage.error(
            "验收款申报应付金额超产值！最大可申报验收款应付额度：" +
            yskCanAmt.decimalPlaces(2).toString() + "元。"
          );
          return false;
        }
      }
    }
  } else if (f.payMethod == 2) {
    const matRows = activeDetailTable.value;
    if (!matRows || matRows.length === 0) {
      ElMessage.error("请先添加产值明细！");
      return false;
    }
    for (const row of matRows) {
      // 使用 BigNumber 比较
      const prodVal = toBig(row.prodVal || 0);
      const payAmt = toBig(row.payAmt || 0);
      const recvProdAmt = toBig(row.recvProdAmt || 0).decimalPlaces(2, BigNumber.ROUND_HALF_UP);

      // 本次申报产值允许填 0（>= 0），仅拦截负数（如导入数据绕过输入控件的情况）
      if (prodVal.isLessThan(0)) {
        ElMessage.error("产值明细表中，本次申报产值不能为负数！");
        return false;
      }
      // 产值为 0 时按规则分摊的应付也为 0，属于合法情况，无需拦截
      if (!prodVal.isZero() && payAmt.isZero()) {
        ElMessage.error("产值明细表中，应付金额不能为0！");
        return false;
      }
      if (prodVal.isGreaterThan(recvProdAmt)) {
        ElMessage.error("产值明细表中，本次申报产值不能大于接收产值！");
        return false;
      }
      if (!row.buildPeriod || !row.prodValPeriod || !row.payDate) {
        ElMessage.error("产值明细表中，施工期间、产值期间、计划付款期间均不能为空！");
        return false;
      }
      if (dayjs(row.payDate).startOf("month").isBefore(dayjs(row.prodValPeriod).startOf("month"))) {
        ElMessage.error("产值明细表中，计划付款期间不能早于产值期间！");
        return false;
      }
      if (dayjs(row.prodValPeriod).startOf("month").isBefore(dayjs(row.buildPeriod).startOf("month"))) {
        ElMessage.error("产值明细表中，产值期间不能早于施工期间！");
        return false;
      }
    }
  }
  return true;
};

// 校验失败后：滚动到第一个错误项并聚焦对应控件
const focusFirstError = (invalidFields?: Record<string, any>) => {
  const firstProp = Object.keys(invalidFields ?? {})[0];
  if (!firstProp) return;
  const formInst = formRef.value as any;
  const field = formInst?.fields?.find((f: any) => f.prop === firstProp);
  const el = field?.$el as HTMLElement | undefined;
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  nextTick(() => {
    const focusable = el.querySelector<HTMLElement>(
      'input:not([type="hidden"]), textarea, .el-select__wrapper, .el-date-editor input, [tabindex]',
    );
    focusable?.focus({ preventScroll: true });
  });
};

// ============================================================
// 15. 提交 / 保存 / 删除 / 作废
// ============================================================
// 构建提交参数
const buildSubmitParams = () => {
  let params: any = {
    bill: {
      ...billData.value,
      id: billData.value.id || undefined,
      bizTitle: formData.value.bizTitle,
      bizItemCode: formType.CON_PROD,
      segId: formData.value.segId,
      segName: formData.value.segName,
      segNo: formData.value.segNo,
      projId: formData.value.projId,
      compId: formData.value.compId,
      compName: formData.value.compName,
      flowId: formData.value.flowId,
      conId: formData.value.conId,
      bizNo: billData.value.bizNo,
    },
    prodVal: {
      id: formData.value.id,
      conBillId: formData.value.conBillId,
      conId: formData.value.conId,
      status: formData.value.status,
      signAmt: formData.value.signAmt ?? "",
      addAmt: formData.value.addAmt ?? "",
      sumChangeAmt: formData.value.sumChangeAmt ?? "",
      preSettleAmt: formData.value.preSettleAmt ?? "",
      sumProdVal: formData.value.sumProdVal ?? "",
      sumPayAmt: formData.value.sumPayAmt ?? "",
      sumAppyAmt: formData.value.sumAppyAmt ?? "",
      sumPaidAmt: formData.value.sumPaidAmt ?? "",
      sumOwedAmt: formData.value.sumOwedAmt ?? "",
      conTypeId: formData.value.conTypeId ?? 0,
      payMethod: formData.value.payMethod ?? "",
      applyProdVal: formData.value.applyProdVal ?? "",
      applyPayAmt: formData.value.applyPayAmt ?? "",
      applyDesc: formData.value.applyDesc ?? "",
      costProdVal: formData.value.costProdVal ?? "",
      costPayAmt: formData.value.costPayAmt ?? "",
      totalProdVal: formData.value.totalProdVal ?? "",
      totalPayVal: formData.value.totalPayVal ?? "",
      isMaterial: formData.value.isSelfSupply,
      materialType: formData.value.selfSupplyType,
      prodValPeriod: formData.value.prodValPeriod,
    },
    // billPayrates: formData.value.payMethod === 1 ? nonSelfSupplyTable.value : [],
    billPayrates: formData.value.payMethod === 1 ? filteredNonSelfSupplyTable.value : [],
    billMaterials:
      formData.value.payMethod == 2 && formData.value.isSelfSupply === true && formData.value.selfSupplyType == 1
        ? materialTable.value
        : materialMinorTable.value,
    annexList: annexFileList.value || [],
  };
  if (cstMData.value?.allocDs && cstMData.value.allocDs?.length > 0) {
    params.cstM = {
      ...cstMData.value,
      projId: formData.value.projId,
      bizType: "CON_PROD",
    };
  }
  return params;
};

// 同步产值期间到当前明细表
const syncProdValPeriod = async () => {
  if (notMaterial.value === true) {
    nonSelfSupplyTable.value.forEach((item) => {
      item.prodValPeriod = formData.value.prodValPeriod;
    });
  } else if (mainMaterial.value === true) {
    materialTable.value.forEach((item) => {
      item.prodValPeriod = formData.value.prodValPeriod;
    });
  } else if (miscMaterial.value === true) {
    materialMinorTable.value.forEach((item) => {
      item.prodValPeriod = formData.value.prodValPeriod;
    });
  }
};

// 保存
const handleSave = async () => {
  if (!userStore.isSuperAdmin) {
    if (isDetail.value) return;
    if (!formRef.value) return;
  };
  try {
    await formRef.value.validateField(["bizTitle", "projId", "conId"]);
    submitLoading.value = true;
    await syncProdValPeriod();
    const params = buildSubmitParams();
    const res = await outputDeclarationApi.saveProdVal(params);
    if (res.code === 200 && res.data) {
      await new Promise((resolve) => setTimeout(resolve, 800));
      ElMessage.success("保存成功");
      emit("success", formData);
      formData.value.id = res.data;
      prodId.value = formData.value.id;
      await loadDetail();
    }
  } catch (error) {
    focusFirstError(error as Record<string, any>);
    console.error("保存失败:", error);
  } finally {
    submitLoading.value = false;
  }
};

// 提交
const handleSubmit = async () => {
  if (!userStore.isSuperAdmin && isDetail.value) return;
  if (!formRef.value) return;
  try {
    await formRef.value.validate();
    if (formData.value.isSelfSupply === true && (formData.value.selfSupplyType === null || !formData.value.selfSupplyType)) {
      ElMessage.error("请选择甲供材类型！");
      return false;
    }
    if ((formData.value.applyProdVal ?? 0) === 0 && (formData.value.applyPayAmt ?? 0) === 0) {
      ElMessage.error("未填写产值或应付，请核对后提交！");
      return false;
    }

    await getConTotal(formData.value.conId);
    const isSuc = await validateProdTables();
    if (isSuc === false) {
      return false;
    }

    // 使用 BigNumber 比较
    const preSettleAmt = toBig(formData.value.preSettleAmt || 0);
    const signAmt = toBig(formData.value.signAmt || 0);
    const addAmt = toBig(formData.value.addAmt || 0);
    const totalProdVal = toBig(formData.value.totalProdVal || 0);
    const totalPayVal = toBig(formData.value.totalPayVal || 0);
    let ctrlAmt: BigNumber;
    if (preSettleAmt.isGreaterThan(0)) {
      ctrlAmt = preSettleAmt;
    } else {
      ctrlAmt = signAmt.plus(addAmt);
    }

    // 甲供材 不校验, 非甲供材才校验，payMethod：1=按进度确认(非甲供材)，2=按材料到货确认(甲供材)
    if (formData.value.payMethod === 1) {
      if (ctrlAmt.isLessThan(totalProdVal)) {
        ElMessage.error("期末累计产值金额已超合同金额！不可提交！");
        return false;
      }
      if (ctrlAmt.isLessThan(totalPayVal)) {
        ElMessage.error("期末累计应付金额已超合同金额！不可提交！");
        return false;
      }
    }

    submitLoading.value = true;
    await syncProdValPeriod();
    const params = buildSubmitParams();
    console.log("params", params);
    const res = await outputDeclarationApi.submitProdVal(params);
    if (res.code === 200) {
      ElMessage.success("提交成功，已发起审批！");
      const redirectRes = await commonApi.generateRedirectUrl({ oaRequestId: res.data });
      goBack();
      if (redirectRes.code === 200 && redirectRes.data) {
        setTimeout(() => {
          window.open(redirectRes.data, "_blank");
        }, 800);
      }
    }
    emit("success", formData);
  } catch (error) {
    focusFirstError(error as Record<string, any>);
    console.error("提交失败:", error);
  } finally {
    submitLoading.value = false;
  }
};

const handleDelete = () => {
  ElMessageBox.confirm("确定要删除吗？", "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  }).then(async () => {
    try {
      const res = await outputDeclarationApi.delProdVal({ id: formData.value.id });
      if (res.code === 200) {
        ElMessage.success("删除成功");
        goBack();
      }
    } catch (error) {
      console.error("删除失败:", error);
    }
  });
};

const handleCancel = () => {
  ElMessageBox.confirm("确定要作废吗？", "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  }).then(async () => {
    try {
      const res = await outputDeclarationApi.voidProdVal({ id: formData.value.id });
      if (res.code === 200) {
        ElMessage.success("作废成功");
        goBack();
      }
    } catch (error) {
      console.error("作废失败:", error);
    }
  });
};

const handleViewProcess = async () => {
  if (flowListData.value && flowListData.value?.wfFlowId) {
    try {
      const redirectRes = await commonApi.generateRedirectUrl({ oaRequestId: flowListData.value.wfFlowId });
      if (redirectRes.code === 200 && redirectRes.data) {
        window.open(redirectRes.data, "_blank");
      }
    } catch (error) {
      console.error("查看流程失败:", error);
    }
  } else {
    ElMessage.warning("暂无流程信息");
  }
};

const handleArchiving = async () => {
  if (isAdd.value) {
    ElMessage.warning("请先保存再归档！");
    return;
  }
  try {
    const params = {
      bizItemCode: formType.CON_PROD,
      bizNo: billData.value.bizNo,
      segId: formData.value.segId,
      deptId: flowBaseData.value.deptId,
      projId: formData.value.projId,
      bizId: formData.value.id,
      wfTitle: billData.value.bizTitle,
    }
    const res = await contractLedgerApi.oaWorkflowCallBackTest(params);
    if (res.code === 200) {
      ElMessage.success("归档成功！");
    }
  } catch (error) {
    console.error("归档失败:", error);
  }
}

// ============================================================
// 16. 附件上传回调
// ============================================================
const declaraFileSuccess = (file: any) => {
  declaraFileList.value.push(file);
};
const handleFileSuccess = (file: any) => {
  annexFileList.value.push(file);
};

// ============================================================
// 17. 甲供材两张表：本次应付 = 本次产值 × 应付比例（可手改）
// ============================================================
const recomputeMaterialPayAmt = (row: any, column: string) => {
  if (column === "prodVal" || column === "payRate") {
    const v = toBig(row.prodVal || 0);
    const r = toBig(row.payRate || 0);
    row.payAmt = v.times(r).dividedBy(100)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
  }
};
const updateMaterialRow = (rowIndex: number, data: any) => {
  const newData = [...materialTable.value];
  newData[rowIndex] = { ...materialTable.value[rowIndex], ...data };
  materialTable.value = newData;
};
const handleMaterialSave = async (data: any) => {
  const { row, column, newValue, oldValue, rowIndex } = data;
  if (column === "prodVal") {
    // 使用 BigNumber 处理所有数值比较
    const safeNewValue = toBig(newValue ?? 0);
    // 本次申报产值不允许填负数
    if (safeNewValue.isLessThan(0)) {
      ElMessage.warning("本次申报产值不能为负数！");
      updateMaterialRow(rowIndex, { prodVal: oldValue || 0 });
      recalcMaterialPayAmt(); // 重新计算应付
      return;
    }
  }
  // 按材料到货确认：应付由卡片应付/产值比例分摊，这里只落库用户编辑的字段
  updateMaterialRow(rowIndex, { [column]: newValue });
  recalcMaterialPayAmt(); // 重新计算应付
};
// 导入
const importMaterial = (file) => {
  const reader = new FileReader();
  reader.onload = (e: any) => {
    try {
      const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
      const importData = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
      console.log("导入数据：", importData);
      const newDataList = compareAndFill(materialTable.value, importData);
      materialTable.value = newDataList;
      recalcMaterialPayAmt();
    } catch {
      ElMessage.error('文件解析失败');
    }
  };
  reader.readAsArrayBuffer(file);
  // 防止文件上传
  return false;
};

// 数据对比回填
const compareAndFill = (tableList, importList) => {
  // 1. 空文件校验
  if (!importList || !importList.length) {
    ElMessage.warning('导入文件为空');
    return tableList;
  }

  // 2. 是否包含 id 列
  const hasId = importList.some(row => row.id !== undefined && row.id !== null && row.id !== '');
  if (!hasId) {
    ElMessage.error('导入文件缺少 "id" 列，请使用系统导出的模板');
    return tableList;
  }

  const FIELD_MAP = {
    '本次申报产值': 'prodVal',
    // '本次申报应付': 'payAmt',
    '施工期间': 'buildPeriod',
    '计划付款期间': 'payDate',
    '成本复核产值': 'costProdVal',
    '成本复核应付': 'costPayAmt'
  };

  // 使用 id 构建映射
  const map = new Map(importList.map(r => [String(r.id)?.trim(), r]));
  const matchedIds = new Set();
  let count = 0;

  const newData = tableList.map((item) => {
    const id = String(item.id)?.trim();
    const src = map.get(id);
    if (!src) return item;

    matchedIds.add(id);
    const updated = { ...item };
    let changed = false;

    Object.entries(FIELD_MAP).forEach(([col, field]) => {
      const raw = src[col];
      if (raw === undefined || raw === null || raw === '') return;

      let val;
      // 施工期间、计划付款期间是日期处理
      if (field === 'payDate' || field === 'buildPeriod') {
        // 先判断是否为空值
        // if (raw === undefined || raw === null || raw === '') return;
        // const d = dateUtil(raw);
        // if (!d.isValid()) return;
        // val = d.format("YYYY-MM-DD");
        const parsed = parseDateInput(raw);
        if (parsed === null) return; // 解析失败则跳过该字段
        val = parsed;
      } else {
        const num = Number(raw);
        if (isNaN(num)) return;
        val = num;
      }

      if (val !== undefined && String(val) !== String(item[field])) {
        updated[field] = val;
        changed = true;
      }
    });

    // 本次申报应付不能大于本次申报产值
    if (updated.prodVal !== undefined && updated.payAmt !== undefined) {
      if (updated.payAmt > updated.prodVal) {
        updated.payAmt = updated.prodVal;
        changed = true;
      }
    }

    if (changed) count++;
    return changed ? updated : item;
  });

  // 提示未匹配的行
  const unmatched = importList.filter(r => !matchedIds.has(String(r.id)?.trim()));
  if (unmatched.length) {
    ElMessage.warning(`有 ${unmatched.length} 行数据未匹配到表格中的 id，已忽略`);
  }

  if (count === 0 && unmatched.length === 0) {
    ElMessage.info('导入数据与当前数据无差异，无需更新');
  } else if (count > 0) {
    ElMessage.success(`成功更新 ${count} 条数据`);
  }

  return newData;
};

const exportMaterial = async () => {
  console.log("导出", materialTable.value);
  if (!materialTable.value || materialTable.value.length === 0) {
    ElMessage.warning("没有数据可以导出");
    return;
  }
  const exportData = materialTable.value.map(item => ({
    'id': item.id,          // 导出唯一标识,导入时需要通过这个唯一值ID进行数据回填
    '接收单号': item.recvBillNo,
    '材料名称': item.mtName,
    '材料规格': item.mtModel,
    '品牌': item.mtBrand,
    '材质': item.mtCz,
    '接收数量': item.recvNum,
    '单位': item.mtUnit,
    '单价': item.recvPrice,
    '接收产值': item.recvProdAmt,
    '罚款': item.fineAmt,
    '本次申报产值': item.prodVal,
    '本次申报应付': item.payAmt,
    '施工期间': item.buildPeriod,
    '产值期间': item.prodValPeriod,
    '计划付款期间': item.payDate,
    '成本复核产值': item.costProdVal,
    '成本复核应付': item.costPayAmt,
  }));
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(exportData);
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  XLSX.writeFile(wb, `产值明细(甲供材-主材).xlsx`);
}
const updateMaterialMinorRow = (rowIndex: number, data: any) => {
  const newData = [...materialMinorTable.value];
  newData[rowIndex] = { ...materialMinorTable.value[rowIndex], ...data };
  materialMinorTable.value = newData;
};
const handleMaterialMinorSave = async (data: any) => {
  const { row, column, newValue, oldValue, rowIndex } = data;
  if (column === "prodVal") {
    // 使用 BigNumber 处理所有数值比较
    const safeNewValue = toBig(newValue ?? 0);
    if (safeNewValue.isLessThan(0)) {
      ElMessage.warning("本次申报产值不能为负数！");
      updateMaterialMinorRow(rowIndex, { prodVal: oldValue || 0 });
      recalcMaterialPayAmt(); // 重新计算应付
      return;
    }
  }
  // 按材料到货确认：应付由卡片应付/产值比例分摊，这里只落库用户编辑的字段
  updateMaterialMinorRow(rowIndex, { [column]: newValue });
  recalcMaterialPayAmt(); // 重新计算应付
};

const exportMaterialMinor = async () => {
  console.log("导出", materialMinorTable.value);
  if (!materialMinorTable.value || materialMinorTable.value.length === 0) {
    ElMessage.warning("没有数据可以导出");
    return;
  }
  const exportData = materialMinorTable.value.map(item => ({
    'id': item.id,          // 导出唯一标识,导入时需要通过这个唯一值ID进行数据回填
    '接收单号': item.recvBillNo,
    '材料类别': item.mtName,
    '接收产值': item.recvProdAmt,
    '本次申报产值': item.prodVal,
    '本次申报应付': item.payAmt,
    '施工期间': item.buildPeriod,
    '产值期间': item.prodValPeriod,
    '计划付款期间': item.payDate,
    '成本复核产值': item.costProdVal,
    '成本复核应付': item.costPayAmt,
  }));
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(exportData);
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  XLSX.writeFile(wb, `产值明细(甲供材-零星).xlsx`);
}
const importMaterialMinor = (file) => {
  const reader = new FileReader();
  reader.onload = (e: any) => {
    try {
      const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
      const importData = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
      console.log("导入数据：", importData);
      const newDataList = compareAndFill(materialMinorTable.value, importData);
      materialMinorTable.value = newDataList;
      recalcMaterialPayAmt();
    } catch {
      ElMessage.error('文件解析失败');
    }
  };
  reader.readAsArrayBuffer(file);
  // 防止文件上传
  return false;
}

const getSelectCostAlloc = (data: any) => {
  console.log("选中的成本分摊数据:", data);
  cstMData.value.allocAmt = data.allocAmt;
  cstMData.value.allocExclAmt = data.allocExclAmt;
  cstMData.value.allocStatus = data.allocStatus;
  cstMData.value.allocWarn = data.allocWarn;
  cstMData.value.allocDs = data?.allocDs || [];
};

// ============================================================
// 18. 挂载
// ============================================================
onMounted(() => {
  initData();
});
</script>

<style scoped lang="scss">
@use "mixins" as *;

.basic-form-content {
  height: 100%;
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
  border-radius: 8px;
  overflow: hidden;
  padding: 0;
}

.form-scroll-area {
  @include form-scroll-area;
  padding: 15px 15px;
}

.adapt-form {
  width: 100%;
  margin: 0 auto;

  .item-card {
    background: #ffffff;
    border-radius: 8px;
    padding: 15px 15px;
    margin-bottom: 10px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
    transition:
      box-shadow 0.3s ease,
      transform 0.2s ease;

    &:hover {
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    }

    &:last-child {
      margin-bottom: 0;
    }
  }
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #1d2129;
  padding: 0 0 12px 14px;
  position: relative;

  &::before {
    content: "";
    width: 4px;
    height: 18px;
    background: linear-gradient(180deg, #409eff, #66b1ff);
    border-radius: 2px;
    position: absolute;
    left: 0;
    top: 4px;
  }
}

.detail-table {
  .header-content {
    margin-bottom: 12px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 4px;

    .header-title {
      font-size: 14px;
      color: #4e5969;
      font-weight: 500;
    }

    .header-btns {
      display: flex;
      align-items: center;
      gap: 15px;
    }
  }
}

.annex-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  flex-wrap: wrap;

  .el-link {
    font-size: 12px;
  }

  .el-button {
    font-size: 12px;
    padding: 0 4px;
  }
}

.pct-edit {
  display: flex;
  align-items: center;
  gap: 2px;
  width: 100%;

  .el-input-number {
    flex: 1;
  }

  .pct-suffix {
    color: var(--el-text-color-regular);
    font-size: 12px;
    white-space: nowrap;
  }
}

.pct-text {
  font-size: 12px;
}
</style>
