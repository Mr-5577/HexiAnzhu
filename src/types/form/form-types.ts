export type FormMode = "add" | "edit" | "detail";

export namespace formType {
  export const CON_MAIN = "CON_MAIN"
  export const BID_PLAN = "ZB_JH"
  export const CON_ADD = "CON_ADD" //补充合同审批
  export const CON_CHANGE = "CON_BG" //合同变更
  export const CON_VISA = "CON_QZ" //合同签证
  export const CON_PROD = "CON_PROD" //合同签证  
  export const CON_SETTLE = "CON_SETTLE" //合同结算  
  export const CON_PAY = "CON_PAY" //合同付款
  export const CON_TSSX = "CON_TSSX" //合同争议审核/合同特殊事项
  export const CON_GCHJ = "CON_GCHJ" //合同工程核价
  export const CON_DED = "CON_DED" //合同款项调整/合同奖罚
  export const CON_VOID = "CON_VOID" //合同作废
  export const CON_PRE_SETTLE = "CON_PRE_SETTLE" //合同预结算
  export const CON_LV_RECV = "CON_LV_RECV" //履约保证金收取
  export const CON_LV_REFU = "CON_LV_REFU" //履约保证金退还
  export const CON_PAY_OFFSET = "CON_PAY_OFFSET" //合同请款冲销

    // /**
    //  * 合同作废
    //  */
    // VOID("CON_VOID", "合同作废"),

    // /**
    //  * 合同预结算
    //  */
    // PRE_SETTLE("CON_PRE_SETTLE", "合同预结算"),

    // /**
    //  * 合同结算
    //  */
    // SETTLE("CON_SETTLE", "合同结算"),

    // /**
    //  * 合同支付
    //  */
    // PAY("CON_PAY", "合同支付"),

    // /**
    //  * 履约保证金收取
    //  */
    // LV_RECV("CON_LV_RECV", "履约保证金收取"),

    // /**
    //  * 履约保证金退还
    //  */
    // LV_REFU("CON_LV_REFU", "履约保证金退还");
}
