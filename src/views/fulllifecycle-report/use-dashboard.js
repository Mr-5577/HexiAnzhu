import { ref, computed } from 'vue'
import { assetManagementApi } from '@/api/sales/asset-management-api'
import { normalizeSaleRisk } from './adapter.js'

/**
 * 看板数据入口（接接口时只改本文件）
 * ------------------------------------------------------------------
 * 数据来源（均经 @/api/sales/asset-management-api 调用）：
 *   - 列表：assetManagementApi.getRoomSaleOrderBook(params)
 *           一次拉全量（limit: 99999），前端负责过滤与分页展示
 *   - 明细：assetManagementApi.getSaleOrderRisk({ saleOrderId })
 *           + assetManagementApi.getSaleAgingInfo({ saleOrderId })（账龄，可选）
 *           经 normalizeSaleRisk 适配为看板结构
 *   - KPI：由全量列表记录前端汇总（认购/签约/回款/未回款/退换房）
 */

const transactions = ref({})  // 已加载的明细缓存（txNo -> tx）
const kpis = ref([
  { label: '认购', value: '—', foot: '', tone: 'k-primary' },
  { label: '签约', value: '—', foot: '', tone: 'k-success' },
  { label: '回款', value: '—', foot: '', tone: 'k-warn' },
  { label: '未回款', value: '—', foot: '', tone: 'k-danger' },
  { label: '退房', value: '—', foot: '', tone: 'k-warn' }
])
const riskCategories = ref(['渠道风险', '交易风险', '赠品风险', '其他风险'])
const loading = ref(false)      // 明细加载中
const apiError = ref('')        // 最近一次接口错误信息
const listLoading = ref(false)  // 列表加载中
const listError = ref('')       // 列表错误信息
const allRecords = ref([])      // 全量记录（一次查询拉取）
const listFilter = ref('')      // 列表过滤状态：'' 全部 | 'outstd' 仅未回款

