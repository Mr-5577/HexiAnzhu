<!-- 付款申请 表单（界面风格对齐变更申请/补充合同审批：BillHeader + FormCard + FloatNav，逻辑不变） -->
<template>
  <div class="payment-application-form">
    <!-- ============ 顶部操作栏 ============ -->
    <BillHeader :title="'付款申请'" :contract-no="formData.bizNo" :submitter="formData.userName"
      :submit-time="formData.createDate" :status="billData.status" :button-loading="submitLoading"
      :save-disabled="isReadonly" :submit-disabled="isReadonly" :delete-disabled="isReadonly || isAdd"
      :void-disabled="isReadonly || isAdd" :view-disabled="isAdd" @save="handleSave" @submit="handleSubmit"
      @delete="handleDelete" @void="handleCancel" @viewFlow="handleViewProcess" @archiving="handleArchiving" />

    <div class="form-scroll-area">
      <el-form ref="formRef" :model="formData" :rules="formRules" :disabled="isReadonly || loadingForm"
        :validate-on-rule-change="false" label-width="134px" class="adapt-form">
        <!-- ====== 卡片1：单据信息 ====== -->
        <BillInfo v-model="formData" :status="billData?.status || 0" :disabled="isReadonly"
          @project-change="changeProject" @compChange="handleCompChange" />

        <!-- ====== 卡片：基本信息 ====== -->
        <FormCard id="card-base" icon="📋" title="合同信息" v-model:collapsed="collapsedCards.base">
          <template #header-action>
            <el-button type="primary" plain size="small" :disabled="isReadonly" @click.stop="refreshConSumData">
              刷新合同信息
            </el-button>
          </template>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12">
              <el-form-item label="合同名称" prop="conId" required>
                <PickInput v-model="formData.conName" placeholder="请选择付款合同" :readonly="isReadonly || !formData.projId"
                  v-model:model-value-id="formData.conId" @pick="openMainConDialog" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="合同编号" prop="conSysNo">
                <el-input v-model="formData.conSysNo" placeholder="合同编号" style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="单位名称" prop="supName">
                <el-input v-model="formData.supName" placeholder="单位名称" style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="合同分类" prop="conTypeName" required>
                <el-input v-model="formData.conTypeName" placeholder="合同分类" style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="预付款是否占产值" prop="">
                <el-input :model-value="isYfkCostProdVal ? '是' : '否'" style="width: 100%" disabled>
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="是：进度请款要扣除预付款；否：进度请款不扣除预付款" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="合同签约金额" prop="signAmt">
                <el-input-number v-model="formData.signAmt" :precision="2" :controls="false" style="width: 100%"
                  disabled>
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="合同首次签约时的合同金额" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="补充合同金额" prop="addAmt">
                <el-input-number v-model="formData.addAmt" :precision="2" :controls="false" style="width: 100%"
                  disabled>
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="所有生效和在途的补充合同金额之和" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6" v-if="conTypeIsJianAn">
              <el-form-item label="累计变更签证" prop="sumChangeAmt">
                <el-input-number v-model="formData.sumChangeAmt" :precision="2" :controls="false" style="width: 100%"
                  disabled>
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="所有生效和在途的变更（不含已转签证或补充合同）、签证（不含已转补充合同）金额之和" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="预结算金额" prop="preSettleAmt">
                <el-input-number v-model="formData.preSettleAmt" :precision="2" :controls="false" style="width: 100%"
                  disabled>
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="最近一次生效的预结算金额" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="结算金额" prop="settledAmt">
                <el-input-number v-model="formData.settledAmt" :precision="2" :controls="false" style="width: 100%"
                  disabled>
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="合同结算金额" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6" v-if="conTypeIsJianAn">
              <el-form-item label="累计产值" prop="sumProdVal">
                <el-input-number v-model="formData.sumProdVal" :precision="2" :controls="false" style="width: 100%"
                  disabled>
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="所有生效和在途的产值确认金额（成本复核金额或产值申报金额）" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6" v-if="conTypeIsJianAn">
              <el-form-item label="累计应付" prop="sumPayAmt">
                <el-input-number v-model="formData.sumPayAmt" :precision="2" :controls="false" style="width: 100%"
                  disabled>
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="所有生效和在途的应付确认金额（成本复核金额或产值申报金额）" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="累计请款" prop="sumAppyAmt">
                <el-input-number v-model="formData.sumAppyAmt" :precision="2" :controls="false" style="width: 100%"
                  disabled>
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="所有生效和在途的请款流程中的计划请款金额之和" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="累计奖罚" prop="sumDedAmt">
                <el-input-number v-model="formData.sumDedAmt" :precision="2" :controls="false" style="width: 100%"
                  disabled>
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="所有生效和在途的请款流程中的奖罚金额之和" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="累计实付" prop="sumPaidAmt">
                <el-input-number v-model="formData.sumPaidAmt" :precision="2" :controls="false" style="width: 100%"
                  disabled>
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="所有付款登记金额之和" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="已请预付款" prop="prepayReqAmt">
                <el-input-number v-model="formData.prepayReqAmt" :precision="2" :controls="false" style="width: 100%"
                  disabled>
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="已请预付款金额（归档 + 在途）" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="累计欠款" prop="sumOwedAmt">
                <el-input-number v-model="formData.sumOwedAmt" disabled :precision="2" :controls="false"
                  style="width: 100%">
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="请款 + 奖罚 - 实付" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6" v-if="conTypeIsJianAn">
              <el-form-item label="应付占产值比" prop="payOutRate">
                <el-input-number v-model="formData.payOutRate" disabled :precision="2" :controls="false"
                  style="width: 100%" :formatter="value => `${value}%`" :parser="value => value.replace('%', '')">
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="累计应付 / 累计产值" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6" v-if="conTypeIsJianAn">
              <el-form-item label="实付占应付比" prop="paidPayRate">
                <el-input-number v-model="formData.paidPayRate" disabled :precision="2" :controls="false"
                  style="width: 100%" :formatter="value => `${value}%`" :parser="value => value.replace('%', '')">
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="累计实付 / 累计应付" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6" v-if="conTypeIsJianAn">
              <el-form-item label="实付占产值比" prop="paidOutRate">
                <el-input-number v-model="formData.paidOutRate" disabled :precision="2" :controls="false"
                  style="width: 100%" :formatter="value => `${value}%`" :parser="value => value.replace('%', '')">
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="累计实付 / 累计产值" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
          </el-row>
        </FormCard>

        <!-- ====== 卡片：付款申请信息 ====== -->
        <FormCard id="card-pay" icon="💰" title="付款申请" v-model:collapsed="collapsedCards.pay">
          <template #header-action>
            <el-button type="primary" plain size="small" :disabled="!formData.conId" v-show="conTypeIsJianAn"
              @click.stop="unlockPayableVisible = true">
              已解锁应付明细
            </el-button>
          </template>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="归属月份" prop="belongMonth" required>
                <el-date-picker v-model="formData.belongMonth" type="month" value-format="YYYY-MM-DD"
                  placeholder="请选择归属月份" :disabled="isReadonly" :disabled-date="disabledBelongMonth" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="费用类型" prop="finaTypeId" required>
                <BaseEnumCascader v-model="formData.finaTypeId" :options="filteredFeeTypeOptions" :valueKey="'id'"
                  :labelKey="'finaTypeName'" placeholder="请选择费用类型" :width="'100%'" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="款项类型" prop="payTypeId" required>
                <BaseEnumSelect v-model="formData.payTypeId" :options="paymentTypeOptions" :labelKey="'dicLabel'"
                  :valueKey="'id'" :filterable="false" placeholder="请选择款项类型" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="请款类型" prop="reqType" required>
                <BaseEnumSelect v-model="formData.reqType" :options="ReqTypeEnum" placeholder="请选择请款类型"
                  :filterable="false" :disabled="isReadonly" @change="changeReqType" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="计划请款金额" prop="reqAmt">
                <el-input-number v-model="formData.reqAmt" :min="0" :precision="2" :controls="false" style="width: 100%"
                  :disabled="isReadonly || isOffsetByInvoice" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="是否提高支付比例" prop="isRise" required>
                <div style="width: 100%;display: flex;align-items: center;">
                  <BaseEnumSelect v-model="formData.isRise" :options="YesOrNoStatusEnum" placeholder="请选择"
                    :filterable="false" :clearable="false" :disabled="isReadonly" />
                  <span style="pointer-events: auto; cursor: help;">
                    <el-tooltip effect="dark" :content="needForceRiseTip" placement="top" :append-to-body="true">
                      <el-icon style="color: #909399;">
                        <QuestionFilled />
                      </el-icon>
                    </el-tooltip>
                  </span>
                </div>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6" v-if="showLastPay">
              <el-form-item label="是否最后一笔支付" prop="isLastPay" required>
                <BaseEnumSelect v-model="formData.isLastPay" :options="YesOrNoStatusEnum" placeholder="请选择"
                  :filterable="false" :clearable="false" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6" v-if="conTypeIsJianAn">
              <el-form-item label="已解锁应付总额" prop="unlockAmt">
                <el-input-number v-model="formData.unlockAmt" disabled :precision="2" :controls="false"
                  style="width: 100%">
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="已到达设定支付周期的应付金额之和" placement="top">
                        <el-icon :color="'#909399'">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6" v-if="conTypeIsJianAn">
              <el-form-item label="已解锁应付余额" prop="">
                <el-input-number :model-value="unlockLastAmt" disabled :precision="2" :controls="false"
                  style="width: 100%">
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" :content="unlockLastAmtTip" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <!-- <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="剩余应付金额" prop="leavePayAmt">
                <el-input-number
                  v-model="formData.leavePayAmt"
                  disabled
                  :precision="2"
                  :controls="false"
                  style="width: 100%"
                />
              </el-form-item>
            </el-col> -->
          </el-row>

          <!-- <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="转履约保证金" prop="perfBondAmt">
                <el-input-number
                  v-model="formData.perfBondAmt"
                  :min="0"
                  :precision="2"
                  :controls="false"
                  style="width: 100%"
                />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="奖罚总金额(扣款)" prop="changeAmt">
                <el-input-number
                  v-model="formData.changeAmt"
                  :precision="2"
                  :controls="false"
                  style="width: 100%"
                />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="实际请款金额" prop="factReqAmt">
                <el-input-number
                  :model-value="actualReqAmt"
                  disabled
                  :precision="2"
                  :controls="false"
                  style="width: 100%"
                />
              </el-form-item>
            </el-col>
          </el-row> -->
          <el-row :gutter="24">
            <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24">
              <el-form-item label="请款说明" prop="reqDesc">
                <el-input v-model="formData.reqDesc" type="textarea" :rows="3" maxlength="500" show-word-limit
                  placeholder="请输入" />
              </el-form-item>
            </el-col>
          </el-row>
        </FormCard>

        <!-- ====== 卡片：收款账号信息 ====== -->
        <FormCard id="card-account" v-show="!isOffsetByInvoice" icon="💳" title="收款账号"
          v-model:collapsed="collapsedCards.account">
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="修改收款账号" prop="isModifyAcc" required>
                <BaseEnumSelect v-model="formData.isModifyAcc" :options="YesOrNoStatusEnum" placeholder="请选择"
                  :filterable="false" :clearable="false" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="收款开户行" prop="bankName">
                <el-input v-model="formData.bankName" placeholder=""
                  :disabled="isReadonly || formData.isModifyAcc !== true" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="收款账户名" prop="accountName">
                <el-input v-model="formData.accountName" placeholder=""
                  :disabled="isReadonly || formData.isModifyAcc !== true" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="收款账号" prop="bankAccount" :required="!isOffsetByInvoice">
                <el-input v-model="formData.bankAccount" placeholder=""
                  :disabled="isReadonly || formData.isModifyAcc !== true" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="24" v-show="showBankAnnex">
            <el-form-item label="修改凭证附件">
              <base-upload v-model:file-list="bankFileList" :limit="1" :multiple="false" :showIcon="true"
                :showTip="true" :maxSize="300" :unrestricted="true" :accept="''" button-text="选择文件"
                :disabled="isReadonly" @success="handleBankUploadSuccess" />
            </el-form-item>
            <!-- <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="修改凭证附件" prop="modifyAccAnnex">
                <el-input v-model="formData.modifyAccAnnex" placeholder="" :disabled="isReadonly || formData.isModifyAcc !== true" />
              </el-form-item>
            </el-col> -->
          </el-row>
        </FormCard>

        <!-- ====== 卡片：扣款事项 ====== -->
        <FormCard id="card-ded" v-if="!isOffsetByInvoice" icon="⚖️" title="奖罚调整" v-model:collapsed="collapsedCards.ded">
          <SummaryBar :items="summaryDedItems" />
          <vxe-editable-table ref="dedTableRef" v-model="dedTable" :columns="dedColumns" :rowKey="'uuid'"
            :readonly="isReadonly" :show-footer="true" :pagination="false" :minHeight="'160px'" :maxHeight="'220px'"
            @data-change="handleDedChange">
            <template #actionBar>
              <div class="actionBar-buttons">
                <el-button type="primary" size="small" v-if="!isReadonly" @click="handleAddDed">
                  新增事项
                </el-button>
              </div>
            </template>
            <template #actions="{ row }">
              <el-button link type="danger" @click="handleDeleteDed(row)">
                删除
              </el-button>
            </template>
          </vxe-editable-table>
          <div class="deduction-summary">
            实际请款：<span>{{ formatDecimal(actualReqAmt) }}</span>
          </div>
        </FormCard>

        <!-- ====== 卡片：产值核销明细（仅报产值类合同、非来票冲账时显示） ====== -->
        <FormCard id="card-wrOff" v-show="isNeedProdValUse" icon="📊" title="产值核销明细"
          v-model:collapsed="collapsedCards.wrOff">
          <div class="wr-off-toolbar">
            <el-button type="primary" size="small" v-if="!isReadonly" :loading="generateWroffLoading"
              @click="generateWroffDetail">
              生成核销明细
            </el-button>
            <el-button type="primary" size="small" v-if="!isReadonly" @click="handleRelateProdVal">
              关联产值申报单
            </el-button>
          </div>
          <vxe-editable-table ref="wrOffTableRef" v-model="wrOffTable" :columns="wrOffColumns" :rowKey="'uuid'"
            :readonly="isReadonly" :pagination="false" :show-footer="true" :minHeight="'150px'" :maxHeight="'220px'"
            @data-change="handleWrOffChange">
            <template #actions="{ row }">
              <el-button link type="danger" @click="removeWroff(row)" v-if="!isReadonly">
                移除
              </el-button>
            </template>
          </vxe-editable-table>
        </FormCard>

        <!-- ====== 卡片：请款明细 ====== -->
        <FormCard id="card-payway" icon="📜" title="请款明细" v-model:collapsed="collapsedCards.payway">
          <div style="display: flex; justify-content: flex-end; margin-bottom: 8px">
            <el-button type="primary" size="small" :disabled="payWayTable.length == 0" @click="handleFinanceAlloc"
              v-if="menuStore.hasExactPermission(PERMISSIONS.FINA_ALLOC_CON_PAY) && isShowFinaAlloc">
              财务分摊
            </el-button>
            <el-button type="primary" size="small" @click="addPayWay" v-if="!isReadonly && !isOffsetByInvoice">
              新增请款明细
            </el-button>
          </div>
          <vxe-editable-table ref="payWayTableRef" v-model="payWayTable" :columns="payWayColumns" :rowKey="'uuid'"
            :readonly="isReadonly" :pagination="false" :minHeight="'150px'" :maxHeight="'220px'"
            @data-change="handlePayWayChange">
            <template #actions="{ row }">
              <el-button link type="danger" @click="deletePayWay(row)" v-if="!isOffsetByInvoice">
                删除
              </el-button>
            </template>
          </vxe-editable-table>
          <div class="pay-summary">
            付款合计：<span>{{ formatDecimal(totalPayAmt) }}</span>
            <span v-if="!toBig(totalPayAmt).isEqualTo(toBig(actualReqAmt))" class="pay-error">
              （必须等于实际请款金额 {{ formatDecimal(actualReqAmt) }}）
            </span>
            <span v-else class="pay-success">（等于实际请款金额）</span>
          </div>
        </FormCard>

        <!-- ====== 卡片：发票信息 ====== -->
        <FormCard id="card-invoice" icon="🧾" title="发票信息" v-model:collapsed="collapsedCards.invoice">
          <SummaryBar :items="summaryItems" />
          <vxe-editable-table ref="vxeTableRef" v-model="invoiceMTable" :columns="invcColumns" :rowKey="'uuid'"
            :readonly="true" :pagination="false" :maxHeight="'200px'">
            <template #actionBar>
              <div class="actionBar-buttons">
                <el-button type="primary" size="small" @click="handleUploadInvoice">
                  上传发票
                </el-button>
              </div>
            </template>

            <template #annexName="{ row }">
              <div class="annex-cell">
                <el-link v-if="row.annexId" type="primary" :underline="'hover'" @click="handleViewAnnex(row)">
                  {{ row.annexName || "查看附件" }}
                </el-link>
              </div>
            </template>

            <template #actions="{ row }">
              <div class="actions-btn">
                <el-button link type="primary" v-if="!isReadonly" :disabled="!row.annexId" @click="handleInspect(row)">
                  查验
                </el-button>
                <el-button link type="primary" :disabled="!(row.annexId && row.invoiceDs?.length)"
                  @click="detailInvoiceM(row)">
                  发票明细
                </el-button>
                <el-button link type="danger" v-if="!isReadonly" @click="deleteInvoiceM(row)">
                  删除
                </el-button>
              </div>
            </template>
          </vxe-editable-table>
        </FormCard>

        <!-- ====== 卡片：发票冲账明细（仅来票冲账） ====== -->
        <invoice-split-card ref="invcSplitRef" v-model="invcSplitTable" v-if="isOffsetByInvoice"
          :invoice-amt="receivedInvoiceAmt" :readonly="isReadonly" :src-type="'CON_PAY'" card-id="card-invcSplit" />

        <!-- ====== 卡片：佣金明细表 ====== -->
        <FormCard id="card-brokAnnex" icon="📊" title="佣金明细表" v-model:collapsed="collapsedCards.brokAnnex"
          v-if="conTypeIsChannel">
          <el-form-item label="上传明细附件" required>
            <base-upload v-model:file-list="annexBrokFileList" :limit="1" :multiple="false" :showIcon="true"
              :showTip="true" :maxSize="100" :accept="'.xlsx'" :unrestricted="false" button-text="选择文件" size="default"
              :disabled="isReadonly" @success="handleBrokUploadSuccess" />
          </el-form-item>
        </FormCard>

        <!-- ====== 卡片：相关附件 ====== -->
        <FormCard id="card-annex" icon="📎" title="相关附件" v-model:collapsed="collapsedCards.annex">
          <!-- 主合同签署文件 -->
          <MainConFiles :con-id="formData.conId" />

          <el-form-item label="相关附件">
            <base-upload v-model:file-list="baseFileList" :limit="9" :multiple="false" :showIcon="true" :showTip="true"
              :accept="'.pdf,.ofd,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.gif,.bmp,.mp3,.mp4,.zip,.rar'"
              :tipText="'请上传pdf,ofd,doc,docx,xls,xlsx,ppt,pptx,jpg,jpeg,png,gif,bmp,mp3,mp4,zip,rar格式附件，最多9个文件，单个文件不超过300MB'"
              button-text="选择文件" size="default" :disabled="isReadonly" @success="handleUploadSuccess" />
          </el-form-item>
        </FormCard>

      </el-form>
    </div>

    <!-- ============ 悬浮定位栏 ============ -->
    <FloatNav :items="visibleNavCards" />
    <!-- ============ 选择主合同弹窗 ============ -->
    <choose-contract-dialog ref="contractDialogRef" v-model="mainConDialogVisible" :selectionMode="'single'"
      :projId="formData.projId" :compId="formData.compId" @select="handleMainConSelect" />
    <!-- 上传发票弹窗 -->
    <UploadInvoiceDialog v-model="uploadVisibleDialog" @success="getInvcData" />
    <!-- 发票明细 弹窗 -->
    <invoice-detail-dialog ref="invoiceDetailDialogRef" v-model="dialogVisible" :detailList="detailList"
      :disabled="isReadonly" />

    <!-- 财务分摊  -->
    <FinanceAllocationDialog ref="financeAllocationDialogRef" v-model="financeAllocVisible" :bizType="'CON_PAY'"
      :bizBillId="billData?.id" :bizId="paymentData?.id" @updateData="updateData">
    </FinanceAllocationDialog>

    <!-- 应付明细弹窗 -->
    <UnlockPayableDialog v-model="unlockPayableVisible" :conId="formData.conId" />
    <!-- 选择产值申报单 弹窗 -->
    <ChooseOutputValDialog v-model="outputValVisible" :conId="formData.conId" :segId="formData.segId"
      :projId="formData.projId" :selectionMode="'multiple'" :billId="billData.id" @select="handleOutputValSelect" />
  </div>
