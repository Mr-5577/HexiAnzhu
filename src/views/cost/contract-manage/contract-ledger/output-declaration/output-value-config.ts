import { computed, type ComputedRef, type Ref } from "vue";
import type { NavCard } from "@/composables/use-form-layout";
import { getEnumLabel, getOptionsLabelById } from "@/utils/enum";
import { useUserStore } from "@/stores/user-store";
import { dateUtil, safeFormatDate } from "@/utils/date-util";
import { formatThousandWithPlaces } from "@/utils/big-number";

const userStore = useUserStore();

/**
 * 列配置工厂的参数
 */
export interface MaterialColumnOptions {
  /**
   * 是否处于「手工新增」模式。
   * true  = 项目未启用材料系统，明细只能由用户手工录入
   * false = 项目启用了材料系统，明细由「引用接收 / 调差新增」带出
   */
  manualMode: Ref<boolean>;
}
/** 悬浮定位栏配置 */
// —— 悬浮定位栏（仅用于界面风格，不影响逻辑）——
export const NAV_CARDS: NavCard[] = [
  { id: "card-base", icon: "📋", label: "合同信息" },
  { id: "card-prod", icon: "📊", label: "产值信息" },
  { id: "card-con", icon: "🏗️", label: "合同产值" },
  { id: "card-sum", icon: "📈", label: "累计产值" },
  { id: "card-annex", icon: "📎", label: "相关附件" },
];

/** 施工期间禁用：只能选择上月及以前（禁用当月及以后） */
const disabledBuildPeriod = (time: Date): boolean => {
  const now = new Date();
  const firstOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  return time.getTime() >= firstOfThisMonth.getTime();
};
// ============================================================
// 甲供材-主材 列表
// ============================================================

/**
 * 甲供材-主材 · 引用接收模式
 * 适用：项目已启用材料系统，明细由「引用接收 / 调差新增」从材料系统带出。
 * 特点：带来源单据号；材料名称、规格、品牌、材质、数量、单位、单价、
 *       接收产值、罚款、施工期间、产值期间 均为系统回填，只读。
 */
const getMainRefColumns = (): any[] => [
  { type: "index", label: "序号", width: 60, editable: false },
  { prop: "recvBillNo", label: "接收单号", editable: false, width: 150 },
  { prop: "mtName", label: "材料名称", editable: false, width: 120 },
  { prop: "mtModel", label: "材料规格", editable: false, width: 80 },
  { prop: "mtBrand", label: "品牌", editable: false, width: 80 },
  { prop: "mtCz", label: "材质", editable: false, width: 120 },
  { prop: "recvNum", label: "接收数量", editable: false, width: 100 },
  { prop: "mtUnit", label: "单位", editable: false, width: 100 },
  {
    prop: "recvPrice",
    label: "单价",
    editable: false,
    width: 120,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    prop: "recvProdAmt",
    label: "接收产值",
    editable: false,
    width: 150,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    prop: "fineAmt",
    label: "罚款",
    editable: false,
    width: 100,
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    prop: "prodVal",
    label: "本次申报产值",
    editable: true,
    editType: "number",
    min: -1, // 最小值
    width: 140,
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
    editRules: [{ field: "prodVal", required: true, message: "请输入产值" }],
  },
  // {
  //   prop: "payRate",
  //   label: "应付比例(%)",
  //   editable: true,
  //   editType: "number",
  //   min: 0,
  //   digits: 2,
  //   width: 120,
  // },
  {
    prop: "payAmt",
    label: "本次申报应付",
    editable: false, // 按材料到货确认：由卡片应付/产值比例计算，用户不可编辑
    width: 140,
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    prop: "buildPeriod",
    label: "施工期间",
    editable: false,
    width: 100,
    formatter: (val: any) => safeFormatDate(val),
  },
  {
    prop: "prodValPeriod",
    label: "产值期间",
    editable: true,
    editType: "month",
    width: 130,
    formatter: (val: any) => safeFormatDate(val),
    editRules: [
      { field: "prodValPeriod", required: true, message: "请选择产值期间" },
    ],
  },
  {
    prop: "payDate",
    label: "计划付款期间",
    editable: true,
    editType: "month",
    width: 140,
    formatter: (val: any) => safeFormatDate(val),
    editRules: [
      { field: "payDate", required: true, message: "请选择付款期间" },
    ],
  },
  {
    prop: "costProdVal",
    label: "成本复核产值",
    editable: userStore.isSuperAdmin, // 是否是超管角色
    editType: "number",
    min: 0, // 最小值
    width: 150,
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    prop: "costPayAmt",
    label: "成本复核应付",
    editable: userStore.isSuperAdmin, // 是否是超管角色
    editType: "number",
    min: 0, // 最小值
    width: 150,
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    label: "操作",
    width: 100,
    slots: { default: "actions" },
    editable: false,
    fixed: "right",
  },
];