export function useDashboard() {
  const currentTxNo = ref('')
  const currentTx = computed(() => transactions.value[currentTxNo.value] || null)
  // 业主类型枚举（接口 ownerTypeName：主产权人 / 共有人；代理人预留）
  const ownerTypes = ['主产权人', '共有人', '代理人', '法人/企业业主']

  /* ---------------- 列表（全量查询，前端过滤 + 分页展示） ---------------- */
  /** 按查询条件一次拉全量，随后计算 KPI；分页/过滤由前端完成 */
  async function loadSaleList(params) {
    listLoading.value = true
    listError.value = ''
    try {
      const res = await assetManagementApi.getRoomSaleOrderBook({ ...params, offset: 0, limit: 99999 })
      if (res && res.code === 200 && res.data) {
        allRecords.value = res.data.records || []
        kpis.value = calcKpis(allRecords.value)
      } else {
        allRecords.value = []
        listError.value = (res && res.message) || '接口返回异常'
      }
    } catch (e) {
      allRecords.value = []
      listError.value = (e && e.message) || String(e)
    } finally {
      listLoading.value = false
    }
    return allRecords.value
  }

  /** 由全量列表记录计算 KPI：认购 / 签约 / 回款 / 未回款 / 退换房
   *  口径：认购/回款/未回款 = saleStatusDesc 不含"退房、作废"；签约 = 同上且 signDate 非空 */
  function calcKpis(records) {
    const num = v => Number(v) || 0
    const wan = n => '¥' + (n / 10000).toFixed(1) + '万'
    const excluded = st => String(st || '').indexOf('退房') >= 0 || String(st || '').indexOf('作废') >= 0
    let subSum = 0, subCount = 0, signSum = 0, signCount = 0, recvSum = 0, outSum = 0, outCount = 0, refund = 0, change = 0
    for (const r of records) {
      const st = r.saleStatusDesc || ''
      const skip = excluded(st)
      if (!skip) {
        subSum += num(r.saleMoney)
        subCount++
        recvSum += num(r.receivedMoney)
        if (num(r.outstdMoney) > 0) { outSum += num(r.outstdMoney); outCount++ }
        if (r.signDate) { signSum += num(r.saleMoney); signCount++ }
      }
      if (st.indexOf('退') >= 0) refund++
      if (st.indexOf('换') >= 0) change++
    }
    const rate = signSum > 0 ? (recvSum / signSum * 100).toFixed(1) + '%' : '—'
    return [
      { label: '认购', value: wan(subSum), foot: '<b>' + subCount + '</b> 套', tone: 'k-primary' },
      { label: '签约', value: wan(signSum), foot: '<b>' + signCount + '</b> 套', tone: 'k-success' },
      { label: '回款', value: wan(recvSum), foot: '签约回款率 ' + rate, tone: 'k-warn' },
      { label: '未回款', value: wan(outSum), foot: '<b>' + outCount + '</b> 笔有欠款 · 点击过滤', tone: 'k-danger' },
      { label: '退房', value: refund, foot: '换房 ' + change + ' 套', tone: 'k-warn' }
    ]
  }

  /* ---------------- 明细 ---------------- */
  /** 拉取单笔交易明细 + 账龄（逾期未回款），适配为看板结构（不切换视图）
   *  sourceRow：列表接口的原始行记录，用于补齐明细接口缺失的字段 */
  async function loadSale(saleOrderId, sourceRow) {
    loading.value = true
    apiError.value = ''
    try {
      const [riskRes, agingRes] = await Promise.allSettled([
        assetManagementApi.getSaleOrderRisk({ saleOrderId, isHasPremium: true }),
        assetManagementApi.getSaleAgingInfo({ saleOrderId })
      ])
      if (riskRes.status !== 'fulfilled') throw (riskRes.reason || new Error('明细接口调用失败'))
      const res = riskRes.value
      // request 封装返回整包 {code,message,data}；兼容直接返回业务 data 的封装
      const payload = res && res.data && res.data.trade ? res.data : res
      if (!payload || !payload.trade) {
        throw new Error((res && res.message) || '接口返回异常：未取到 trade 数据')
      }
      // 账龄（逾期未回款）：加载失败不影响明细展示
      let aging = null
      if (agingRes.status === 'fulfilled' && agingRes.value) {
        const a = agingRes.value
        aging = a && a.data && a.data.saleOrderId ? a.data : a
        if (!aging || !aging.saleOrderId) aging = null
      }
      const tx = normalizeSaleRisk(payload, aging, sourceRow)
      transactions.value = { ...transactions.value, [tx.txNo]: tx }
      return tx
    } catch (e) {
      apiError.value = (e && e.message) || String(e)
      return null
    } finally {
      loading.value = false
    }
  }

  /** 打开详情：先查内存缓存，未加载过则按 saleOrderId 调明细接口（sourceRow 用于字段兜底） */
  async function openDetailById(saleOrderId, sourceRow) {
    if (saleOrderId === undefined || saleOrderId === null || saleOrderId === '') return false
    const key = 'SO' + saleOrderId
    if (transactions.value[key]) {
      currentTxNo.value = key
      return true
    }
    const tx = await loadSale(saleOrderId, sourceRow)
    if (tx) {
      currentTxNo.value = tx.txNo
      return true
    }
    return false
  }

  function backToList() {
    currentTxNo.value = ''
  }

  /* ---------------- 列表过滤（KPI 卡联动） ---------------- */
  /* ---------------- 列表过滤（KPI 卡联动 + 渠道公司前端过滤） ---------------- */
  /** 渠道公司关键字：随查询动作应用的前端模糊过滤（打字不生效、点搜索才过滤），不参与接口查询；
   *  字段名以列表接口实际返回为准，命中任一候选字段即通过 */
  const CHANNEL_FIELDS = ['qdgs']
  const channelKeyword = ref('')
  const matchChannel = r => {
    const kw = channelKeyword.value.trim()
    if (!kw) return true
    return CHANNEL_FIELDS.some(f => String(r[f] || '').includes(kw))
  }
  /** 展示记录：'outstd' 时仅未回款（有欠款），再叠加渠道公司关键字过滤 */
  const displayRecords = computed(() => {
    let rows = listFilter.value === 'outstd'
      ? allRecords.value.filter(r => Number(r.outstdMoney) > 0)
      : allRecords.value
    return rows.filter(matchChannel)
  })
  
  const displayTotal = computed(() => displayRecords.value.length)
  function setListFilter(f) {
    listFilter.value = f
  }

  function setChannelKeyword(v) {
    channelKeyword.value = v || ''
  }

  return {
    transactions, kpis, riskCategories,
    ownerTypes, loading, apiError,
    listLoading, listError, allRecords,
    listFilter, displayRecords, displayTotal, setListFilter,
    currentTxNo, currentTx,
    loadSaleList, loadSale, openDetailById, backToList,
    setChannelKeyword, channelKeyword
  }
}