</template>

<script setup lang="ts">
// ============================================================
// 编译器宏
// ============================================================
defineOptions({ name: "payment-application-form" });

interface Props {
  mode: "add" | "edit" | "detail";
  projId?: number;
  conId?: number;
  paymentId?: number;
}

const props = withDefaults(defineProps<Props>(), {
  mode: "add",
  projId: undefined,
  conId: undefined,
  paymentId: undefined,
});

const emit = defineEmits<{
  (e: "success", data: any): void;
}>();

// ============================================================
// 第三方 / UI 框架
// ============================================================
import { ElMessage, ElNotification } from "element-plus";
import { confirmAction } from "@/utils/confirm-action";
import { ref, watch, onMounted, computed, nextTick } from "vue";
import { v4 as uuidv4 } from "uuid";

// ============================================================
// 业务组件
// ============================================================
import FormCard from "@/components/base/base-form-card.vue";
import FloatNav from "@/components/base/base-float-nav.vue";
import PickInput from "@/components/base/base-pick-input.vue";
import BaseUpload from "@/components/base/base-upload.vue";
import ChooseContractDialog from "@/components/business/choose-contract-dialog.vue";
import InvoiceDetailDialog from "@/components/business/invoice-detail-dialog.vue";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";
import UnlockPayableDialog from "@/components/business/unlock-payable-dialog.vue";
import ChooseOutputValDialog from "@/components/business/choose-outputVal-dialog.vue";
import BaseEnumCascader from "@/components/base/base-enum-cascader.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
// ============================================================
// API
// ============================================================
import { costCategoryApi } from "@/api/cost/master-data/cost-category-api";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import { conTypeApi } from "@/api/cost/master-data/contract-category-api";
import { commonApi } from "@/api/cost/common-api";
import { paymentRequestApi } from "@/api/cost/contract-manage/payment-application-api.ts";
import { contractLedgerApi } from "@/api/cost/contract-manage/contract-ledger-api";
import { paymentAccountApi } from "@/api/cost/contract-manage/payment-account-api";
import { cumulativeDataApi } from "@/api/cost/contract-manage/cumulative-data-api";
import { outputDeclarationApi } from "@/api/cost/contract-manage/output-declaration-api";
import MainConFiles from "@/components/business/main-con-files.vue";
import InvoiceSplitCard from "@/components/business/invoice-split-card.vue";

// ============================================================
// 常量 / 枚举 / 类型
// ============================================================
import { ADVANCE_PAY_TYPE, ACCEPT_PAY_TYPE, PROGRESS_PAY_TYPE, ReqTypeEnum, SETTLE_PAY_TYPE, WARRANTY_PAY_TYPE } from "@/constants/contract-manage/enums";
import { YesOrNoStatusEnum } from "@/constants/master-data/enums";
import { formType } from "@/types/form/form-types";
import {
  NAV_CARDS,
  createInvcColumns,
  createPayWayColumns,
  createDedColumns,
  createWrOffColumns,
} from "./payment-application-config";

// ============================================================
// 工具函数 / 组合式
// ============================================================
import { useUserStore } from "@/stores/user-store";
import { useOaSubmit } from "@/composables/use-oa-submit";
import { useMDStore } from "@/stores/md-store.ts";
import { dateUtil } from "@/utils/date-util";
import { useFormLayout } from "@/composables/use-form-layout.ts";
import { buildFileUrl } from "@/utils/file-path-util";
import { useDict } from "@/composables/use-dict";
import { dictMapping } from "@/utils/dict-mapping";
import { isJianAnByConType, isNeedAllocByFinaType } from "@/composables/use-contract";
import { isJianAnByFeeType } from "@/composables/use-fee";
import { getOptionsLabelById } from "@/utils/enum";
import { moneyRule, requiredInputRule, requiredRule } from "@/utils/form-rule-validate";
import { buildTree } from "@/utils/tree";
import FinanceAllocationDialog from "@/views/cost/finance-allocation/finance-allocation-dialog.vue";
import { invcRecognitionRefresh, useInvoiceRecognition } from "@/composables/use-Invc-verif";
import { useMenuStore } from "@/stores/menu-store";
import { toBig, formatDecimal, BigNumber } from "@/utils/big-number.ts";
import { PERMISSIONS } from "@/constants/permission";
import { useGoBack } from "@/composables/use-go-back";
import { useOaApproval } from "@/composables/use-oa-approval";
import { useBillArchive } from "@/composables/use-bill-archive";
const { openApproval } = useOaApproval();

// ============================================================
// 路由 / 状态仓库 实例化
// ============================================================
const { goBack } = useGoBack();
const userStore = useUserStore();
const { skipOaSubmit } = useOaSubmit();
const mdStore = useMDStore();
const menuStore = useMenuStore();
// ============================================================
// 组合式实例化
// ============================================================
const { collapsedCards, toggleCard, formatMoney } = useFormLayout(NAV_CARDS);

