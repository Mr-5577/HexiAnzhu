<!-- 票据查验详情 弹窗 -->
<template>
  <base-modal v-model="dialogVisible" :title="'票据查验详情'" width="1100px" :showConfirmButton="false"
    :showCancelButton="false" @close="handleClose">
    <div v-loading="loading" :element-loading-text="'发票查验中...'" class="inspect-wrapper">

      <!-- ================= 头部：基础信息与原件 ================= -->
      <div class="header-section">
        <!-- 左侧：PDF/图片 预览区 -->
        <div class="preview-box" @click="handlePreviewFile">
          <!-- <el-image v-if="picture" :src="picture" fit="cover" class="preview-img">
            <template #error>
              <div class="pdf-placeholder">
                <el-icon size="32" color="#f56c6c">
                  <Document />
                </el-icon>
                <span>PDF</span>
              </div>
            </template>
</el-image>
<div v-else class="pdf-placeholder">
  <el-icon size="32" color="#f56c6c">
    <Document />
  </el-icon>
  <span>PDF</span>
</div> -->
          <div class="pdf-placeholder">
            <el-icon size="32" color="#f56c6c">
              <Document />
            </el-icon>
            <span>PDF</span>
          </div>
        </div>

        <!-- 右侧：查验状态信息 -->
        <div class="header-info">
          <div class="info-row">
            <span class="label">票据类型：</span>
            <span class="value">{{ finalData?.InvoiceCategoryName || '--' }}</span>
          </div>
          <div class="info-row">
            <span class="label">查验结果：</span>
            <span class="value" :class="validateClass">{{ finalData?.InvoiceValidateName || '--' }}</span>
          </div>
          <div class="info-row">
            <span class="label">结果描述：</span>
            <span class="value">{{ finalData?.ValidateMsg || finalData?.ValidateMessage || '--' }}</span>
          </div>
          <div class="info-row">
            <span class="label">人工核验：</span>
            <el-link type="primary" href="https://inv-veri.chinatax.gov.cn/" target="_blank" underline="never">
              国家税务总局全国增值税发票查验平台
            </el-link>
          </div>
        </div>
      </div>

      <!-- ================= 下部：双栏对比面板 ================= -->
      <div class="compare-section">
        <!-- 左侧：OCR结果 -->
        <div class="panel">
          <div class="panel-title">OCR结果</div>

          <div class="panel-grid">
            <div class="col">
              <div class="item">
                <span class="label">发票代码</span>
                <span class="value">{{ ocrInfo.invoiceCode }}</span>
              </div>
              <div class="item">
                <span class="label">发票号码</span>
                <span class="value">{{ ocrInfo.invoiceNumber }}</span>
              </div>
              <div class="item">
                <span class="label">开票日期</span>
                <span class="value">{{ ocrInfo.invoiceDate }}</span>
              </div>
              <div class="item">
                <span class="label">校验码</span>
                <span class="value">{{ ocrInfo.checkCode }}</span>
              </div>
            </div>
            <div class="col">
              <div class="item">
                <span class="label">发票金额</span>
                <span class="value">{{ ocrInfo.amount }}</span>
              </div>
              <div class="item">
                <span class="label">大写金额</span>
                <span class="value">{{ ocrInfo.amountCn }}</span>
              </div>
              <div class="item">
                <span class="label">发票税额</span>
                <span class="value">{{ ocrInfo.taxPrice }}</span>
              </div>
              <div class="item">
                <span class="label">不含税金额</span>
                <span class="value">{{ ocrInfo.totalPrice }}</span>
              </div>
            </div>
          </div>

          <div class="panel-list">
            <div class="item">
              <span class="label">受票方名称</span>
              <span class="value">{{ ocrInfo.buyerCompany }}</span>
            </div>
            <div class="item">
              <span class="label">受票方税号</span>
              <span class="value">{{ ocrInfo.buyerTaxCode }}</span>
            </div>
            <div class="item">
              <span class="label">受票方地址、电话</span>
              <span class="value">{{ ocrInfo.buyerContact }}</span>
            </div>
            <div class="item">
              <span class="label">受票方开户行、账号</span>
              <span class="value">{{ ocrInfo.buyerBankAccount }}</span>
            </div>
          </div>

          <div class="panel-list">
            <div class="item">
              <span class="label">销售方名称</span>
              <span class="value">{{ ocrInfo.sellerCompany }}</span>
            </div>
            <div class="item">
              <span class="label">销售方税号</span>
              <span class="value">{{ ocrInfo.sellerTaxCode }}</span>
            </div>
            <div class="item">
              <span class="label">销售方地址、电话</span>
              <span class="value">{{ ocrInfo.sellerContact }}</span>
            </div>
            <div class="item">
              <span class="label">销售方开户行、账号</span>
              <span class="value">{{ ocrInfo.sellerBankAccount }}</span>
            </div>
          </div>
        </div>

        <!-- 右侧：查验结果 -->
        <div class="panel">
          <div class="panel-title">查验结果</div>
          <div class="panel-grid">
            <div class="col">
              <div class="item">
                <span class="label">发票代码</span>
                <span class="value">{{ checkInfo.invoiceCode }}</span>
              </div>
              <div class="item">
                <span class="label">发票号码</span>
                <span class="value">{{ checkInfo.invoiceNumber }}</span>
              </div>
              <div class="item">
                <span class="label">开票日期</span>
                <span class="value">{{ checkInfo.invoiceDate }}</span>
              </div>
              <div class="item">
                <span class="label">校验码</span>
                <span class="value">{{ checkInfo.checkCode }}</span>
              </div>
            </div>
            <div class="col">
              <div class="item">
                <span class="label">发票金额</span>
                <span class="value">{{ checkInfo.amount }}</span>
              </div>
              <div class="item">
                <span class="label">大写金额</span>
                <span class="value">{{ checkInfo.amountCn }}</span>
              </div>
              <div class="item">
                <span class="label">发票税额</span>
                <span class="value">{{ checkInfo.taxPrice }}</span>
              </div>
              <div class="item">
                <span class="label">不含税金额</span>
                <span class="value">{{ checkInfo.totalPrice }}</span>
              </div>
            </div>
          </div>

          <div class="panel-list">
            <div class="item">
              <span class="label">受票方名称</span>
              <span class="value">{{ checkInfo.buyerCompany }}</span>
            </div>
            <div class="item">
              <span class="label">受票方税号</span>
              <span class="value">{{ checkInfo.buyerTaxCode }}</span>
            </div>
            <div class="item">
              <span class="label">受票方地址、电话</span>
              <span class="value">{{ checkInfo.buyerContact }}</span>
            </div>
            <div class="item">
              <span class="label">受票方开户行、账号</span>
              <span class="value">{{ checkInfo.buyerBankAccount }}</span>
            </div>
          </div>

          <div class="panel-list">
            <div class="item">
              <span class="label">销售方名称</span>
              <span class="value">{{ checkInfo.sellerCompany }}</span>
            </div>
            <div class="item">
              <span class="label">销售方税号</span>
              <span class="value">{{ checkInfo.sellerTaxCode }}</span>
            </div>
            <div class="item">
              <span class="label">销售方地址、电话</span>
              <span class="value">{{ checkInfo.sellerContact }}</span>
            </div>
            <div class="item">
              <span class="label">销售方开户行、账号</span>
              <span class="value">{{ checkInfo.sellerBankAccount }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </base-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { ElMessage } from "element-plus";
import { Document } from "@element-plus/icons-vue";
import { commonApi } from "@/api/cost/common-api";

interface Props {
  modelValue: boolean;
  annexId?: number | undefined;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  annexId: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  success: [];
}>();

// ✅ 双向绑定
const dialogVisible = computed({
  get: () => props.modelValue,
  set: (v) => emit("update:modelValue", v),
});

const loading = ref(false);
// 查验接口原始返回
const invcData = ref<any>(null);

// ----------------- 数据提取与映射 -----------------
const finalData = computed(() => invcData.value?.finalData || {});
const recognizeData = computed(() => invcData.value?.recognizeData || {});

// 图片和 PDF 地址
const picture = computed(() => recognizeData.value?.Picture || "");
const fileUrl = computed(() => recognizeData.value?.FileUrl || "");

// 查验结果颜色控制
const validateClass = computed(() => {
  const valid = finalData.value?.InvoiceValidate;
  return valid === 1 ? "text-success" : "text-danger";
});

// 统一的字段格式化工具
const formatData = (data: any) => {
  if (!data) return {};
  return {
    invoiceCode: data.InvoiceCode || "",
    invoiceNumber: data.InvoiceNumber || "",
    invoiceDate: data.InvoiceDate ? String(data.InvoiceDate).slice(0, 10) : "",
    checkCode: data.InvoiceCheckCode || "",
    amount: data.Amount != null ? Number(data.Amount).toFixed(2) : "",
    amountCn: data.AmountCn || "", // 假数据里暂无大写金额，留空
    taxPrice: data.TotalTaxPrice != null ? Number(data.TotalTaxPrice).toFixed(2) : "",
    totalPrice: data.TotalPrice != null ? Number(data.TotalPrice).toFixed(2) : "",

    buyerCompany: data.BuyerCompany || "",
    buyerTaxCode: data.BuyerTaxCode || "",
    buyerContact: [data.BuyerContact, data.BuyerAddress].filter(Boolean).join(" "),
    buyerBankAccount: [data.BuyerBankName, data.BuyerBankingAccount || data.BuyerBankAccount].filter(Boolean).join(" "),

    // 销售方名称用 InvoiceCompany, 税号用 TaxpayerCode
    sellerCompany: data.InvoiceCompany || "",
    sellerTaxCode: data.TaxpayerCode || "",
    sellerContact: [data.SellerAddress, data.SellerTelephone].filter(Boolean).join(" "),
    sellerBankAccount: [data.SellerBankName, data.SellerBankingAccount].filter(Boolean).join(" "),
  };
};
// OCR 信息
const ocrInfo = computed(() => formatData(recognizeData.value));
const checkInfo = computed(() => formatData(finalData.value));

// 点击预览原件
const handlePreviewFile = () => {
  if (fileUrl.value) {
    window.open(fileUrl.value, "_blank");
  } else if (picture.value) {
    window.open(picture.value, "_blank");
  } else {
    ElMessage.warning("暂无发票原件");
  }
};

// 查验
const handleInspect = async () => {
  // const info = {
  //   "code": 200,
  //   "message": "success",
  //   "data": {
  //     "finalData": {
  //       "Id": "6aea10db30b14e18a6794a75f82c2b86",
  //       "Amount": 1702.0,
  //       "InvoiceCode": "",
  //       "InvoiceDate": "2026-09-24",
  //       "InvoiceNumber": "26512000004252893946",
  //       "InvoiceValidate": 1,
  //       "InvoiceValidateName": "真发票",
  //       "ValidateMsg": "发票信息与国家税务机关电子信息一致",
  //       "ValidateCode": 0,
  //       "ValidateMessage": "发票信息与国家税务机关电子信息一致",
  //       "Additional": [],
  //       "AvailableAmount": 1702.0,
  //       "BankAccount": "中国银行重庆红旗河沟支行 6217853200013502065",
  //       "BuyerBankAccount": "",
  //       "BuyerCompany": "内江喜顺奥特莱斯商业管理有限公司",
  //       "BuyerContact": "",
  //       "BuyerTaxCode": "91511000MACW46AA1U",
  //       "CADevelopmentFund": 0.0,
  //       "Contact": "四川省内江市东兴区西林街道汉安大道西段889号1栋1单元3楼13号 18883956045",
  //       "Currency": "CNY",
  //       "CurrencyName": "人民币(CNY)",
  //       "DeductibleTaxAmount": 0.0,
  //       "DeductibleTaxRate": 0.0,
  //       "DeductionStatus": 0,
  //       "Drawer": "邱云华",
  //       "FileUrl": "",
  //       "FuelPrice": 0.0,
  //       "FullChargeTypeName": "无费用类型",
  //       "HadDetailedList": false,
  //       "InvoiceCategoryCode": "32",
  //       "InvoiceCategoryName": "电子发票（普通发票）",
  //       "InvoiceComment": "",
  //       "InvoiceCompany": "内江市东兴区郭记香巴渝柴火鸡餐饮店（个体工商户）",
  //       "InvoiceCount": 1,
  //       "InvoiceFileIdentity": 2,
  //       "InvoiceProducts": [
  //         {
  //           "Amount": 1685.15,
  //           "Code": "3070401000000000000",
  //           "MeasureUnit": "",
  //           "Name": "*生产生活服务*餐饮服务",
  //           "Price": 0.0,
  //           "Qty": 0.0,
  //           "SerialNumber": 0,
  //           "SpecModel": "",
  //           "TaxPrice": 16.85,
  //           "TaxPriceText": "16.85",
  //           "TaxRate": 0.01,
  //           "TaxRateText": "1%"
  //         }
  //       ],
  //       "InvoiceProperty": 0,
  //       "InvoicePropertyName": "发票管理",
  //       "InvoiceSource": 0,
  //       "InvoiceStatus": 0,
  //       "InvoiceType": "-1",
  //       "InvoiceTypeName": "",
  //       "InvoiceUniqueId": "c07780829ede3c60b87ab505b93e8f94",
  //       "IsProxy": false,
  //       "Itinerarys": [],
  //       "NoDeductibleCanReissue": false,
  //       "OfdUrl": "",
  //       "Passengers": [],
  //       "Picture": "",
  //       "PostingStatus": 0,
  //       "PostingTime": "0001-01-01 00:00:00",
  //       "PostStatus": 0,
  //       "RecordDate": "0001-01-01 00:00:00",
  //       "ReimburseAmount": 1702.0,
  //       "SellerAddress": "四川省内江市东兴区西林街道汉安大道西段889号1栋1单元3楼13号",
  //       "SellerBankingAccount": "6217853200013502065",
  //       "SellerBankName": "中国银行重庆红旗河沟支行",
  //       "SellerTelephone": "18883956045",
  //       "Status": 0,
  //       "StatusName": "未报销",
  //       "TaxpayerCode": "92511011MADLDR2N5J",
  //       "Taxrate": 0.01,
  //       "TicketPrice": 0.0,
  //       "TotalAmount": 0.0,
  //       "TotalPrice": 1685.15,
  //       "TotalTaxPrice": 16.85,
  //       "UploadTime": "0001-01-01 00:00:00",
  //       "ValidateErrorCode": 0,
  //       "VoucherDate": "0001-01-01 00:00:00"
  //     },
  //     "recognizeData": {
  //       "Id": "31bbbb4bb99545c0abd7aa6aca685b39",
  //       "Amount": 1702.0,
  //       "InvoiceCheckCode": "",
  //       "InvoiceCode": "",
  //       "InvoiceDate": "2026-09-24",
  //       "InvoiceNumber": "26512000004252893946",
  //       "InvoiceValidate": 6,
  //       "InvoiceValidateName": "未查验",
  //       "ValidateMsg": "发票还没查验",
  //       "ValidateCode": -1,
  //       "ValidateMessage": "发票还没查验",
  //       "Additional": [],
  //       "AvailableAmount": 1702.0,
  //       "BankAccount": "",
  //       "BuyContent": "*生产生活服务*餐饮服务",
  //       "BuyerBankAccount": "",
  //       "BuyerBankingAccount": "",
  //       "BuyerBankName": "",
  //       "BuyerCompany": "内江喜顺奥特莱斯商业管理有限公司",
  //       "BuyerContact": "",
  //       "BuyerTaxCode": "91511000MACW46AA1U",
  //       "CADevelopmentFund": 0.0,
  //       "Contact": "",
  //       "Currency": "CNY",
  //       "CurrencyName": "人民币(CNY)",
  //       "DeductibleTaxAmount": 0.0,
  //       "DeductibleTaxRate": 0.0,
  //       "DeductionStatus": 0,
  //       "Drawer": "邱云华",
  //       "FileUrl": "https://mypsb.cn/api/Files/Temp/20261019/Invoices/253/6160360d08244b19b568e95826bce381.pdf",
  //       "FuelPrice": 0.0,
  //       "FullChargeTypeName": "差-餐饮费",
  //       "HadDetailedList": false,
  //       "InvoiceCategoryCode": "32",
  //       "InvoiceCategoryName": "电子发票（普通发票）",
  //       "InvoiceComment": "",
  //       "InvoiceCompany": "内江市东兴区郭记香巴渝柴火鸡餐饮店（个体工商户）",
  //       "InvoiceCount": 1,
  //       "InvoiceFileIdentity": 1,
  //       "InvoiceProducts": [
  //         {
  //           "Amount": 1685.15,
  //           "BrankNumber": "",
  //           "BuildingLocation": "",
  //           "BuildingName": "",
  //           "CarType": "",
  //           "Code": "",
  //           "MeasureUnit": "",
  //           "Name": "*生产生活服务*餐饮服务",
  //           "PassDateEnd": "",
  //           "PassDateStart": "",
  //           "Price": 0.0,
  //           "Qty": 0.0,
  //           "SerialNumber": 0,
  //           "SpecModel": "服务",
  //           "TaxPrice": 16.85,
  //           "TaxPriceText": "16.85",
  //           "TaxRate": 0.01,
  //           "TaxRateText": "1%"
  //         }
  //       ],
  //       "InvoiceProperty": 1,
  //       "InvoicePropertyName": "单位发票",
  //       "InvoiceSource": 0,
  //       "InvoiceStatus": 0,
  //       "InvoiceType": "1",
  //       "InvoiceTypeName": "餐饮费",
  //       "InvoiceUniqueId": "c07780829ede3c60b87ab505b93e8f94",
  //       "IsProxy": false,
  //       "Itinerarys": [],
  //       "NoDeductibleCanReissue": false,
  //       "OfdUrl": "",
  //       "Picture": "https://mypsb.cn/api/Files/Temp/20261019/Invoices/253/6160360d08244b19b568e95826bce381.png",
  //       "PostingStatus": 0,
  //       "PostingTime": "0001-01-01 00:00:00",
  //       "PostStatus": 0,
  //       "RecordDate": "2026-10-19 18:26:05",
  //       "ReimburseAmount": 1702.0,
  //       "Status": 0,
  //       "StatusName": "未报销",
  //       "TaxpayerCode": "92511011MADLDR2N5J",
  //       "Taxrate": 0.01,
  //       "TicketPrice": 0.0,
  //       "TotalAmount": 0.0,
  //       "TotalPrice": 1685.15,
  //       "TotalTaxPrice": 16.85,
  //       "UploadTime": "0001-01-01 00:00:00",
  //       "ValidateErrorCode": -1,
  //       "VoucherDate": "0001-01-01 00:00:00"
  //     },
  //     "checkData": {
  //       "Id": "6aea10db30b14e18a6794a75f82c2b86",
  //       "Amount": 1702.0,
  //       "InvoiceCode": "",
  //       "InvoiceDate": "2026-09-24",
  //       "InvoiceNumber": "26512000004252893946",
  //       "InvoiceValidate": 1,
  //       "InvoiceValidateName": "真发票",
  //       "ValidateMsg": "发票信息与国家税务机关电子信息一致",
  //       "ValidateCode": 0,
  //       "ValidateMessage": "发票信息与国家税务机关电子信息一致",
  //       "Additional": [],
  //       "AvailableAmount": 1702.0,
  //       "BankAccount": "中国银行重庆红旗河沟支行 6217853200013502065",
  //       "BuyerBankAccount": "",
  //       "BuyerCompany": "内江喜顺奥特莱斯商业管理有限公司",
  //       "BuyerContact": "",
  //       "BuyerTaxCode": "91511000MACW46AA1U",
  //       "CADevelopmentFund": 0.0,
  //       "Contact": "四川省内江市东兴区西林街道汉安大道西段889号1栋1单元3楼13号 18883956045",
  //       "Currency": "CNY",
  //       "CurrencyName": "人民币(CNY)",
  //       "DeductibleTaxAmount": 0.0,
  //       "DeductibleTaxRate": 0.0,
  //       "DeductionStatus": 0,
  //       "Drawer": "邱云华",
  //       "FileUrl": "",
  //       "FuelPrice": 0.0,
  //       "FullChargeTypeName": "无费用类型",
  //       "HadDetailedList": false,
  //       "InvoiceCategoryCode": "32",
  //       "InvoiceCategoryName": "电子发票（普通发票）",
  //       "InvoiceComment": "",
  //       "InvoiceCompany": "内江市东兴区郭记香巴渝柴火鸡餐饮店（个体工商户）",
  //       "InvoiceCount": 1,
  //       "InvoiceFileIdentity": 2,
  //       "InvoiceProducts": [
  //         {
  //           "Amount": 1685.15,
  //           "Code": "3070401000000000000",
  //           "MeasureUnit": "",
  //           "Name": "*生产生活服务*餐饮服务",
  //           "Price": 0.0,
  //           "Qty": 0.0,
  //           "SerialNumber": 0,
  //           "SpecModel": "",
  //           "TaxPrice": 16.85,
  //           "TaxPriceText": "16.85",
  //           "TaxRate": 0.01,
  //           "TaxRateText": "1%"
  //         }
  //       ],
  //       "InvoiceProperty": 0,
  //       "InvoicePropertyName": "发票管理",
  //       "InvoiceSource": 0,
  //       "InvoiceStatus": 0,
  //       "InvoiceType": "-1",
  //       "InvoiceTypeName": "",
  //       "InvoiceUniqueId": "c07780829ede3c60b87ab505b93e8f94",
  //       "IsProxy": false,
  //       "Itinerarys": [],
  //       "NoDeductibleCanReissue": false,
  //       "OfdUrl": "",
  //       "Passengers": [],
  //       "Picture": "",
  //       "PostingStatus": 0,
  //       "PostingTime": "0001-01-01 00:00:00",
  //       "PostStatus": 0,
  //       "RecordDate": "0001-01-01 00:00:00",
  //       "ReimburseAmount": 1702.0,
  //       "SellerAddress": "四川省内江市东兴区西林街道汉安大道西段889号1栋1单元3楼13号",
  //       "SellerBankingAccount": "6217853200013502065",
  //       "SellerBankName": "中国银行重庆红旗河沟支行",
  //       "SellerTelephone": "18883956045",
  //       "Status": 0,
  //       "StatusName": "未报销",
  //       "TaxpayerCode": "92511011MADLDR2N5J",
  //       "Taxrate": 0.01,
  //       "TicketPrice": 0.0,
  //       "TotalAmount": 0.0,
  //       "TotalPrice": 1685.15,
  //       "TotalTaxPrice": 16.85,
  //       "UploadTime": "0001-01-01 00:00:00",
  //       "ValidateErrorCode": 0,
  //       "VoucherDate": "0001-01-01 00:00:00"
  //     },
  //     "isRepeat": true
  //   }
  // };
  // invcData.value = info.data
  // return
  if (!props.annexId) {
    ElMessage.warning("暂无发票！");
    return;
  }
  try {
    loading.value = true;
    const result = await commonApi.recognizeAndCheckInvoice({ annexId: props.annexId });
    if (result.code === 200 && result.data) {
      invcData.value = result.data;
      emit("success");
    } else {
      ElMessage.warning(result.message || "查验失败");
    }
  } catch (e) {
    console.error("查验失败", e);
    ElMessage.error("查验异常，请稍后重试");
  } finally {
    loading.value = false;
  }
};

// 关闭弹窗
const handleClose = () => {
  dialogVisible.value = false;
};

// 监听显示状态
watch(
  () => [props.modelValue, props.annexId] as const,
  ([val], old) => {
    if (!val) return;
    const [oldVal, oldAnnexId] = old ?? [false, undefined];
    if (!oldVal || oldAnnexId !== props.annexId) {
      handleInspect();
    }
  },
  { immediate: true },
);
</script>

<style lang="scss" scoped>
.inspect-wrapper {
  max-height: 75vh;
  overflow-y: auto;
  padding-right: 8px;
  box-sizing: border-box;
}

/* ============ 头部：基础信息 ============ */
.header-section {
  display: flex;
  gap: 24px;
  padding-bottom: 20px;
  border-bottom: 1px solid #ebeef5;
  margin-bottom: 20px;

  .preview-box {
    width: 90px;
    height: 110px;
    flex-shrink: 0;
    border-radius: 8px;
    background: #f5f7fa;
    border: 1px solid #e4e7ed;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    overflow: hidden;
    transition: all 0.2s;

    &:hover {
      border-color: #409eff;
      box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
    }

    .preview-img {
      width: 100%;
      height: 100%;
    }

    .pdf-placeholder {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      color: #909399;
      font-size: 14px;
      font-weight: 600;
    }
  }

  .header-info {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 12px;
    font-size: 14px;

    .info-row {
      display: flex;
      align-items: center;

      .label {
        color: #303133;
        font-weight: 600;
        width: 80px;
      }

      .value {
        color: #606266;

        &.text-success {
          color: #67c23a; // 合格发票
          font-weight: 600;
        }

        &.text-danger {
          color: #f56c6c;
        }
      }
    }
  }
}

/* ============ 下部：对比面板 ============ */
.compare-section {
  display: flex;
  gap: 20px;

  .panel {
    flex: 1;
    background: #f7f8fa;
    border-radius: 8px;
    padding: 16px;
    min-width: 0;

    .panel-title {
      font-size: 15px;
      font-weight: 600;
      color: #303133;
      margin-bottom: 16px;
    }

    .panel-grid {
      display: flex;
      gap: 20px;
      margin-bottom: 20px;

      .col {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
    }

    .panel-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 20px;

      &:last-child {
        margin-bottom: 0;
      }
    }

    .item {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      font-size: 13px;
      line-height: 1.4;

      .label {
        color: #909399;
        flex-shrink: 0;
      }

      .value {
        flex: 1;
        color: #303133;
        word-break: break-all;
        padding-left: 10px;
      }
    }
  }
}

/* 针对 OCR 面板：稍微置灰 */
.panel:first-child .value {
  color: #606266;
}
</style>