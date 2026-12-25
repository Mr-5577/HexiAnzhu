import { formatNumberDisplay } from "@/utils/common";

// 定义通用类型
type NumStr = number | string | null | undefined;

// 房间台账表-表头
export const roomLedgerColumns = [
  { prop: "projName", label: "项目", width: 220, fixed: "left" },
  { prop: "roomNum", label: "房号", width: 110 },
  { prop: "buildBatch", label: "楼栋分期", width: 90 },
  { prop: "forecastArea", label: "预测面积", width: 90 },
  { prop: "buildArea", label: "建筑面积", width: 90 },
  { prop: "bigProductTypeName", label: "业态", width: 70 },
  { prop: "smallProductTypeName", label: "二级业态", width: 120 },
  { prop: "saleStatusDesc", label: "状态", width: 80 },
  { prop: "payWayName", label: "付款方式", width: 90 },
  {
    prop: "listedPrice",
    label: "挂牌单价",
    width: 100,
    formatter: ({ listedPrice }: { listedPrice: NumStr }) =>
      formatNumberDisplay(listedPrice),
  },
  {
    prop: "listedMoney",
    label: "挂牌总价",
    width: 100,
    formatter: ({ listedMoney }: { listedMoney: NumStr }) =>
      formatNumberDisplay(listedMoney),
  },
  {
    prop: "price",
    label: "按揭单价",
    width: 100,
    formatter: ({ price }: { price: NumStr }) => formatNumberDisplay(price),
  },
  {
    prop: "floorMoney",
    label: "按揭底价",
    width: 100,
    formatter: ({ floorMoney }: { floorMoney: NumStr }) =>
      formatNumberDisplay(floorMoney),
  },
  {
    prop: "priceOffer",
    label: "全款单价",
    width: 100,
    formatter: ({ priceOffer }: { priceOffer: NumStr }) =>
      formatNumberDisplay(priceOffer),
  },
  {
    prop: "floorMoneyOffer",
    label: "全款底价",
    width: 100,
    formatter: ({ floorMoneyOffer }: { floorMoneyOffer: NumStr }) =>
      formatNumberDisplay(floorMoneyOffer),
  },
  { prop: "orderFloorMoney", label: "成交时系统底价", width: 140 },
  { prop: "saleDate", label: "认购日期", width: 120 },
  { prop: "asstDate", label: "成交日期", width: 120 },
  { prop: "signDate", label: "签约日期", width: 120 },
  { prop: "netDate", label: "网签日期", width: 120 },
  {
    prop: "saleMoney",
    label: "销售总价",
    width: 100,
    formatter: ({ saleMoney }: { saleMoney: NumStr }) =>
      formatNumberDisplay(saleMoney),
  },
  {
    prop: "unitPrice",
    label: "销售单价",
    width: 90,
    formatter: ({ unitPrice }: { unitPrice: NumStr }) =>
      formatNumberDisplay(unitPrice),
  },
  {
    prop: "surveyMoney",
    label: "实测总价",
    width: 100,
    formatter: ({ surveyMoney }: { surveyMoney: NumStr }) =>
      formatNumberDisplay(surveyMoney),
  },
  { prop: "custName", label: "客户姓名", width: 100 },
  { prop: "custTel", label: "联系电话", width: 120 },
  { prop: "custTels", label: "备用联系", width: 120 },
  {
    prop: "receivedMoney",
    label: "应收金额",
    width: 90,
    formatter: ({ receivedMoney }: { receivedMoney: NumStr }) =>
      formatNumberDisplay(receivedMoney),
  },
  {
    prop: "outstdMoney",
    label: "已收金额",
    width: 90,
    formatter: ({ outstdMoney }: { outstdMoney: NumStr }) =>
      formatNumberDisplay(outstdMoney),
  },
  {
    prop: "loanPayMoney",
    label: "银行放款",
    width: 100,
    formatter: ({ loanPayMoney }: { loanPayMoney: NumStr }) =>
      formatNumberDisplay(loanPayMoney),
  },
  { prop: "loanPayDate", label: "放款日期", width: 120 },
  {
    prop: "refundMoney",
    label: "退款金额",
    width: 90,
    formatter: ({ refundMoney }: { refundMoney: NumStr }) =>
      formatNumberDisplay(refundMoney),
  },
  { prop: "remark", label: "备注详情", width: 220 },
  { prop: "orderCreateDate", label: "创建日期", width: 120 },
];