// ============================================================
// 页面状态：加载 / 模式
// ============================================================
const formRef = ref();
const submitLoading = ref(false);
const loadingForm = ref(false); // 表单加载态
const isDetail = computed(() => props.mode === "detail");
const isEdit = computed(() => props.mode === "edit");
const isAdd = computed(() => props.mode === "add");
const isReadonly = computed(() => {
  // 超管保留编辑权限
  if (userStore.isSuperAdmin) return false;
  return isDetail.value || !!billData.value.status
});

const conId = ref<number | undefined>(props.conId);
const paymentId = ref<number | undefined>(props.paymentId);
const uploadVisibleDialog = ref(false);
const financeAllocVisible = ref(false);
const unlockPayableVisible = ref(false);
const outputValVisible = ref(false);

// ============================================================
// 单据 / 流程状态
// ============================================================
const billData = ref({
  id: undefined,
  bizTitle: "",
  bizNo: "",
  status: 0,
  bizItemCode: formType.CON_PAY,
  flowId: null,
  createDate: null,
});
const paymentData = ref(null)
const flowListData = ref<any>(null);
const flowBaseData = ref<any>(null);

// ============================================================
// 下拉选项
// ============================================================
const projectOptions = ref([]);
const conTypeOptions = ref([]);
const paymentTypeOptions = ref([]);
const dedTypeOptions = ref([]);
const feeTypeOptions = ref([]);
// 支付方式
const payWayOptions = computed(() => {
  const list = getDictList(dictMapping.payType);
  if (isOffsetByInvoice.value) {
    return list
  } else {
    // 过滤掉冲账选项
    return list.filter((item) => item.id != 2112);
  }
});

// 费用组织 / 费用科目（随项目变化刷新）
const finaOrgOptions = ref([]);

// 合同分类是否属于建安
const conTypeIsJianAn = ref(false);
// 建安类：需报产值合同；非建安类：直接请款，不可超款项比例/合同金额
// 合同分类是否是“渠道类”，渠道类时才显示 佣金明细表
const conTypeIsChannel = ref(false);

// ============================================================
// 子表数据
// ============================================================
const dedTable = ref([]);
const invoiceMTable = ref([]);
const payWayTable = ref([]);
// 产值核销明细
const wrOffTableRef = ref();
const wrOffTable = ref([]);
const generateWroffLoading = ref(false);

// ==================== 发票冲账明细（仅来票冲账） ====================
// 明细数据、合计、校验、保存参数组装均在 invoice-split-card 组件内部
const invcSplitTable = ref([]);
const invcSplitRef = ref();

// 附件列表
const baseFileList = ref([]);
const annexBrokFileList = ref([]); // 佣金明细表附件（数组，最多一个）
const bankFileList = ref([]);
const dialogVisible = ref(false);
const detailList = ref([]);

// ============================================================
// 主表单数据
// ============================================================
const formData = ref({
  id: undefined as number | undefined,
  conBillId: undefined as number | undefined,
  flowId: null,
  bizTitle: "",
  bizNo: "",
  segId: undefined,
  segCode: "",
  segNo: "",
  segName: "",
  projId: undefined,
  userName: userStore.userInfo?.empName,
  createDate: dateUtil().format("YYYY-MM-DD"),
  deptName: userStore.userInfo?.deptName,
  mguName: userStore.userInfo?.mguName,
  compId: null,
  compName: "",
  status: 0, // 状态 0 草稿，5 审批中，10 已审批，30 已作废

  conId: null,
  conName: "",
  supId: null,
  supName: "",
  conTypeId: null,
  conTypeName: "",
  conSysNo: "",
  conPhyNo: "",
  conStatus: null,

  payTypeId: null, // 款项类型
  payTypeIsCtrl: null, // 款项类型请款是否强控
  finaTypeId: null,
  belongMonth: null,
  needSettle: true,
  isLastPay: false, // 是否最后一次支付，需结算时，才显示该项
  signAmt: 0, // 合同签约金额
  addAmt: 0, // 补充合同金额
  sumChangeAmt: 0, // 累计变更签证
  preSettleAmt: 0, // 预结算合同金额
  settledAmt: 0, // 结算金额
  sumProdVal: 0, // 累计产值
  sumPayAmt: 0, // 累计应付
  sumAppyAmt: 0, // 累计请款
  sumDedAmt: 0, //累计奖罚
  sumPaidAmt: 0, // 累计实付
  prepayReqAmt: 0, // 已请预付款
  sumOwedAmt: 0, // 累计欠款
  payOutRate: 0, // 应付占产值比率
  paidPayRate: 0, // 实付占应付比率
  paidOutRate: 0, // 实付占产值比率
  reqType: 0, // 请款类型 0=请款、1=来票冲账
  payRule: 0, // 付款规则：0-正常请款 1-来票冲账
  isRise: false, // 是否提高支付比例
  isNeedOutValue: true, // 是否需要产值
  conProperty: null, // 合同属性
  leavePayAmt: 0, // 剩余应付金额
  sysCanPayAmt: 0, // 系统计算可请款金额
  reqAmt: 0, // 请款总金额
  perfBondAmt: 0, // 转履约保证金金额
  changeAmt: 0, // 奖罚总金额（扣款）
  factReqAmt: 0, // 实际请款金额
  reqDesc: "", // 请款说明
  invRecAmt: 0, // 应收发票金额
  invRcvdAmt: 0, // 已收发票
  invOweAmt: 0, // 欠票金额

  isModifyAcc: false, // 修改收款账号 0-否 1-是
  bankName: "", // 收款开户行
  accountName: "", // 收款账户名
  bankAccount: "", // 收款账号
  modifyAccAnnex: undefined, // 修改凭证附件

  unlockAmt: null, // 已解锁应付总额
});

// ============================================================
// 列定义（工厂函数，依赖选项 ref）
// ============================================================
const basePayWayColumns = createPayWayColumns({
  payWayOptions,
});
// 来票冲账模式下允许编辑的列
const OFFSET_EDITABLE_PROPS = new Set(["payDesc"]);
// 动态列：来票冲账时只有"摘要"可编辑
const payWayColumns = computed(() => {
  const base = basePayWayColumns.value;
  // 请款类型为 正常请款 时，允许编辑所有字段
  if (!isOffsetByInvoice.value) {
    return base;
  }
  // 来票冲账：仅摘要、来票冲账金额可编辑，其余列禁用
  return base.map((col) =>
    col.prop
      ? { ...col, disabled: !OFFSET_EDITABLE_PROPS.has(col.prop), disabledTip: "请款类型为来票冲账时不可编辑" }
      : col, // 序号/操作列原样返回，避免误伤按钮
  );
});

// 切换 请款类型时置空请款明细列表并自动新增一行数据
const changeReqType = (val) => {
  payWayTable.value = [];
  addPayWay(); // 新增一行
  // 来票冲账：计划请款金额强制 0
  if (val === 1) {
    formData.value.reqAmt = 0;
  }
}
const dedColumns = createDedColumns({
  dedTypeOptions,
});
const invcColumns = createInvcColumns();
const wrOffColumns = createWrOffColumns();

// ============================================================
// 计算属性：导航 / 显隐
// ============================================================
const visibleNavCards = computed(() => {
  // 来票冲账：隐藏收款账号/奖罚调整/付款方式，仅保留发票相关
  if (isOffsetByInvoice.value) {
    return NAV_CARDS.filter(
      (card) =>
        card.id !== "card-account" &&
        card.id !== "card-ded" &&
        card.id !== "card-payway",
    );
  }
  // 正常请款：隐藏「发票冲账明细」
  return NAV_CARDS.filter((card) => card.id !== "card-invcSplit");
});

const showBankAnnex = computed(() => {
  return formData.value.isModifyAcc === true;
});

const showLastPay = computed(() => {
  return !formData.value.needSettle;
});

/**
 * 已解锁应付余额（预付款是否占产值决定是否扣减已请预付款）
 * 字段 isYfkCostProdVal：true-占产值，false-不占产值
 * 占产值：已解锁应付余额 = 已解锁应付总额 - 累计请款金额
 * 不占产值：已解锁应付余额 = 已解锁应付总额 - 累计请款金额(不含预付款)
 */
const unlockLastAmt = computed(() => {
  const unlock = toBig(formData.value.unlockAmt ?? 0); // 已解锁应付总额
  const sumAppy = toBig(formData.value.sumAppyAmt ?? 0); // 累计请款金额
  // 预付款占产值：已解锁应付余额 = 已解锁应付总额 - 累计请款金额
  if (isYfkCostProdVal.value) {
    return unlock.minus(sumAppy).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
  }
  // 预付款不占产值：已解锁应付余额 = 已解锁应付总额 - 累计请款金额(不含预付款)
  const prePayReq = toBig(formData.value.prepayReqAmt ?? 0); // 已请预付款
  const sumAppyNoPrepaid = sumAppy.minus(prePayReq).decimalPlaces(2, BigNumber.ROUND_HALF_UP);
  return unlock.minus(sumAppyNoPrepaid).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
});
// 已解锁应付余额提示
const unlockLastAmtTip = computed(() => {
  return isYfkCostProdVal.value ? '已解锁应付总额 - 累计请款金额' : '已解锁应付总额 - 累计请款金额(不含预付款)';
})

// ============================================================
// 计算属性：扣款 / 发票 汇总
// ============================================================
const dedSumData = computed(() => calculateDedData());

function calculateDedData() {
  const result = {
    totalAmt: new BigNumber(0),
    addAmt: new BigNumber(0),
    minAmt: new BigNumber(0),
    toLvAmt: new BigNumber(0),
  };

  if (!dedTable.value?.length) {
    return {
      totalAmt: 0,
      addAmt: 0,
      minAmt: 0,
      toLvAmt: 0,
    };
  }

  dedTable.value.forEach((item) => {
    const amt = toBig(item.dedThisAmt || 0);
    const isLvType = item.dedTypeId === 2102;

    result.totalAmt = result.totalAmt.plus(amt);

    if (amt.isGreaterThan(0)) {
      result.addAmt = result.addAmt.plus(amt);
    } else if (isLvType) {
      result.toLvAmt = result.toLvAmt.plus(amt);
    } else if (amt.isLessThan(0)) {
      result.minAmt = result.minAmt.plus(amt);
    }
  });

  return {
    totalAmt: result.totalAmt.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber(),
    addAmt: result.addAmt.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber(),
    minAmt: result.minAmt.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber(),
    toLvAmt: result.toLvAmt.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber(),
  };
}
const invcSumData = computed(() => calculateInvcData());
function calculateInvcData() {
  if (!invoiceMTable.value || invoiceMTable.value.length === 0) {
    return { totalAmt: 0 };
  }
  let total = new BigNumber(0);
  invoiceMTable.value.forEach((item) => {
    total = total.plus(toBig(item.totalAmt || 0));
  });
  return {
    totalAmt: total.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber(),
  };
}

// 扣款汇总条数据
const summaryDedItems = computed(() => [
  { label: "奖罚总金额", value: `¥ ${formatMoney(dedSumData.value.totalAmt)}` },
  { label: "扣款合计", value: `¥ ${formatMoney(dedSumData.value.minAmt)}`, type: "tax" as const },
  { label: "奖励合计", value: `¥ ${formatMoney(dedSumData.value.addAmt)}` },
  {
    label: "转履约保证金合计",
    value: `¥ ${formatMoney(dedSumData.value.toLvAmt)}`,
    type: "tax" as const,
  },
]);

// 发票汇总条数据
const summaryItems = computed(() => {
  const sumAppyAmt = toBig(formData.value.sumAppyAmt ?? 0);
  const reqAmt = toBig(formData.value.reqAmt ?? 0);
  const invRcvdAmt = toBig(formData.value.invRcvdAmt ?? 0);
  const totalAmt = toBig(invcSumData.value.totalAmt ?? 0);

  const shouldReceive = sumAppyAmt.plus(reqAmt);
  const owedAmt = shouldReceive.minus(invRcvdAmt).minus(totalAmt);

  return [
    { label: "应收发票金额", value: `¥ ${formatMoney(shouldReceive.toNumber())}` },
    { label: "已收发票金额", value: `¥ ${formatMoney(invRcvdAmt.toNumber())}` },
    { label: "本次收票金额", value: `¥ ${formatMoney(totalAmt.toNumber())}` },
    {
      label: "欠票金额",
      value: `¥ ${formatMoney(owedAmt.toNumber())}`,
      type: owedAmt.isGreaterThan(0) ? ("error" as const) : ("primary" as const),
    },
  ];
});

// ============================================================
// 计算属性：派生金额
// ============================================================
// 1. 实际请款金额 = 请款总金额 + 扣款明细金额之和
const actualReqAmt = computed(() => {
  const reqAmt = toBig(formData.value.reqAmt || 0);
  let totalDedAmt = new BigNumber(0);
  dedTable.value.forEach((item) => {
    totalDedAmt = totalDedAmt.plus(toBig(item.dedThisAmt || 0));
  });
  return reqAmt.plus(totalDedAmt).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
});