/**
 * 甲供材-主材 · 手工新增模式
 * 适用：项目未启用材料系统，无来源单据可引用，明细全部由用户手工录入。
 * 特点：无「接收单号」列；材料名称、接收数量、单位、单价、接收产值、罚款、
 *       施工期间、产值期间 均开放给用户填写。
 */
const getMainManualColumns = (): any[] => [
  { type: "index", label: "序号", width: 60, editable: false },
  {
    prop: "mtName",
    label: "材料名称",
    editable: true,
    editType: "input",
    width: 120,
    placeholder: "请输入材料名称",
    editRules: [{ field: "mtName", required: true, message: "请输入材料名称" }],
  },
  {
    prop: "remark",
    label: "说明",
    editable: true,
    editType: "input",
    minWidth: 160,
    placeholder: "请输入说明",
    editRules: [{ field: "remark", required: true, message: "请输入说明" }],
  },
  {
    prop: "recvProdAmt",
    label: "接收产值",
    editable: true,
    editType: "number",
    min: 0,
    digits: 2,
    width: 150,
    formatter: (v: any) => formatThousandWithPlaces(v),
    editRules: [
      { field: "recvProdAmt", required: true, message: "请输入接收产值" },
    ],
  },
  {
    prop: "fineAmt",
    label: "罚款",
    editable: true,
    editType: "number",
    min: 0,
    digits: 2,
    width: 100,
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    prop: "prodVal",
    label: "本次申报产值",
    editable: true,
    editType: "number",
    min: -1, // 最小值
    width: 140,
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
    editRules: [
      { field: "prodVal", required: true, message: "请输入申报产值" },
    ],
  },
  {
    prop: "payAmt",
    label: "本次申报应付",
    editable: false, // 按材料到货确认：由卡片应付/产值比例分摊，用户不可编辑
    width: 140,
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    prop: "buildPeriod",
    label: "施工期间",
    editable: true,
    editType: "month",
    width: 130,
    formatter: (val: any) => safeFormatDate(val),
    editRules: [
      { field: "buildPeriod", required: true, message: "请选择施工期间" },
    ],
  },
  {
    prop: "prodValPeriod",
    label: "产值期间",
    editable: true,
    editType: "month",
    width: 130,
    formatter: (val: any) => safeFormatDate(val),
    editRules: [
      { field: "prodValPeriod", required: true, message: "请选择产值期间" },
    ],
  },
  {
    prop: "payDate",
    label: "计划付款期间",
    editable: true,
    editType: "month",
    width: 140,
    formatter: (val: any) => safeFormatDate(val),
    editRules: [
      { field: "payDate", required: true, message: "请选择付款期间" },
    ],
  },
  {
    prop: "costProdVal",
    label: "成本复核产值",
    editable: userStore.isSuperAdmin, // 是否是超管角色
    editType: "number",
    min: 0, // 最小值
    width: 150,
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    prop: "costPayAmt",
    label: "成本复核应付",
    editable: userStore.isSuperAdmin, // 是否是超管角色
    editType: "number",
    min: 0, // 最小值
    width: 150,
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    label: "操作",
    width: 100,
    slots: { default: "actions" },
    editable: false,
    fixed: "right",
  },
];