// 交易全生命周期看板-交易列表表头（字段取自台账字段，供 TxList 组件使用）

/** 交易状态 -> 徽章色调（带背景的 badge，同风险项状态样式） */
const saleStatusTone = (s: NumStr): string => {
  const t = String(s || "");
  if (!t) return "gray";
  if (t.indexOf("退") >= 0 || t.indexOf("换") >= 0) return "red";
  if (t.indexOf("网签") >= 0) return "green";
  if (t.indexOf("签约") >= 0) return "green";
  if (t.indexOf("定") >= 0 || t.indexOf("认购") >= 0) return "blue";
  return "gray";
};

const reportStatusTone = (s: NumStr): string => {
  const t = String(s || "");
  if (!t) return "gray";
  if (t.indexOf("无") >= 0) return "red";
  if (t.indexOf("有") >= 0) return "green";
  return "gray";
};

const badge = (tone: string, text: string) =>
  `<span class="badge b-${tone}">${text}</span>`;

export const saleRiskListColumns = [
  { prop: "saleOrderId", label: "交易ID", width: 60 },
  { prop: "projName", label: "项目", width: 130 },
  { prop: "roomNum", label: "房号", width: 110 },
  {
    prop: "bigProductTypeName",
    label: "业态",
    width: 70,
    formatter: ({ bigProductTypeName }: { bigProductTypeName: NumStr }) =>
      badge("blue", String(bigProductTypeName || "—")),
  },
  { prop: "custName", label: "客户姓名", width: 100 },
  { prop: "custTel", label: "联系电话", width: 120 },
  {
    prop: "payWayName",
    label: "付款方式",
    width: 95,
    formatter: ({ payWayName }: { payWayName: NumStr }) =>
      badge("gray", String(payWayName || "—")),
  },
  { prop: "saleDate", label: "认购日期", width: 100 },
  {
    prop: "saleStatusDesc",
    label: "交易状态",
    width: 85,
    formatter: ({ saleStatusDesc }: { saleStatusDesc: NumStr }) =>
      badge(saleStatusTone(saleStatusDesc), String(saleStatusDesc || "—")),
  },
  {
    prop: "saleMoney",
    label: "销售总价",
    width: 110,
    formatter: ({ saleMoney }: { saleMoney: NumStr }) =>
      formatNumberDisplay(saleMoney),
  },
  {
    prop: "receivedMoney",
    label: "已收金额",
    width: 100,
    formatter: ({ receivedMoney }: { receivedMoney: NumStr }) =>
      formatNumberDisplay(receivedMoney),
  },
  {
    prop: "outstdMoney",
    label: "未收金额",
    width: 100,
    formatter: ({ outstdMoney }: { outstdMoney: NumStr }) =>
      formatNumberDisplay(outstdMoney),
  },
  {
    prop: "pathWayName",
    label: "来访途径",
    tip: "指系统中登记的来访途径，尚未经过报备、人脸、来访登记等数据核实。",   
    width: 100,
    formatter: ({ pathWayName }: { pathWayName: NumStr }) =>
      badge("blue", String(pathWayName || "—")),
  },
  {
    prop: "reportStatus",
    label: "报备状态",
    tip: "此状态为初步判断，尚未经过报备、人脸、来访登记等数据交叉核实。",     
    width: 100,
    formatter: ({ reportStatus }: { reportStatus: NumStr }) =>
      badge(reportStatusTone(reportStatus), String(reportStatus || "—")),
  },  
  { prop: "reportTime", label: "报备时间", width: 110 },
  { prop: "qdgs", label: "渠道公司", width: 140 },
  { prop: "qdyh", label: "渠道用户", width: 80 },
];