// 2. 已收发票金额 = 发票列表发票总金额汇总
const receivedInvoiceAmt = computed(() => {
  let total = new BigNumber(0);
  invoiceMTable.value.forEach((item) => {
    total = total.plus(toBig(item.totalAmt || 0));
  });
  return total.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
});

// 3. 应收发票金额 = 实际请款金额
const receivableInvoiceAmt = computed(() => {
  return actualReqAmt.value;
});

// 4. 欠票金额 = 应收发票金额 - 已收发票金额
const oweInvoiceAmt = computed(() => {
  const receivable = toBig(receivableInvoiceAmt.value);
  const received = toBig(receivedInvoiceAmt.value);
  return receivable.minus(received).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
});

// 5. 请款明细付款金额合计
const totalPayAmt = computed(() => {
  let total = new BigNumber(0);
  payWayTable.value.forEach((item) => {
    total = total.plus(toBig(item.payAmt || 0));
  });
  return total.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
});

// ============================================================
// 计算属性：费用类型过滤 / 强制提高比例 / 来票冲账
// ============================================================
/** 建安类合同 → 仅保留顶级 code=03 的费用类型；非建安类 → 剔除 */
const filteredFeeTypeOptions = computed(() => {
  const tree: any[] = feeTypeOptions.value || [];
  if (!tree.length) return [];
  return conTypeIsJianAn.value
    ? tree.filter((n) => isJianAnByFeeType(feeTypeOptions, n.id))
    : tree.filter((n) => !isJianAnByFeeType(feeTypeOptions, n.id));
});

// 费用类型是否允许财务分摊（选中节点 isNeedCost === true）
const isNeedFinaAlloc = computed(() =>
  isNeedAllocByFinaType(filteredFeeTypeOptions.value, formData.value.finaTypeId),
);
// 财务分摊显示条件：非新增 且 费用类型允许成本分摊
const isShowFinaAlloc = computed(() => !isAdd.value && isNeedFinaAlloc.value);

/** 收集一棵费用类型树里所有可选 id，用于校验当前选中值是否仍合法 */
function collectFeeTypeIds(nodes: any[], acc: any[] = []) {
  nodes.forEach((n) => {
    acc.push(n.id);
    if (n.children && n.children.length) collectFeeTypeIds(n.children, acc);
  });
  return acc;
}

/**
 * 是否必须提高支付比例
 * 建安类合同：计划请款金额 + 累计已请款 > 已解锁应付总额时，必须将「是否提高支付比例」置为「是」
 * ⚠️ 已占用金额口径须与「已解锁应付余额(unlockLastAmt)」保持一致：
 *    - 预付款占产值(isYfkCostProdVal=true)：用累计请款全额
 *    - 预付款不占产值(isYfkCostProdVal=false)：累计请款中剔除已请预付款
 */
const needForceRise = computed(() => {
  if (!conTypeIsJianAn.value) return false;
  const req = toBig(formData.value.reqAmt ?? 0); // 计划请款金额
  const sumAppy = toBig(formData.value.sumAppyAmt ?? 0); // 累计请款
  const unlock = toBig(formData.value.unlockAmt ?? 0); // 已解锁应付总额
  // 预付款不占产值时，预付款不占用已解锁应付额度，需从累计请款中剔除已请预付款
  const prepayReqAmt = isYfkCostProdVal.value ? new BigNumber(0) : toBig(formData.value.prepayReqAmt ?? 0);
  const occupied = sumAppy.minus(prepayReqAmt).decimalPlaces(2, BigNumber.ROUND_HALF_UP);
  // 建安类 且 计划请款金额 + 累计已请款(不含预付款) > 已解锁应付总额；预付款单据本身不受此限制
  return req.plus(occupied).isGreaterThan(unlock) && formData.value.payTypeId !== ADVANCE_PAY_TYPE;
});
// 是否提高支付比例提示文案：与 needForceRise 的判定口径保持一致
const needForceRiseTip = computed(() => {
  return isYfkCostProdVal.value
    ? "当计划请款金额+累计已请款>已解锁应付总额时，系统将自动标记为'是'"
    : "当计划请款金额+累计已请款(不含预付款)>已解锁应付总额时，系统将自动标记为'是'";
});

/** 是否「来票冲账」 1：来票冲账  0：请款  此时仅保留发票登记，其余明细/收款账号全部隐藏，校验一并放开 */
const isOffsetByInvoice = computed(() => formData.value.reqType == 1);

// ============================================================
// 工具函数
// ============================================================
// 归属月份只能选择当月及以前（禁止未来月份）
const disabledBelongMonth = (date: Date) => {
  // const now = new Date();
  // const curYear = now.getFullYear();
  // const curMonth = now.getMonth(); // 0-based
  // const year = date.getFullYear();
  // const month = date.getMonth();
  // if (year > curYear) return true;
  // if (year === curYear && month > curMonth) return true;
  return false;
};

// ============================================================
// 计算逻辑（只读态不计算）
// ============================================================
const calcFields = () => {
  if (isReadonly.value) return; // 详情只读不计算
  const d = formData.value;
  // 实际请款金额由 actualReqAmt 计算属性统一驱动（不在此处覆盖）
  // 剩余应付金额 = 累计应付 - 累计实付
  d.leavePayAmt = toBig(d.sumPayAmt || 0).minus(toBig(d.sumPaidAmt || 0))
    .decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
  // 欠票金额 = 应收发票金额 - 已收发票
  d.invOweAmt = toBig(d.invRecAmt || 0).minus(toBig(d.invRcvdAmt || 0))
    .decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();

  const sumProdVal = toBig(d.sumProdVal || 0);
  const sumPayAmt = toBig(d.sumPayAmt || 0);
  const sumPaidAmt = toBig(d.sumPaidAmt || 0);

  // 应付占产值比 = 累计应付 / 累计产值 × 100%
  d.payOutRate = sumProdVal.isGreaterThan(0)
    ? sumPayAmt.dividedBy(sumProdVal).times(100).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber()
    : 0;

  // 实付占应付比 = 累计实付 / 累计应付 × 100%
  d.paidPayRate = sumPayAmt.isGreaterThan(0)
    ? sumPaidAmt.dividedBy(sumPayAmt).times(100).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber()
    : 0;

  // 实付占产值比 = 累计实付 / 累计产值 × 100%
  d.paidOutRate = sumProdVal.isGreaterThan(0)
    ? sumPaidAmt.dividedBy(sumProdVal).times(100).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber()
    : 0;
};

// ============================================================
// 事件处理：主合同选择
// ============================================================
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
    let newData = data || [];
    // 切换合同：原合同的产值核销明细已失效，需清空（重复选中同一合同则保留）
    if (newData[0].id !== formData.value.conId) {
      wrOffTable.value = [];
    }
    conId.value = newData[0].id;
    await getConMainData(newData[0].id);
    await getConSumData(newData[0].id);
    await getConDefaultBank();
  }
};
// 更新主合同数据
const refreshConSumData = async () => {
  if (!formData.value.conId) {
    ElMessage.warning("请先选择主合同");
    return;
  }
  await getConMainData(formData.value.conId);
  await getConSumData(formData.value.conId);
  await getConDefaultBank();
}

// 合同分类：预付款是否占产值（字段 isYfkCostProdVal：true-占产值，false-不占产值）
const isYfkCostProdVal = computed(() => {
  if (!formData.value.conTypeId) return false;
  const targetData = conTypeOptions.value.find((item) => item.id === formData.value.conTypeId);
  return !!targetData?.isYfkCostProdVal;
})
// ============================================================
// 事件处理：产值核销明细
// ============================================================
// 合同的合同分类是否申报产值,isNeedOutValue为true表示申报产值，false表示不申报产值
const isProdValDeclared = computed(() => {
  if (!formData.value.conTypeId) return false;
  const targetData = conTypeOptions.value.find((item) => item.id === formData.value.conTypeId);
  if (!targetData) return false;
  return !!targetData.isNeedOutValue;
})

/**
 * 是否需要产值核销明细（卡片显隐 / 提交参数 / 校验 共用一个判断）
 * 条件：合同分类为报产值类合同(isProdValDeclared) && 非来票冲账 && 款项类型为进度款(2062)/验收款(2063)/结算款(2064)/质保金(2065)
 */
const isNeedProdValUse = computed(() => {
  if (!formData.value.conId || !formData.value.conTypeId) return false;
  if (!isProdValDeclared.value || isOffsetByInvoice.value) return false;
  const payTypeId = formData.value.payTypeId;
  return payTypeId === PROGRESS_PAY_TYPE || payTypeId === ACCEPT_PAY_TYPE || payTypeId === SETTLE_PAY_TYPE || payTypeId === WARRANTY_PAY_TYPE;
})
/**
 * 生成核销明细：把「实际请款金额」按归档日期从早到晚，自动分配到各产值行的可核销应付上
 *
 * 规则：
 * 1. 必须先有实际请款金额（> 0），否则不生成
 * 2. 按归档日期 archDate 升序（yyyy-MM-dd HH:mm:ss），最早的先分配，无归档日期的排最后
 * 3. 单行 本次核销应付 ≤ 该行可核销应付：
 *    - 剩余金额 > 该行可核销应付 → 该行填满，继续分配下一行
 *    - 剩余金额 ≤ 该行可核销应付 → 该行填入剩余金额，分配结束
 * 4. 本次核销产值按该行比例同步换算（后端要求该字段必须有值）：
 *    costProdVal / costPayAmt = costProdValUse / costPayAmtUse
 *    → costProdValUse = costPayAmtUse × costProdVal ÷ costPayAmt
 * 5. 只做回填，不做金额闭环校验（合计 = 实际请款金额 由保存/提交时的校验兜底）
 */
const generateWroffDetail = async () => {
  if (!formData.value.conId) {
    ElMessage.warning("请先选择主合同");
    return;
  }
  if (!isProdValDeclared.value) {
    ElMessage.warning("该合同分类不申报产值");
    return;
  }

  // 1. 实际请款金额必须有值
  const actualAmt = toBig(actualReqAmt.value ?? 0);
  if (actualAmt.isLessThanOrEqualTo(0)) {
    ElMessage.warning("实际请款金额为0，无需生成核销明细");
    return;
  }
  generateWroffLoading.value = true;
  // 2. 取全部可核销产值列表
  const params = {
    conId: formData.value.conId,
    excludePayBillId: billData.value.id ? [billData.value.id] : [], // 编辑时排除自身单据
  }
  const res = await outputDeclarationApi.getProdValCanUseList(params);
  generateWroffLoading.value = false;
  if (res.code !== 200) {
    ElMessage.error(res.msg || "获取可核销产值列表失败");
    return;
  }
  const list: any[] = Array.isArray(res.data) ? res.data : [];
  if (!list.length) {
    ElMessage.warning("该合同暂无可核销的产值");
    return;
  }

  // 3. 按归档日期 archDate（yyyy-MM-dd HH:mm:ss）升序：日期早的先分配，无归档日期的排最后
  //    同格式时间字符串按字典序比较即为时间序，避免 new Date() 解析引入时区问题
  const sorted = [...list].sort((a, b) => {
    const archA = a.archDate || "2100-12-31 23:59:59";
    const archB = b.archDate || "2100-12-31 23:59:59";
    return String(archA).localeCompare(String(archB));
  });

  // 4. 逐行分配
  // 生成前先记录「产值行 → 已有核销明细主键」，同一条产值行沿用原主键，
  // 否则整表覆盖后主键丢失，提交时会被后端当成新增明细
  const existIdMap = new Map<any, any>();
  wrOffTable.value.forEach((row: any) => {
    if (row?.prodValId && row?.id) existIdMap.set(row.prodValId, row.id);
  });

  let remain = actualAmt;
  const rows: any[] = [];
  for (const item of sorted) {
    if (remain.isLessThanOrEqualTo(0)) break;
    const canUsePayAmt = toBig(item.canUsePayAmt ?? 0);
    // 该行已无可核销应付，跳过
    if (canUsePayAmt.isLessThanOrEqualTo(0)) continue;

    // 剩余金额 > 可核销应付 → 整行填满；否则填入剩余金额
    const useAmt = remain.isGreaterThan(canUsePayAmt) ? canUsePayAmt : remain;
    remain = remain.minus(useAmt);
    const costPayAmtUse = useAmt.decimalPlaces(2, BigNumber.ROUND_HALF_UP);

    // 按该行比例换算本次核销产值：costProdValUse = costPayAmtUse × costProdVal ÷ costPayAmt
    const costProdVal = toBig(item.costProdVal ?? 0);
    const costPayAmt = toBig(item.costPayAmt ?? 0);
    const costProdValUse = costPayAmt.isGreaterThan(0)
      ? costPayAmtUse.times(costProdVal).dividedBy(costPayAmt).decimalPlaces(2, BigNumber.ROUND_HALF_UP)
      : new BigNumber(0);

    rows.push({
      uuid: uuidv4(),
      id: existIdMap.get(item.id), // 已有核销明细主键（编辑时回传），新增行为 undefined
      prodValId: item.id, // 产值结果行ID（h_con_prod_val.id）→ HConProdValUse.prodValId
      conId: formData.value.conId, // 合同ID（接口不返回，取当前合同）
      conBillId: item.conBillId, // 所属产值单据ID
      prodBillNo: item.prodBillNo, // 产值单编号
      // payTypeId: item.payTypeId, // 款项类型ID
      payTypeName: item.payTypeName, // 款项类型名称
      prodValPeriod: item.prodValPeriod, // 产值期间
      costProdVal: item.costProdVal ?? 0, // 成本确认产值
      costPayAmt: item.costPayAmt ?? 0, // 成本确认应付
      usedProdVal: item.usedProdVal ?? 0, // 已核销产值
      usedPayAmt: item.usedPayAmt ?? 0, // 已核销应付
      canUseProdVal: item.canUseProdVal ?? 0, // 可核销产值
      canUsePayAmt: item.canUsePayAmt ?? 0, // 可核销应付
      costProdValUse: costProdValUse.toNumber(), // 本次核销产值（按比例换算）
      costPayAmtUse: costPayAmtUse.toNumber(), // 本次核销应付
      status: billData.value.status, // 状态
      remark: "",
    });
  }

  // 整表覆盖：生成即重新分配，不保留原有手工行
  wrOffTable.value = rows;

  if (remain.isGreaterThan(0)) {
    ElMessage.warning(
      `可核销应付合计不足，仍有 ${formatDecimal(remain.toNumber())} 未能分配`,
    );
  } else {
    ElMessage.success(`已按产值期间生成 ${rows.length} 条核销明细`);
  }
};
/** 关联产值申报单：打开多选弹窗 */
const handleRelateProdVal = () => {
  if (!formData.value.conId) {
    ElMessage.warning("请先选择主合同");
    return;
  }
  if (!isProdValDeclared.value) {
    ElMessage.warning("该合同分类不申报产值");
    return;
  }
  outputValVisible.value = true;
};
/**
 * 关联产值申报单（多选）：勾选的产值行逐条 push 进产值核销明细
 */