/**
 * 生成主材列配置。
 * manualMode = true（项目未启用材料系统）→ 手工新增模式的列
 * manualMode = false（项目已启用材料系统）→ 引用接收模式的列
 */
export const createMaterialColumns = (
  options: MaterialColumnOptions,
): ComputedRef<any[]> => {
  const { manualMode } = options;
  return computed(() =>
    manualMode.value ? getMainManualColumns() : getMainRefColumns(),
  );
};

/** 甲供材-主材 列表（兼容旧引用：引用接收模式） */
export const materialColumns: any = computed(() => getMainRefColumns());

// ============================================================
// 甲供材-零星 列表
// ============================================================

/**
 * 甲供材-零星 · 引用接收模式
 * 适用：项目已启用材料系统，明细由「引用接收 / 调差新增」从材料系统带出。
 * 特点：带来源单据号；材料类别、接收产值、施工期间、产值期间 均为系统回填，只读。
 */
const getMinorRefColumns = (): any[] => [
  { type: "index", label: "序号", width: 60, editable: false },
  { prop: "recvBillNo", label: "接收单号", editable: false, width: 150 },
  { prop: "mtName", label: "材料类别", editable: false, minWidth: 180 },
  {
    prop: "recvProdAmt",
    label: "接收产值",
    editable: false,
    width: 150,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  // {
  //   prop: "fineAmt",
  //   label: "罚款",
  //   editable: false,
  //   width: 120,
  // },
  {
    prop: "prodVal",
    label: "本次申报产值",
    editable: true,
    editType: "number",
    width: 150,
    min: -1, // 最小值
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
    editRules: [
      { field: "prodVal", required: true, message: "请输入申报产值" },
    ],
  },
  // {
  //   prop: "payRate",
  //   label: "合同应付比例(%)",
  //   editable: false,
  //   width: 120,
  // },
  {
    prop: "payAmt",
    label: "本次申报应付",
    editable: false, // 按材料到货确认：由卡片应付/产值比例计算，用户不可编辑
    width: 150,
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    prop: "buildPeriod",
    label: "施工期间",
    editable: false,
    width: 130,
    formatter: (val: any) => safeFormatDate(val),
  },
  {
    prop: "prodValPeriod",
    label: "产值期间",
    editable: true,
    editType: "month",
    width: 130,
    formatter: (val: any) => safeFormatDate(val),
    editRules: [
      { field: "prodValPeriod", required: true, message: "请选择产值期间" },
    ],
  },
  {
    prop: "payDate",
    label: "计划付款期间",
    editable: true,
    editType: "month",
    width: 140,
    formatter: (val: any) => safeFormatDate(val),
    editRules: [
      { field: "payDate", required: true, message: "请选择付款期间" },
    ],
  },
  {
    prop: "costProdVal",
    label: "成本复核产值",
    editable: userStore.isSuperAdmin, // 是否是超管角色
    editType: "number",
    width: 150,
    min: 0, // 最小值
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    prop: "costPayAmt",
    label: "成本复核应付",
    editable: userStore.isSuperAdmin, // 是否是超管角色
    editType: "number",
    width: 150,
    min: 0, // 最小值
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    label: "操作",
    width: 100,
    slots: { default: "actions" },
    editable: false,
    fixed: "right",
  },
];

/**
 * 甲供材-零星 · 手工新增模式
 * 适用：项目未启用材料系统，无来源单据可引用，明细全部由用户手工录入。
 * 特点：无「接收单号」列；材料类别、接收产值、施工期间、产值期间 均开放给用户填写。
 */
const getMinorManualColumns = (): any[] => [
  { type: "index", label: "序号", width: 60, editable: false },
  {
    prop: "mtName",
    label: "材料类别",
    editable: true,
    editType: "select",
    minWidth: 180,
    options: [
      { label: "实体零星材料", value: "实体零星材料" },
      { label: "非实体零星材料", value: "非实体零星材料" },
    ],
    placeholder: "请选择材料类别",
    editRules: [{ field: "mtName", required: true, message: "请选择材料类别" }],
  },
  {
    prop: "remark",
    label: "说明",
    editable: true,
    editType: "input",
    minWidth: 160,
    placeholder: "请输入说明",
    editRules: [{ field: "remark", required: true, message: "请输入说明" }],
  },
  {
    prop: "recvProdAmt",
    label: "接收产值",
    editable: true,
    editType: "number",
    min: 0,
    digits: 2,
    width: 150,
    formatter: (v: any) => formatThousandWithPlaces(v),
    editRules: [
      { field: "recvProdAmt", required: true, message: "请输入接收产值" },
    ],
  },
  {
    prop: "prodVal",
    label: "本次申报产值",
    editable: true,
    editType: "number",
    width: 150,
    min: -1, // 调差场景允许最小 -1
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
    editRules: [
      { field: "prodVal", required: true, message: "请输入申报产值" },
    ],
  },
  {
    prop: "payAmt",
    label: "本次申报应付",
    editable: false, // 按材料到货确认：由卡片应付/产值比例分摊，用户不可编辑
    width: 150,
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    prop: "buildPeriod",
    label: "施工期间",
    editable: true,
    editType: "month",
    width: 130,
    formatter: (val: any) => safeFormatDate(val),
    editRules: [
      { field: "buildPeriod", required: true, message: "请选择施工期间" },
    ],
  },
  {
    prop: "prodValPeriod",
    label: "产值期间",
    editable: true,
    editType: "month",
    width: 130,
    formatter: (val: any) => safeFormatDate(val),
    editRules: [
      { field: "prodValPeriod", required: true, message: "请选择产值期间" },
    ],
  },
  {
    prop: "payDate",
    label: "计划付款期间",
    editable: true,
    editType: "month",
    width: 140,
    formatter: (val: any) => safeFormatDate(val),
    editRules: [
      { field: "payDate", required: true, message: "请选择付款期间" },
    ],
  },
  {
    prop: "costProdVal",
    label: "成本复核产值",
    editable: userStore.isSuperAdmin, // 是否是超管角色
    editType: "number",
    width: 150,
    min: 0, // 最小值
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    prop: "costPayAmt",
    label: "成本复核应付",
    editable: userStore.isSuperAdmin, // 是否是超管角色
    editType: "number",
    width: 150,
    min: 0, // 最小值
    showSummary: true,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    label: "操作",
    width: 100,
    slots: { default: "actions" },
    editable: false,
    fixed: "right",
  },
];

/**
 * 生成零星列配置。
 * manualMode = true（项目未启用材料系统）→ 手工新增模式的列
 * manualMode = false（项目已启用材料系统）→ 引用接收模式的列
 */
export const createMaterialMinorColumns = (
  options: MaterialColumnOptions,
): ComputedRef<any[]> => {
  const { manualMode } = options;
  return computed(() =>
    manualMode.value ? getMinorManualColumns() : getMinorRefColumns(),
  );
};

/** 甲供材-零星 列表（兼容旧引用：引用接收模式） */
export const materialMinorColumns: any = computed(() => getMinorRefColumns());

//非甲供材
interface ProdColumnOptions {
  paymentTypeOptions: Ref<any[]>; // 项目选项（响应式）
}
// 非甲供材列表
export const createProdColumns = (
  options: ProdColumnOptions,
): ComputedRef<any[]> => {
  const { paymentTypeOptions } = options;

  return computed(() => [
    { type: "index", label: "序号", width: 60, editable: false },
    {
      prop: "payTypeId",
      label: "款项类型",
      editable: false,
      width: 110,
      formatter: (val) => getOptionsLabelById(paymentTypeOptions.value, val),
    },
    {
      prop: "payRate",
      label: "应付比例(%)",
      editable: false,
      width: 130,
      headerTip: {
        icon: "QuestionFilled",
        content:
          "合同有进度款：进度款应付比例=预付比例+进度比例；无进度款只有验收款：应付比例=预付比例+验收比例",
        placement: "top",
        width: "200px",
      },
    },
    {
      prop: "isCtrl",
      label: "强控支付",
      editable: false,
      width: 100,
      formatter: (val) => (val ? "是" : "否"),
    },
    {
      prop: "payIntvl",
      label: "支付周期(月)",
      editable: false,
      minWidth: 110,
    },
    {
      prop: "prodVal",
      label: "本次申请产值",
      editable: true,
      editType: "number",
      min: 0, // 最小值
      showSummary: true,
      minWidth: 140,
      disabled: (row: any) => !row.hasVal,
      // disabledTip: "有产值时，不可编辑", // 禁用提示
      formatter: (v: any) => formatThousandWithPlaces(v),
    },
    {
      prop: "payAmt",
      label: "本次申报应付",
      editable: true,
      editType: "number",
      min: 0, // 最小值
      showSummary: true,
      minWidth: 140,
      disabled: (row: any) => row.hasVal && !!row.isCtrl, // 有产值且强控支付时，不可编辑
      // disabledTip: "有产值且强控支付时，不可编辑", // 禁用提示
      formatter: (v: any) => formatThousandWithPlaces(v),
    },
    {
      prop: "buildPeriod",
      label: "施工期间",
      editable: true,
      editType: "month",
      minWidth: 130,
      formatter: (val) => safeFormatDate(val),
      disabledDate: disabledBuildPeriod,
      editRules: [
        { field: "buildPeriod", required: true, message: "请选择施工期间" },
      ],
    },
    {
      prop: "prodValPeriod",
      label: "产值期间",
      editable: true,
      editType: "month",
      showOverflowTooltip: false,
      minWidth: 130,
      formatter: (val) => safeFormatDate(val) || "--",
      editRules: [
        { field: "prodValPeriod", required: true, message: "请选择产值期间" },
      ],
    },
    {
      prop: "payDate",
      label: "计划付款期间",
      editable: true,
      editType: "month",
      minWidth: 140,
      disabled: (row: any) => row.isCtrl, // 强控支付时，不可编辑
    },
    {
      prop: "costProdVal",
      label: "成本复核产值",
      editable: userStore.isSuperAdmin,
      editType: "number",
      min: 0, // 最小值
      minWidth: 140,
      showSummary: true,
      formatter: (v: any) => formatThousandWithPlaces(v),
    },
    {
      prop: "costPayAmt",
      label: "成本复核应付",
      editable: userStore.isSuperAdmin,
      editType: "number",
      min: 0, // 最小值
      minWidth: 140,
      showSummary: true,
      formatter: (v: any) => formatThousandWithPlaces(v),
    },
  ]);
};

// ----- 增强日期解析 -----
export const parseDateInput = (input) => {
  if (input === undefined || input === null || input === "") return null;
  const str = String(input).trim();
  if (!str) return null;

  // 1. Excel 日期序列号（整数，约 1000~100000）
  const num = Number(str);
  if (!isNaN(num) && Number.isInteger(num) && num > 1000 && num < 100000) {
    const d = new Date((num - 25569) * 86400 * 1000);
    if (!isNaN(d.getTime())) {
      const y = d.getUTCFullYear();
      const m = String(d.getUTCMonth() + 1).padStart(2, "0");
      const day = String(d.getUTCDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    }
  }
  // 2. 先尝试标准化分隔符（将 / 替换为 -），统一为横杠处理
  let normalized = str.replace(/\//g, "-");

  // 2. 尝试多种常见格式
  const formats = [
    "YYYY-MM-DD",
    "YYYY-M-D",
    "YYYY/MM/DD",
    "YYYY/M/D",
    "YYYY年MM月DD日",
    "YYYY年M月D日",
  ];
  // 移除 formats 中重复项，保留首次出现
  const uniqueFormats = [...new Set(formats)];
  for (const fmt of uniqueFormats) {
    const d = dateUtil(normalized, fmt);
    if (d.isValid()) return d.format("YYYY-MM-DD");
  }

  // 3. 兜底：让 dateUtil 自动解析
  const d = dateUtil(str);
  if (d.isValid()) return d.format("YYYY-MM-DD");

  return null; // 无法解析
};
