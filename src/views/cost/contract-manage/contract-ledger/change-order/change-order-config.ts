import { computed, type ComputedRef, type Ref } from "vue";
import type { EditableColumn } from "@/components/base/vxe-editable-table.vue";
import type { NavCard } from "@/composables/use-form-layout";
import { formatThousandWithPlaces } from "@/utils/big-number";

/** 是 / 否 下拉选项 */
export const BOOL_OPTIONS = [
  { value: true, label: "是" },
  { value: false, label: "否" },
];

/** 悬浮定位栏配置 */
export const NAV_CARDS: NavCard[] = [
  { id: "card-main", icon: "📋", label: "变更信息" },
  { id: "card-link-con", icon: "📄", label: "相关合同" },
  { id: "card-annex", icon: "📎", label: "相关附件" },
];

/** 相关合同只读列定义 */
export const linkConViewColumns: EditableColumn[] = [
  { type: "index", label: "序号", width: 60, editable: false },
  {
    prop: "cstAllocStatus",
    label: "分摊状态",
    width: 90,
    editable: false,
    slots: { default: "cstAllocStatus" },
  },
  {
    prop: "cstAllocWarn",
    label: "预警状态",
    width: 90,
    editable: false,
    slots: { default: "cstAllocWarn" },
  },
  { prop: "conName", label: "合同名称", width: 200, editable: false },
  { prop: "supName", label: "供应商名称", width: 200, editable: false },
  { prop: "conSysNo", label: "合同编号", width: 150, editable: false },
  {
    prop: "estChangeAmt",
    label: "预估变更金额",
    width: 120,
    editable: false,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    prop: "needVisa",
    label: "是否需要签证",
    width: 110,
    editable: false,
    formatter: (_v: any, row: any) => (row.needVisa ? "是" : "否"),
  },
  {
    prop: "wasteCostAmt",
    label: "无效成本金额",
    width: 120,
    editable: false,
    formatter: (v: any) => formatThousandWithPlaces(v),
  },
  {
    prop: "wasteCostReasonId",
    label: "无效成本原因",
    width: 150,
    editable: false,
    slots: { default: "wasteCostReasonId" },
  },
  { prop: "remark", label: "其他说明", minWidth: 250, editable: false },
];

/** 创建相关合同（可编辑）列定义 */
export const createLinkConColumns = (
  reasonOptions: Ref<any[]>,
): ComputedRef<EditableColumn[]> =>
  computed<EditableColumn[]>(() => [
    { type: "index", label: "序号", width: 60, editable: false },
    {
      prop: "conName",
      label: "合同名称",
      editable: false,
      width: 300,
    },
    {
      prop: "supName",
      label: "供应商名称",
      editable: false,
      width: 200,
    },
    {
      prop: "conSysNo",
      label: "合同编号",
      editable: false,
      width: 150,
    },
    {
      prop: "estChangeAmt",
      label: "预估变更金额",
      editable: true,
      editType: "number",
      showSummary: true,
      width: 120,
      formatter: (v: any) => formatThousandWithPlaces(v),
    },
    {
      prop: "needVisa",
      label: "是否需要签证",
      editable: true,
      editType: "select",
      options: BOOL_OPTIONS,
      width: 120,
      placeholder: "请选择",
    },
    {
      prop: "wasteCostAmt",
      label: "无效成本金额",
      editable: true,
      editType: "number",
      showSummary: true,
      width: 120,
      formatter: (v: any) => formatThousandWithPlaces(v),
    },
    {
      prop: "wasteCostReasonId",
      label: "无效成本原因",
      editable: true,
      editType: "select",
      optionLabelField: "dicLabel",
      optionValueField: "id",
      options: reasonOptions.value || [],
      width: 120,
      placeholder: "请选择",
    },
    {
      prop: "remark",
      label: "其他说明",
      editable: true,
      editType: "input",
      minWidth: 200,
      placeholder: "请输入",
    },
    {
      label: "操作",
      width: 100,
      editable: false,
      slots: { default: "actions" },
      fixed: "right",
    },
  ]);