const handleOutputValSelect = (data) => {
  const list: any[] = Array.isArray(data) ? data : [];
  let added = 0;
  let updated = 0;

  list.forEach((row) => {
    const prodValId = row?.id;
    if (!prodValId) return;

    // 接口返回的最新额度快照（可核销金额会随其它单据核销而变化）
    const snapshot = {
      conBillId: row.conBillId,
      prodBillNo: row.prodBillNo,
      payTypeName: row.payTypeName,
      prodValPeriod: row.prodValPeriod,
      costProdVal: row.costProdVal ?? 0,
      costPayAmt: row.costPayAmt ?? 0,
      usedProdVal: row.usedProdVal ?? 0,
      usedPayAmt: row.usedPayAmt ?? 0,
      canUseProdVal: row.canUseProdVal ?? 0,
      canUsePayAmt: row.canUsePayAmt ?? 0,
    };

    // 已关联过：只刷新额度快照，保留已填的本次核销金额、备注及主键（id / uuid）
    const exist = wrOffTable.value.find((item: any) => item.prodValId === prodValId);
    if (exist) {
      Object.assign(exist, snapshot);
      updated++;
      return;
    }

    wrOffTable.value.push({
      uuid: uuidv4(),
      id: undefined,
      conId: row.conId ?? formData.value.conId, // 合同ID，当前合同兜底
      prodValId, // 产值结果行ID（h_con_prod_val.id）→ HConProdValUse.prodValId
      ...snapshot,
      costProdValUse: 0, // 本次核销产值
      costPayAmtUse: 0, // 本次核销应付，由用户填写
      status: billData.value.status, // 状态
      remark: "",
    });
    added++;
  });

  if (!added && !updated) return;
  // 重新赋值触发 vxe 刷新（已存在行是原地修改）
  wrOffTable.value = [...wrOffTable.value];

  const tips = [];
  if (added) tips.push(`新增 ${added} 条`);
  if (updated) tips.push(`更新 ${updated} 条`);
  ElMessage.success(tips.join("，"));
};
// 变更核销明细
const handleWrOffChange = (params) => {
  const { field, newValue, oldValue, row } = params;
  // 修改本次核销应付
  if (field === "costPayAmtUse") {
    // 按该行比例同步本次核销产值：costProdVal / costPayAmt = costProdValUse / costPayAmtUse
    // → costProdValUse = costPayAmtUse × costProdVal ÷ costPayAmt
    const costProdVal = toBig(row.costProdVal ?? 0);
    const costPayAmt = toBig(row.costPayAmt ?? 0);
    const costPayAmtUse = toBig(newValue ?? 0);
    // 详情接口回显的核销行不含成本确认值（costPayAmt 为空/0），此时不做换算，
    // 保留已保存的本次核销产值，避免被清 0
    if (!costPayAmt.isGreaterThan(0)) return;
    row.costProdValUse = costPayAmtUse
      .times(costProdVal)
      .dividedBy(costPayAmt)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
      .toNumber();
  }
}
// 移除产值核销明细
const removeWroff = (row) => {
  wrOffTable.value = wrOffTable.value.filter((item) => item.uuid !== row.uuid);
}
// ============================================================
// 事件处理：扣款明细（奖罚调整）
// ============================================================
const handleAddDed = () => {
  const newRowData = {
    uuid: uuidv4(),
    id: undefined,
    conBillId: undefined,
    dedId: undefined, // 扣款事项ID
    dedName: "", // 扣款事项
    dedAmt: 0, // 应扣款金额
    dedTypeId: undefined, // 扣款类型ID
    dedThisAmt: 0, // 本次扣款金额
    dedAlreadyAmt: 0, // 已扣款金额
    dedLeaveAmt: 0, // 未扣金额
    dedDesc: "", // 扣款说明
  };
  dedTable.value = [...dedTable.value, newRowData];
};
const handleDeleteDed = (row) => {
  dedTable.value = dedTable.value.filter((item) => item.uuid !== row.uuid);
};
const handleDedChange = (params) => {
  const { field, newValue, oldValue, row } = params
  if (field === 'dedTypeId') {
    row.dedThisAmt = 0;
  }
  if (field === "dedThisAmt") {
    const targetData = dedTypeOptions.value?.find((item) => item.id == row.dedTypeId);
    if (targetData) {
      const amt = toBig(newValue || 0);
      if (targetData.dicValue == "1") {
        if (amt.isLessThanOrEqualTo(0)) {
          ElMessage.error("调增金额必须为正数");
          row.dedThisAmt = 0;
          return;
        }
      } else {
        if (amt.isGreaterThanOrEqualTo(0)) {
          ElMessage.error("扣款金额必须为负数");
          row.dedThisAmt = 0;
          return;
        }
      }
    }
  }
}

// ============================================================
// 事件处理：发票
// ============================================================
// 查看附件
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
        const url = buildFileUrl(fileUrl);
        window.open(url, "_blank");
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

// 上传发票
const handleUploadInvoice = async () => {
  uploadVisibleDialog.value = true;
};


const invcRecognition = useInvoiceRecognition();
const getInvcData = async (fileList: any) => {
  // ① 识别前：按文件名粗筛（同文件重复上传通常同名），减少无效识别调用
  const existNames = new Set(
    invoiceMTable.value.filter((r) => r.success).map((r) => r.annexName)
  );
  const preFiltered = fileList.filter((f) => !existNames.has(f.annexName));
  if (preFiltered.length < fileList.length) {
    ElMessage.warning(`已按文件名跳过 ${fileList.length - preFiltered.length} 张重复文件`);
  }

  // ② 识别（只传未重复的）
  const rows = await invcRecognition(fileList, {
    conBillId: formData.value.conBillId,
    srcType: formType.CON_PAY,
    generateUuid: uuidv4,
  });

  if (!rows) return;

  // ③ 识别后：按发票号 invNo 精确去重（历史 + 本次批次内都拦）
  const norm = (v: any) => (v == null ? "" : String(v).trim());

  const seen = new Set(
    invoiceMTable.value.map((r) => norm(r.invNo)).filter(Boolean)
  );

  const uniqueRows = rows.filter((r) => {
    const no = norm(r.invNo);
    if (!no) return true;        // 无发票号（识别失败/未知）保留，便于重试
    if (seen.has(no)) return false;
    seen.add(no);                // 同时拦「历史重复」和「本次批次内重复」
    return true;
  });

  if (uniqueRows.length < rows.length) {
    ElMessage.warning(`已按发票号跳过 ${rows.length - uniqueRows.length} 张重复发票`);
  }
  if (uniqueRows.length > 0) {
    invoiceMTable.value = [...invoiceMTable.value, ...uniqueRows]; // 追加到表格
  }
}

// 查验
const handleInspect = async (row: any) => {
  if (!row.annexId) {
    ElMessage.warning("暂无发票！");
    return;
  }

  const invcData = await invcRecognitionRefresh(row);

  const recogniRowIndex = invoiceMTable.value.findIndex(
    (item) => item.uuid == row.uuid,
  );
  if (recogniRowIndex !== -1) {
    Object.assign(invoiceMTable.value[recogniRowIndex], invcData);
    invoiceMTable.value = [...invoiceMTable.value];
  }
};

const detailInvoiceM = (row) => {
  detailList.value = row.invoiceDs || [];
  dialogVisible.value = true;
};

const deleteInvoiceM = ({ uuid }) => {
  invoiceMTable.value = invoiceMTable.value.filter((item) => item.uuid !== uuid);
};

// 上传账号修改附件
const handleBankUploadSuccess = (file: any) => {
  bankFileList.value.push(file);
};

// 上传相关附件
const handleUploadSuccess = (file: any) => {
  baseFileList.value.push(file);
};

// 上传佣金明细表附件（只允许一个附件，直接替换数组）
const handleBrokUploadSuccess = (file: any) => {
  annexBrokFileList.value = [file];
};

// ============================================================
// 事件处理：请款明细 / 财务分摊
// ============================================================
const updateData = () => {
  // 刷新页面
  loadDetail();
}
const handleFinanceAlloc = () => {
  if (!formData.value.segId) {
    ElMessage.error("请先选择项目");
    return;
  }
  if (payWayTable.value.length > 0) {
    financeAllocVisible.value = true;
  } else {
    ElMessage.error("请先添加请款明细");
  }
};
const addPayWay = () => {
  const newRowData = {
    uuid: uuidv4(),
    id: undefined,
    conBillId: undefined,
    payDesc: undefined, // 摘要
    // payWayId: 2066, // 付款方式，2066：转账  2071：账扣  2112:冲账
    payWayId: isOffsetByInvoice.value ? 2112 : undefined, // 请款类型为来票冲账时，支付方式默认为冲账
    payAmt: 0, // 付款金额
    dedRoomAmt: 0, // 其中抵房金额
  };
  payWayTable.value = [...payWayTable.value, newRowData];
};
const deletePayWay = (row) => {
  payWayTable.value = payWayTable.value.filter((item) => item.uuid !== row.uuid);
};

// 请款明细编辑保存回调：付款方式非“转账”时清空抵房金额
const handlePayWayChange = (params) => {
  const { field, newValue, oldValue, row } = params;
  // 付款方式非“转账”时清空抵房金额并且不可编辑抵房金额
  if (field === "payWayId" && row.payWayId !== 2066) {
    row.dedRoomAmt = 0;
  }
  // 修改"其中抵房金额"不能大于付款金额
  if (field === "dedRoomAmt") {
    // 如果新值大于付款金额，提示错误并重置为0
    const newDedRoomAmt = toBig(newValue || 0);
    const payAmt = toBig(row.payAmt || 0);
    if (newDedRoomAmt.isGreaterThan(payAmt)) {
      ElMessage.error("其中抵房金额不能大于付款金额");
      row.dedRoomAmt = 0
      return;
    }
  }
}

// ============================================================
// 数据加载 / 字典
// ============================================================
// 初始化数据字典
const { getDictList, loadDicts } = useDict(
  [dictMapping.paymentType, dictMapping.dedType, dictMapping.payType],
);

const initDictData = async () => {
  await loadDicts();
  paymentTypeOptions.value = getDictList(dictMapping.paymentType); // 款项类型
  dedTypeOptions.value = getDictList(dictMapping.dedType);
};

// 获取项目列表
const getProjectOptions = async () => {
  try {
    const res = await projectAreaApi.getSegMguProjList();
    if (res.code === 200) {
      projectOptions.value = res.data || [];
    }
  } catch (error) {
    console.error("获取项目列表失败:", error);
  }
};

// 获取合同分类列表
const getConTypeList = async () => {
  try {
    const res = await conTypeApi.getConTypeList({ segIdList: [] });
    if (res.code === 200) {
      conTypeOptions.value = res.data || [];
    }
  } catch (error) {
    console.error("获取合同分类失败:", error);
  }
};

// 查询费用类型
const getPayTypeOptions = async (segId: number) => {
  if (!segId) return;
  try {
    const res = await dictionaryApi.getCostTypeListBySegId({ segIdList: [segId] });
    if (res.code === 200) {
      feeTypeOptions.value = buildTree(res.data || []);
    }
  } catch (error) {
    console.error("获取费用类型失败:", error);
  }
};

// 费用组织（依赖项目/组织）；接口待接入，先做存在性保护避免报错
const getFinaOrgOptions = async (projId: number, segId?: any) => {
  try {
    const api = costCategoryApi as any;
    if (typeof api.getCostOrgList !== "function") return;
    const res = await api.getCostOrgList({ projId, segId });
    if (res && res.code === 200) {
      finaOrgOptions.value = res.data || [];
    }
  } catch (error) {
    console.error("获取费用组织失败:", error);
  }
};

/**
 * 查询合同默认收款账号
 */
const getConDefaultBank = async () => {
  if (!formData.value.conId) {
    return;
  }
  try {
    const res = await paymentAccountApi.getSupBankList({
      conId: formData.value.conId,
      isDefault: true,
    });
    ;
    if (res.code === 200) {
      const bank = (res.data && res.data[0]) || null;
      formData.value.bankName = bank?.bankName || "";
      formData.value.accountName = bank?.accountName || "";
      formData.value.bankAccount = bank?.bankAccount || "";
    } else {
      ElMessage.error(res.msg || "查询合同默认账号失败");
    }
  } catch (error) {
    console.error("查询合同默认账号失败:", error);
  }
};

/**
 * 查询合同款项类型信息
 */
const getConPayType = async () => {
  const { conId, payTypeId } = formData.value;
  if (!conId || !payTypeId) {
    return;
  }
  try {
    const res = await contractLedgerApi.getContractPayRateList({
      conId,
      payTypeId,
    });
    if (res.code === 200) {
      const data = (res.data && res.data[0]) || null;
      formData.value.payTypeIsCtrl = data?.isCtrl ?? null;
    } else {
      ElMessage.error(res.msg || "查询合同款项信息失败！");
    }
  } catch (error) {
    console.error("查询合同款项信息失败:", error);
  }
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
  // f.compName = "";
  // f.compId = null;
  // f.conSysNo = "";
  // f.conPhyNo = "";
  f.needSettle = true;
  f.finaTypeId = null; // 费用类型随项目变化，重置
  f.isModifyAcc = false; // 修改收款账号复位为“否”
  f.signAmt = 0;
  f.addAmt = 0;
  f.sumChangeAmt = 0;
  f.preSettleAmt = 0;
  f.settledAmt = 0;
  f.sumProdVal = 0;
  f.sumPayAmt = 0;
  f.sumAppyAmt = 0;
  f.sumDedAmt = 0;
  f.sumPaidAmt = 0;
  f.prepayReqAmt = 0;
  f.sumOwedAmt = 0;
  f.payOutRate = 0;
  f.paidPayRate = 0;
  f.paidOutRate = 0;
  f.leavePayAmt = 0;
  f.factReqAmt = 0;
  f.unlockAmt = 0;
  f.payTypeIsCtrl = null;
  f.isLastPay = null;
  // 合同被清空（切项目/切公司）：产值核销明细随合同失效
  wrOffTable.value = [];
};
// 切换项目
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

      // 重新获取依赖项目的下拉数据
      feeTypeOptions.value = [];
      finaOrgOptions.value = [];
      getPayTypeOptions(segId);
      getFinaOrgOptions(value, segId);
      // 程序化重置了若干字段，清除误报的必填红
      await nextTick();
      formRef.value?.clearValidate();
    }
  }
};
// 切换公司 → 清空已选合同
const handleCompChange = () => {
  clearContractInfo();
};

// 获取合同累计金额信息 
// 0=产值,1=应付,2=请款,3=已付,4=应付欠款,5=应扣,6=已扣,7=变更,8=签证,9=解锁应付,10=补充合同金额,11=请款欠款,12=取大请款,13=发票金额,14=已付预付款,15=已请预付款
const getConSumData = async (conId) => {
  if (!conId) return;
  try {
    const res = await cumulativeDataApi.getAccumData({
      conId: conId,
      typeList: [0, 1, 2, 3, 6, 7, 8, 9, 10, 11, 13, 15],
      excludeBillIds: billData.value.id ? [billData.value.id] : [], // 编辑时需要排除自身单据
    });

    if (res.code !== 200 || !res.data) {
      console.warn("获取合同累计金额信息失败:", res.message);
      return;
    }

    const dataMap = new Map();
    res.data?.forEach((item) => {
      const total = toBig(item.archAmt || 0).plus(toBig(item.inTransAmt || 0));
      dataMap.set(item.type, total);
    });

    const [
      sumProdVal, // 0 产值
      sumPayAmt, // 1 应付
      sumAppyAmt, // 2 请款
      sumPaidAmt, // 3 已付
      sumDedAmt, // 6 奖罚
      changeAmt, // 7 变更
      visaAmt, // 8 签证
      unlockAmt, // 9 解锁应付
      addAmt, // 10 补充合同金额
      sumOwedAmt, // 11 请款金额
      invRcvdAmt, // 13 已收发票
      prepayReqAmt, // 15 已请预付款金额
    ] = [0, 1, 2, 3, 6, 7, 8, 9, 10, 11, 13, 15].map((type) => {
      const val = dataMap.get(type) || new BigNumber(0);
      return val.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
    });

    const sumChangeAmt = toBig(changeAmt).plus(toBig(visaAmt))
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();

    const calcRate = (numerator: number, denominator: number) => {
      const num = toBig(numerator);
      const den = toBig(denominator);
      return den.isGreaterThan(0)
        ? num.dividedBy(den).times(100).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber()
        : 0;
    };

    formData.value.addAmt = addAmt;
    formData.value.sumChangeAmt = sumChangeAmt;
    formData.value.sumProdVal = sumProdVal;
    formData.value.sumPayAmt = sumPayAmt;
    formData.value.sumAppyAmt = sumAppyAmt;
    formData.value.sumDedAmt = sumDedAmt;
    formData.value.sumPaidAmt = sumPaidAmt;
    formData.value.sumOwedAmt = sumOwedAmt;
    formData.value.unlockAmt = unlockAmt;
    formData.value.invRcvdAmt = invRcvdAmt;
    formData.value.prepayReqAmt = prepayReqAmt;
    formData.value.payOutRate = calcRate(sumPayAmt, sumProdVal);
    formData.value.paidPayRate = calcRate(sumPaidAmt, sumPayAmt);
    formData.value.paidOutRate = calcRate(sumPaidAmt, sumProdVal);
  } catch (error) {
    console.error("获取合同信息失败:", error);
  }

  // 取结算金额
  try {
    const res = await cumulativeDataApi.getSettleData({
      conId: conId,
      typeList: [0, 1],
    });

    if (res.code !== 200 || !res.data) {
      console.warn("获取合同计算信息失败:", res.message);
      return;
    }

    const stMap = new Map();
    res.data.forEach((item) => {
      stMap.set(item.type, item.archAmt || 0);
    });

    const [preSettleAmt, settledAmt] = [0, 1].map((type) => stMap.get(type) || 0);

    formData.value.preSettleAmt = preSettleAmt;
    formData.value.settledAmt = settledAmt;
  } catch (error) {
    console.error("获取合同结算信息失败:", error);
  }
};

/**
 * 单独查询已请预付款（type=15 已请预付款金额）
 * 编辑/详情回填时用：getConSumData 只在新增/切换合同时调用，回填链路不经过它
 */
const getPrepaidAmt = async (conId) => {
  if (!conId) return;
  try {
    const res = await cumulativeDataApi.getAccumData({
      conId,
      typeList: [15], // 已请预付款
      excludeBillIds: billData.value.id ? [billData.value.id] : [],
    });
    if (res.code !== 200 || !res.data) return;
    const target = (res?.data || []).find((item: any) => item.type == 15);
    if (!target) {
      formData.value.prepayReqAmt = 0;
      return;
    }
    // 归档 + 在途
    formData.value.prepayReqAmt = toBig(target.archAmt || 0)
      .plus(toBig(target.inTransAmt || 0))
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
      .toNumber();
  } catch (error) {
    console.error("获取预付款金额失败:", error);
  }
};

// 获取合同信息
const getConMainData = async (conId) => {
  if (!conId) return;
  // if (conId === formData.value.conId) return;
  try {
    const res = await contractLedgerApi.getContractLedgerById({
      id: conId,
    });
    if (res.code === 200 && res.data) {
      const { conMain } = res.data;
      if (formData.value.projId != conMain.projId) {
        await changeProject(conMain.projId);
        formData.value.projId = conMain.projId;
      }

      formData.value.conId = conMain.id;
      formData.value.conName = conMain.conName;
      formData.value.supId = conMain.supID;
      formData.value.supName = conMain.supName;
      formData.value.conTypeId = conMain.conTypeId;
      formData.value.conTypeName = conMain.conTypeName;
      formData.value.conStatus = conMain.conStatus;
      formData.value.projId = conMain.projId;
      formData.value.compId = conMain.companyId;
      formData.value.compName = conMain.companyName;
      formData.value.conSysNo = conMain.conSysNo;
      formData.value.conPhyNo = conMain.conPhyNo;
      formData.value.needSettle = conMain.needSettle;

      formData.value.signAmt = conMain.signAmt;
      // formData.value.settledAmt = conMain.settledAmt;
      // formData.value.preSettleAmt = conMain.preSettleAmt;
      // formData.value.addAmt = conMain.addAmt;
      // formData.value.sumChangeAmt = conMain.sumChangeAmt;
      // formData.value.sumProdVal = conMain.sumProdVal;
      // formData.value.sumPayAmt = conMain.sumPayAmt;
      // formData.value.sumAppyAmt = conMain.sumAppyAmt;
      // formData.value.sumDedAmt = conMain.sumDedAmt;
      // formData.value.sumPaidAmt = conMain.sumPaidAmt;
      // formData.value.sumOwedAmt = conMain.sumOwedAmt;
      // formData.value.payOutRate = conMain.payOutRate;
      // formData.value.paidPayRate = conMain.paidPayRate;
      // formData.value.paidOutRate = conMain.paidOutRate;
      // formData.value.leavePayAmt = conMain.leavePayAmt;

      // 判断是否是建安类型
      conTypeIsJianAn.value = isJianAnByConType(conTypeOptions, formData.value.conTypeId);
      // 判断是否是渠道类,渠道类ID是 189
      conTypeIsChannel.value = conMain?.conTypeId == 189;
    }
  } catch (error) {
    console.error("获取合同信息失败:", error);
  }
};

// 加载付款申请详情
const loadDetail = async () => {
  if (!paymentId.value) return;
  const res = await paymentRequestApi.getPayDetail({
    id: paymentId.value,
    isWithFlow: true,
  });
  if (res.code === 200 && res.data) {
    backfillData(res.data);
  }
};

// 数据回填
const backfillData = async (data) => {
  const { flowList, flowBase, bill, payment, payWays, invoiceMs, billDeds, annexList, annexBrokList, invcSplits, pvUseList } = data;
  billData.value = { ...billData.value, ...bill };
  paymentData.value = { ...paymentData.value, ...payment };
  flowListData.value = { ...flowListData.value, ...flowList };
  flowBaseData.value = { ...flowBaseData.value, ...flowBase };

  Object.assign(formData.value, payment || {});
  if (payment?.conBillId) {
    formData.value.projId = flowBase.projId;
    await changeProject(formData.value.projId);

    formData.value.conBillId = payment.conBillId;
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

    formData.value.id = payment.id;
    formData.value.conId = payment.conId;
    formData.value.conName = payment.conName;
    formData.value.supId = payment.supId;
    formData.value.supName = payment.supName;
    formData.value.conTypeId = payment.conTypeId;
    formData.value.conTypeName = payment.conTypeName;
    formData.value.isNeedOutValue = payment.isNeedOutValue;
    formData.value.conProperty = payment.conProperty;
    formData.value.conStatus = payment.conStatus;

    formData.value.signAmt = payment.signAmt;
    formData.value.addAmt = payment.addAmt;
    formData.value.sumChangeAmt = payment.sumChangeAmt;
    formData.value.preSettleAmt = payment.preSettleAmt;
    formData.value.isLastPay = payment.isLastRec;
    formData.value.unlockAmt = payment.unlockAmt;
    formData.value.payTypeIsCtrl = payment.payTypeIsCtrl;

    formData.value.settledAmt = payment.settledAmt;
    formData.value.needSettle = payment.needSettle ?? formData.value.needSettle;

    formData.value.sumProdVal = payment.sumProdVal;
    formData.value.sumPayAmt = payment.sumPayAmt;
    formData.value.sumAppyAmt = payment.sumAppyAmt;
    formData.value.sumDedAmt = payment.sumDedAmt;
    formData.value.sumPaidAmt = payment.sumPaidAmt;
    formData.value.sumOwedAmt = payment.sumOwedAmt;
    formData.value.payOutRate = payment.payOutRate;
    formData.value.paidPayRate = payment.paidPayRate;
    formData.value.paidOutRate = payment.paidOutRate;
    formData.value.reqType = payment.reqType;
    formData.value.finaTypeId = payment.finaTypeId;
    formData.value.isRise = payment.isRise;
    formData.value.leavePayAmt = payment.leavePayAmt;
    formData.value.reqAmt = payment.reqType == 1 ? 0 : payment.reqAmt; // 早期数据修改，默认为0
    formData.value.perfBondAmt = payment.perfBondAmt;
    formData.value.changeAmt = payment.changeAmt;
    formData.value.factReqAmt = payment.factReqAmt;
    formData.value.reqDesc = payment.reqDesc;
    formData.value.invRecAmt = payment.invRecAmt;
    formData.value.invRcvdAmt = payment.invRcvdAmt;
    formData.value.invOweAmt = payment.invOweAmt;
    formData.value.isModifyAcc = payment.isModifyAcc;
    formData.value.bankName = payment.bankName;
    formData.value.accountName = payment.accountName;
    formData.value.bankAccount = payment.bankAccount;
    formData.value.modifyAccAnnex = payment.modifyAccAnnex;
    formData.value.status = payment.status;
    formData.value.payRule = payment.payRule;
    formData.value.belongMonth = payment.belongMonth;
    formData.value.payTypeId = payment.payTypeId;

    // 判断是否是建安类合同
    conTypeIsJianAn.value = isJianAnByConType(conTypeOptions, payment.conTypeId);

    // 判断是否是渠道类,渠道类ID是 189
    conTypeIsChannel.value = payment?.conTypeId == 189;

    // 已请预付款金额不在请款单记录中，编辑/详情需单独按合同查询累计数据（type=15）
    await getPrepaidAmt(formData.value.conId);

    await nextTick();
    formRef.value?.clearValidate("finaTypeId");
  }

  payWayTable.value = payWays?.map((item) => ({ ...item, uuid: uuidv4() })) || [];
  dedTable.value = billDeds?.map((item) => ({ ...item, uuid: uuidv4() })) || [];
  // 产值核销明细：编辑/详情回显
  // 注意：必须整体展开保留后端返回的 id，编辑保存时原样回传，否则会被当成新增明细
  wrOffTable.value =
    pvUseList?.map((item: any) => {
      const costProdVal = toBig(item.costProdVal ?? 0); // 成本确认产值
      const costPayAmt = toBig(item.costPayAmt ?? 0); // 成本确认应付
      const usedProdVal = toBig(item.usedProdVal ?? 0); // 已核销产值
      const usedPayAmt = toBig(item.usedPayAmt ?? 0); // 已核销应付
      return {
        ...item,
        // 可核销产值 = 成本确认产值 − 已核销产值
        canUseProdVal:
          item.canUseProdVal ??
          costProdVal.minus(usedProdVal).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber(),
        // 可核销应付 = 成本确认应付 − 已核销应付
        canUsePayAmt:
          item.canUsePayAmt ??
          costPayAmt.minus(usedPayAmt).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber(),
        uuid: uuidv4(),
      };
    }) || [];
  // 发票冲账明细（来票冲账时的发票总金额分摊明细）
  invcSplitTable.value = invcSplits?.map((item) => ({ ...item, uuid: uuidv4() })) || [];
  if (invoiceMs?.length) {
    invoiceMTable.value = invoiceMs.map((item) => {
      return {
        ...item,
        uuid: uuidv4(),
      };
    });
  } else {
    invoiceMTable.value = [];
  }
  baseFileList.value = annexList || []

  annexBrokFileList.value = annexBrokList || [];

  if (formData.value.modifyAccAnnex) {
    const res = await commonApi.getFileList({ annexId: formData.value.modifyAccAnnex });
    if (res.code === 200 && res.data) {
      if (res.data.length > 0) {
        bankFileList.value = res.data.map((item: any) => ({
          ...item,
          name: item.annexName,
          url: item.annexPath,
        }));
      }
    }
  }
  // 回填期间字段陆续赋值会让 needForceRise 瞬时为 true，watch 可能把 isRise 自动置成「是」
  // （如 prepayReqAmt 晚于 conTypeIsJianAn 赋值）；等本轮响应式刷新结束后，用后端返回的 isRise 覆盖回来
  await nextTick();
  formData.value.isRise = payment.isRise;
};

// 生成单据编号
const createBillNo = async () => {
  try {
    const conRes = await commonApi.getBillNo({ bizType: formType.CON_PAY });
    if (conRes.code === 200) {
      formData.value.bizNo = conRes.data;
    }
  } catch (error) {
    console.error("生成合同编号失败:", error);
  }
};

// ============================================================
// 保存 / 提交
// ============================================================
// 校验规则（动态）：来票冲账时放开“修改收款账号”
const formRules = computed(() => {
  const rules: Record<string, any> = {
    bizTitle: requiredInputRule("标题"),
    projId: requiredRule("项目"),
    compId: requiredRule("公司"),
    conId: requiredRule("合同名称"),
    belongMonth: requiredRule("归属月份"),
    finaTypeId: requiredRule("费用类型"),
    payTypeId: requiredRule("款项类型"),
    reqType: requiredRule("请款类型"),
    // reqAmt: moneyRule("请款总金额"),
    conTypeName: requiredRule("合同分类"),
    isRise: requiredRule("是否提高支付比例"),
    isLastPay: requiredRule("是否最后一笔支付"),
    // bankAccount: requiredInputRule("银行账号"),
  };
  if (!isOffsetByInvoice.value) {
    rules.reqAmt = moneyRule("请款总金额");
    rules.bankAccount = requiredInputRule("银行账号");
    rules.isModifyAcc = requiredRule("是否修改支付账号");
  }
  return rules;
});

// 是否可请结算款或质保金：如合同需要结算，但是还未计算，则不允许请结算款
const canApplySettle = computed(() => {
  return formData.value.needSettle === true && formData.value.conStatus !== 60;
});

// 佣金明细表附件校验：仅渠道类合同要求必填，非渠道类不校验
const validateBrokAnnex = (): boolean => {
  if (conTypeIsChannel.value && (!annexBrokFileList.value || annexBrokFileList.value.length === 0)) {
    ElMessage.error("渠道类合同必须上传佣金明细表附件！");
    return false;
  }
  return true;
};

/**
 * 产值核销明细校验（保存、提交共用）
 * - 仅「报产值类合同」且「非来票冲账」时校验，其余场景直接通过
 * - 1）表格内置校验（单元格规则）
 * - 2）本次核销应付金额的累计值必须恒等于实际请款金额
 */
const validateWrOffTable = async (): Promise<boolean> => {
  if (!isNeedProdValUse.value) return true;
  if (!wrOffTable.value?.length) {
    ElMessage.error("请填写产值核销明细");
    return false;
  }
  const errMap = await wrOffTableRef.value?.validate?.(true);
  if (errMap) {
    ElMessage.error("请检查产值核销明细列表");
    return false;
  }

  const totalUsePayAmt = wrOffTable.value
    .reduce(
      (sum: BigNumber, row: any) => sum.plus(toBig(row.costPayAmtUse ?? 0)),
      new BigNumber(0),
    )
    .decimalPlaces(2, BigNumber.ROUND_HALF_UP);
  const actualAmt = toBig(actualReqAmt.value ?? 0).decimalPlaces(2, BigNumber.ROUND_HALF_UP);
  if (!totalUsePayAmt.isEqualTo(actualAmt)) {
    ElMessage.error(`产值核销明细列表本次核销应付金额累计(${totalUsePayAmt})必须等于实际请款金额(${actualAmt})`);
    return false;
  }

  return true;
};

/**
 * 提交前校验（明细类）
 * 1. 公共校验：两种请款类型都要执行（佣金附件、请款明细非空 + 摘要必填）
 * 2. 来票冲账：不产生实际付款，奖罚调整 / 收款账号 / 产值核销卡片均不展示，
 *    只校验「已上传发票」+「发票冲账分摊合计 = 发票总金额」
 * 3. 正常请款：校验扣款明细、请款明细付款方式与金额、付款合计、收款账号附件
 */
const validateDetailTables = async (): Promise<boolean> => {
  // ========== 公共校验 ==========
  // 渠道类合同：佣金明细表附件必填
  if (!validateBrokAnnex()) return false;

  // 请款明细非空，且每行摘要必填（两种模式都要求）
  if (payWayTable.value.length === 0) {
    ElMessage.error("请至少添加一种请款明细");
    return false;
  }
  for (const row of payWayTable.value) {
    if (!row.payDesc) {
      ElMessage.error("请款明细摘要必填");
      return false;
    }
  }

  if (isOffsetByInvoice.value) {
    // ========== 来票冲账 ==========
    // 发票必传，且发票冲账明细必须把发票总金额分摊完（合计 = 发票总金额）
    if (invoiceMTable.value.length === 0) {
      ElMessage.error("请上传发票！");
      return false;
    }
    // 发票冲账明细校验
    const invcSplitValid = await invcSplitRef.value?.validate();
    if (!invcSplitValid) return false;
  } else {
    // ========== 正常请款 ==========
    // 1. 扣款明细：已填写的行必须完整
    for (const row of dedTable.value) {
      const isEmpty = !row.dedName && !row.dedTypeId && !row.dedThisAmt;
      if (isEmpty) {
        ElMessage.error("奖罚调整存在未填写的行，请填写完整或删除");
        return false;
      }
    }

    // 2. 请款明细：每行必须填写付款方式与付款金额，抵房金额不得大于付款金额
    for (const row of payWayTable.value) {
      if (!row.payWayId || row.payAmt === undefined || row.payAmt === null || row.payAmt === 0) {
        ElMessage.error("请款明细：每一行必须填写 付款方式 与 付款金额");
        return false;
      }
      if (row.payWayId === 2066 && toBig(row.payAmt ?? 0).isLessThan(toBig(row.dedRoomAmt ?? 0))) {
        ElMessage.error("请款明细：抵房金额不能大于付款金额！");
        return false;
      }
      // row.payDesc = formData.value.conName + formData.value.belongMonth + getOptionsLabelById(payWayOptions.value, formData.value.payTypeId);
      // 银行信息随主表回填到明细，供提交使用
      row.bankName = formData.value.bankName;
      row.accountName = formData.value.accountName;
      row.bankAccount = formData.value.bankAccount;
    }

    // 3. 付款合计必须等于实际请款金额
    const totalPay = toBig(totalPayAmt.value);
    const actualAmt = toBig(actualReqAmt.value);
    if (!totalPay.isEqualTo(actualAmt)) {
      ElMessage.error(
        `请款明细金额合计（${totalPay.decimalPlaces(2).toString()}）必须等于实际请款金额（${actualAmt.decimalPlaces(2).toString()}）`,
      );
      return false;
    }

    // 4. 修改收款账号为“是”时，账户信息与凭证附件必填
    if (formData.value.isModifyAcc === true) {
      if (
        !formData.value.bankName ||
        !formData.value.accountName ||
        !formData.value.bankAccount ||
        bankFileList.value.length === 0
      ) {
        ElMessage.error("修改收款账号为“是”时，收款开户行、账户名、收款账号、修改凭证附件均为必填");
        return false;
      }
    }

    // 校验产值核销明细表（报产值类合同、非来票冲账时生效）
    if (!(await validateWrOffTable())) return false;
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

// 归档（测试环境超管专用）
const { handleArchiving } = useBillArchive({
  bizItemCode: formType.CON_PAY,
  billData,
  formData,
  isAdd,
  onSuccess: loadDetail,
});

const buildSubmitParams = () => {
  // 非建安类时，隐藏的 5 个字段提交置 0，避免带脏数据入库
  const jianAn = conTypeIsJianAn.value === true;
  const sumChangeAmt = jianAn ? formData.value.sumChangeAmt : 0;
  const preSettleAmt = jianAn ? formData.value.preSettleAmt : 0;
  const sumProdVal = jianAn ? formData.value.sumProdVal : 0;
  const sumPayAmt = jianAn ? formData.value.sumPayAmt : 0;
  const payOutRate = jianAn ? formData.value.payOutRate : 0;
  const paidOutRate = jianAn ? formData.value.paidOutRate : 0;
  return {
    bill: {
      ...billData.value,
      id: billData.value.id || undefined,
      bizTitle: formData.value.bizTitle,
      bizItemCode: formType.CON_PAY,
      segId: formData.value.segId,
      segName: formData.value.segName,
      segNo: formData.value.segNo,
      projId: formData.value.projId,
      compId: formData.value.compId,
      compName: formData.value.compName,
      flowId: formData.value.flowId,
      conId: formData.value.conId,
      bizNo: formData.value.bizNo,
    },
    payment: {
      id: formData.value.id,
      conBillId: formData.value.conBillId,
      conId: formData.value.conId,
      signAmt: formData.value.signAmt,
      addAmt: formData.value.addAmt,
      sumChangeAmt: sumChangeAmt,
      preSettleAmt: preSettleAmt,
      sumProdVal: sumProdVal,
      sumPayAmt: sumPayAmt,
      sumAppyAmt: formData.value.sumAppyAmt,
      sumDedAmt: formData.value.sumDedAmt,
      sumPaidAmt: formData.value.sumPaidAmt,
      sumOwedAmt: formData.value.sumOwedAmt,
      payOutRate: payOutRate,
      paidPayRate: formData.value.paidPayRate,
      paidOutRate: paidOutRate,
      reqType: formData.value.reqType,
      finaTypeId: formData.value.finaTypeId,
      isRise: formData.value.isRise,
      leavePayAmt: formData.value.leavePayAmt,
      reqAmt: isOffsetByInvoice.value ? 0 : formData.value.reqAmt,
      perfBondAmt: formData.value.perfBondAmt,
      changeAmt: dedSumData.value.totalAmt,
      factReqAmt: actualReqAmt.value,
      reqDesc: formData.value.reqDesc,
      invRecAmt: toBig(formData.value.sumAppyAmt ?? 0).plus(toBig(formData.value.reqAmt ?? 0))
        .decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber(),
      invRcvdAmt: formData.value.invRcvdAmt ?? 0,
      invOweAmt: toBig(formData.value.sumAppyAmt ?? 0)
        .plus(toBig(formData.value.reqAmt ?? 0))
        .minus(toBig(formData.value.invRcvdAmt ?? 0))
        .minus(toBig(invcSumData.value.totalAmt ?? 0))
        .decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber(),
      isModifyAcc: formData.value.isModifyAcc,
      bankName: formData.value.bankName,
      accountName: formData.value.accountName,
      bankAccount: formData.value.bankAccount,
      modifyAccAnnex: bankFileList.value[0]?.id,
      status: formData.value.status,
      payRule: formData.value.payRule,
      belongMonth: formData.value.belongMonth,
      payTypeId: formData.value.payTypeId,
      conStatus: formData.value.conStatus,
      isLastRec: formData.value.isLastPay,
      unlockAmt: formData.value.unlockAmt,
      payTypeIsCtrl: formData.value.payTypeIsCtrl,
      settledAmt: formData.value.settledAmt,
    },
    billDeds: !isOffsetByInvoice.value ? dedTable.value : [],
    invoiceMs: invoiceMTable.value,
    payWays: payWayTable.value || [],
    // 产值核销明细：仅「报产值类合同 + 非来票冲账 + 款项类型为进度款/验收款」时提交；
    pvUseList: isNeedProdValUse.value ? wrOffTable.value : [],
    // 发票冲账明细（来票冲账时的发票总金额分摊明细，非来票冲账传空数组）
    invcSplits: isOffsetByInvoice.value ? invcSplitRef.value?.getSaveData() || [] : [],
    annexList: baseFileList.value || [],
    // 佣金明细表附件：仅渠道类合同传递，非渠道类传空数组
    annexBrokList: conTypeIsChannel.value ? (annexBrokFileList.value || []) : [],
  };
};

const handleSave = async () => {
  if (submitLoading.value) return;
  try {
    await formRef.value.validateField(["bizTitle", "projId", "conId", "belongMonth", "finaTypeId", "payTypeId", "isLastPay"]);
    if (canApplySettle.value === false && (formData.value.payTypeId === 2064 || formData.value.payTypeId === 2065)) {
      ElMessage.error("该合同尚未结算，不可请结算款和质保金！");
      return;
    }
    // 先校验所有请款明细的摘要必填（无论哪种模式）
    if (payWayTable.value.length === 0) {
      ElMessage.error("请至少添加一种请款明细");
      return false;
    }
    // 先校验所有请款明细的摘要必填（无论哪种模式）
    if (payWayTable.value.length) {
      for (const row of payWayTable.value) {
        if (!row.payDesc) {
          ElMessage.error("请款明细摘要必填");
          return false;
        }
      }
    }
    if (isOffsetByInvoice.value && invoiceMTable.value.length === 0) {
      ElMessage.error("请上传发票！");
      return false;
    }
    if (isOffsetByInvoice.value) {
      // 校验发票冲账明细：必须分摊发票总金额，且分摊金额合计必须等于发票总金额
      const invcSplitValid = await invcSplitRef.value?.validate();
      if (!invcSplitValid) {
        return false;
      }
    }
    // 校验产值核销明细表（报产值类合同、非来票冲账时生效）
    if (!(await validateWrOffTable())) return false;

    // 渠道类合同：佣金明细表附件必填
    if (!validateBrokAnnex()) return false;
    submitLoading.value = true;

    const params = buildSubmitParams();
    console.log("params", params);
    const res = await paymentRequestApi.editPay(params);
    if (res.code === 200 && res.data) {
      formData.value.id = res.data;
      paymentId.value = formData.value.id;
      ElMessage.success("保存成功");
      await loadDetail();
    }
  } catch (error) {
    focusFirstError(error as Record<string, any>);
  } finally {
    submitLoading.value = false;
  }
};

const handleSubmit = async () => {
  if (submitLoading.value) return;
  try {
    submitLoading.value = true;
    // 先更新主合同相关信息
    await getConMainData(formData.value.conId);
    await getConSumData(formData.value.conId);
    
    await formRef.value.validate();
    if (canApplySettle.value === false && (formData.value.payTypeId === 2064 || formData.value.payTypeId === 2065)) {
      ElMessage.error("该合同尚未结算，不可请结算款和质保金！");
      return;
    }

    if (needForceRise.value && !formData.value.isRise) {
      // 预付款不占产值时累计请款不含预付款，提示与 needForceRise 口径保持一致
      ElMessage.error(
        isYfkCostProdVal.value
          ? "建安类合同：请款总金额与累计已请款之和已超过已解锁应付总额，必须将【是否提高支付比例】设为'是'！"
          : "建安类合同：请款总金额与累计已请款(不含预付款)之和已超过已解锁应付总额，必须将【是否提高支付比例】设为'是'！",
      );
      return;
    }
    const tableValid = await validateDetailTables();
    if (!tableValid) {
      submitLoading.value = false;
      return;
    }

    if (!isOffsetByInvoice.value && formData.value.isModifyAcc && bankFileList.value.length === 0) {
      ElMessage.error("请上传修改收款银行账号的相关凭证附件！");
      return;
    }

    const params = buildSubmitParams();
    console.log("params", params);
    if (skipOaSubmit.value) {
      const saveRes = await paymentRequestApi.editPay(params);
      if (saveRes.code === 200 && saveRes.data) {
        formData.value.id = saveRes.data;
        paymentId.value = formData.value.id;
        ElMessage.success("保存成功（测试环境不提交OA）");
        await loadDetail();
      }
      return;
    }
    const res = await paymentRequestApi.submitPay(params);
    if (res.code === 200) {
      ElMessage.success("提交成功,已发起审批！");
      await openApproval(res.data, { delay: 800, rethrow: true });
      goBack();
    }
  } catch (error) {
    focusFirstError(error as Record<string, any>);
  } finally {
    submitLoading.value = false;
  }
};

const handleCancel = async () => {
  await confirmAction({
    message: "确定要作废吗？",
    successMessage: "作废成功",
    errorMessage: false,
    action: () => paymentRequestApi.voidPay({ id: formData.value.id }),
    onSuccess: () => {
      goBack();
    },
    onException: (error) => console.error("作废失败:", error),
  });
};

const handleDelete = async () => {
  await confirmAction({
    message: "确定要删除吗？",
    successMessage: "删除成功",
    errorMessage: false,
    action: () => paymentRequestApi.delPay({ id: formData.value.id }),
    onSuccess: () => {
      goBack();
    },
    onException: (error) => console.error("删除失败:", error),
  });
};

const handleViewProcess = async () => {
  if (!flowListData.value?.wfFlowId) {
    ElMessage.warning("暂无流程信息");
    return;
  }
  await openApproval(flowListData.value.wfFlowId, {
    errorLabel: "查看流程失败",
  });
};

// ============================================================
// 监听器
// ============================================================
// 监听 conId、payTypeId 变化 → 查合同款项信息
watch(
  () => [formData.value.conId, formData.value.payTypeId],
  ([newConId, newPayTypeId], [oldConId, oldPayTypeId]) => {
    if (isReadonly.value) return;
    if (oldConId == null && oldPayTypeId == null) return;
    if (
      newConId != null &&
      newPayTypeId != null &&
      (newConId !== oldConId || newPayTypeId !== oldPayTypeId)
    ) {
      getConPayType();
    }
  },
);

// 强制提高支付比例
watch(needForceRise, () => {
  if (isReadonly.value) return;
  if (needForceRise.value && !formData.value.isRise) {
    formData.value.isRise = true;
  }
});

// 监听变化自动计算（已锁/欠款/比率等）
watch(
  () => [
    formData.value.reqAmt,
    formData.value.perfBondAmt,
    formData.value.changeAmt,
  ],
  () => calcFields(),
);
watch(
  () => [
    formData.value.sumPayAmt,
    formData.value.sumPaidAmt,
    formData.value.sumProdVal,
    formData.value.invRecAmt,
    formData.value.invRcvdAmt,
  ],
  () => calcFields(),
);

// 实际请款金额变化：同步展示字段；请款明细仅一行时联动其付款金额
watch(actualReqAmt, (val) => {
  if (isReadonly.value) return;
  if (!isDetail.value) {
    formData.value.factReqAmt = val;
  }
  if (payWayTable.value.length === 1) {
    payWayTable.value[0].payAmt = val;
  }
});

// 修改收款账号切换为“否”时，回填合同收款信息
watch(
  () => formData.value.isModifyAcc,
  (val) => {
    if (isReadonly.value) return;
    if (val !== true) {
      getConDefaultBank();
      formData.value.modifyAccAnnex = undefined;
    }
  },
);

// 建安标记 / 费用类型选项变化后，若当前已选费用类型不在允许范围内则清空
watch([() => conTypeIsJianAn.value, filteredFeeTypeOptions], () => {
  if (isReadonly.value) return;
  const id = formData.value.finaTypeId;
  if (id == null) return;
  const allowIds = collectFeeTypeIds(filteredFeeTypeOptions.value || []);
  if (allowIds && allowIds.length > 0 && !allowIds.includes(id)) {
    formData.value.finaTypeId = null;
  }
});

// 切换请款类型时，清除残留的校验红字
watch(
  () => formData.value.reqType,
  async () => {
    if (isReadonly.value) return;
    await nextTick();
    formRef.value?.clearValidate();
  },
);

// ============================================================
// 初始化 / 生命周期
// ============================================================
const initData = async () => {
  loadingForm.value = true;
  try {
    await initDictData();
    await getProjectOptions();
    await getConTypeList();
    if (props.mode === "add") {
      await createBillNo();
      if (conId.value) {
        await getConMainData(conId.value);
        await getConSumData(conId.value);
        await getConDefaultBank();
      }
      if (payWayTable.value.length === 0) {
        addPayWay();
      }
    } else if ((props.mode === "edit" || props.mode === "detail") && props.paymentId) {
      await loadDetail();
    }
  } finally {
    loadingForm.value = false;
  }
};

onMounted(() => {
  initData();
});
</script>

<style scoped lang="scss">
@use "mixins" as *;

.payment-application-form {
  height: 100%;
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
  border-radius: 8px;
  overflow: hidden;
}

/* ============ 表单滚动区 ============ */
.form-scroll-area {
  @include form-scroll-area;
  padding: 16px 15px;
}

.adapt-form {
  width: 100%;
  margin: 0 auto;

  :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  :deep(.el-form-item__label) {
    font-size: 13px;
    color: #4e5969;
    line-height: 32px;
    padding-right: 12px;
  }

  :deep(.el-input__wrapper),
  :deep(.el-textarea__inner),
  :deep(.el-select__wrapper) {
    border-radius: 4px;
    transition: all 0.2s;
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

/* 产值核销明细：按钮居右 */
.wr-off-toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 8px;
}

.actionBar-buttons {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.actions-btn {
  height: 28px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
}

.deduction-summary {
  padding: 10px 15px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  background: #f5f7fa;
  border-radius: 4px;

  span {
    color: #f56c6c;
    font-size: 18px;
  }
}

.pay-summary {
  padding: 10px 15px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  background: #f5f7fa;
  border-radius: 4px;
  margin-top: 10px;

  span {
    color: #f56c6c;
    font-size: 18px;
  }

  .pay-error {
    color: #f56c6c;
    font-size: 14px;
    font-weight: normal;
  }

  .pay-success {
    color: #67c23a;
    font-size: 14px;
    font-weight: normal;
  }
}

.annex-cell {
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 滚动条美化 */
.form-scroll-area::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.form-scroll-area::-webkit-scrollbar-thumb {
  background: #c0c4cc;
  border-radius: 4px;
}

.form-scroll-area::-webkit-scrollbar-thumb:hover {
  background: #909399;
}

.form-scroll-area::-webkit-scrollbar-track {
  background: transparent;
}
</style>
