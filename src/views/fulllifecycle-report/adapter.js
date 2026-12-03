/**
 * 接口字段适配器
 * ------------------------------------------------------------------
 * 把 GET /api/sale/getSaleRisk 的返回映射成看板数据结构：
 *   trade[0]  -> 房源信息 house / 交易信息 txInfo / 交易指标 metrics / 状态徽标
 *   process   -> 生命周期链路 lc（按 dataType 分组，节点弹窗展示全量记录）
 *   risk      -> 风险指标 risks（riskType: 1渠道 2交易 3赠品 4其他）
 *   customer  -> 业主信息 owners
 *   faceLibAll / visitRecAll 暂不使用（预留）
 *
 * 天数口径：日期差 + 1（含首尾两天），与接口 signDays=1、saleDays=11、recvAmtDays=10 一致。
 * 版本标记: v20261203-a（当前节点判定 / 风险挂节点 / 报备次数 / 渠道及来访全量；同步后可在文件头搜索此标记确认版本）
 */

const RISK_TYPE_NAME = { 1: '渠道风险', 2: '交易风险', 3: '赠品风险', 4: '其他风险' }
/** grade 等级映射：1-高，2-中，3-低 */
const GRADE_LEVEL = { 1: '高', 2: '中', 3: '低' }

/** 人脸图片服务地址前缀（fbFaceKey / fbBackgroundKey 拼接其后即为图片 URL） */
const FACE_URL_PREFIX = 'http://hexiface.yangguangdadi.cn/'

/** 生命周期主线节点定义（dataType -> 节点名，按业务先后排列）
 *  optional: true 表示"有数据才展示"（报备/排号/变更）；其余节点始终展示，无数据时灰色（todo）。
 */
const NODE_DEFS = [
  { type: 1, name: '报备', optional: true },
  { type: 5, name: '到访' },
  { type: 10, name: '排号', optional: true },
  { type: 15, name: '认购' },
  { type: 16, name: '变更', optional: true },
  { type: 20, name: '签约' },
  { type: 21, name: '网签' },
  { type: 30, name: '回款' }
]

/** riskItemId -> 触发风险时挂载的节点名 */
const RISK_NODE_MAP = { 4: '到访', 6: '签约', 7: '回款', 8: '认购', 11: '到访', 13: '认购' }

/* ---------------- 小工具 ---------------- */
const fmtMoney = n => (n === null || n === undefined || n === '' ? '—' : '¥' + Number(n).toLocaleString('zh-CN'))
const pct = r => (r ? (r * 100).toFixed(2) + '%' : '—')
const md = dt => (dt && dt.length >= 10 ? dt.slice(5, 10) : '—')
const toDate = s => { const d = new Date(String(s || '').slice(0, 10).replace(/-/g, '/')); return isNaN(d.getTime()) ? null : d }
/** 天数 = 日期差 + 1（含首尾）；任一端缺失返回 null */
function daySpan(a, b) {
  const da = toDate(a), db = toDate(b)
  if (!da || !db) return null
  return Math.round((db - da) / 864e5) + 1
}
/** 身份证脱敏：保留前 4 后 4 */
const maskIdcard = id => (id && id.length >= 8 ? id.slice(0, 4) + '**********' + id.slice(-4) : (id || '—'))
/** 指标卡颜色：≤3 天绿、≤7 天蓝、≤15 天橙、超期红 */
const dayTone = d => (d === null ? '' : d <= 3 ? 'k-success' : d <= 7 ? 'k-primary' : d <= 15 ? 'k-warn' : 'k-danger')

/* ---------------- 主转换 ---------------- */
/**
 * normalizeSaleRisk(data, agingInfo)
 * @param data      getSaleOrderRisk 的业务数据（trade/process/risk/customer）
 * @param agingInfo getSaleAgingInfo 的业务数据（逾期未回款账龄，可选）
 */
export function normalizeSaleRisk(data, agingInfo, sourceRow) {
  if (!data || !Array.isArray(data.trade) || !data.trade.length) throw new Error('接口未返回交易数据（trade 为空）')
  const t = data.trade[0]
  const txNo = 'SO' + t.saleOrderId

  /* ---- 业主信息（customer）---- */
  const owners = (data.customer || [])
    .slice()
    .sort((a, b) => (a.ownerType || 9) - (b.ownerType || 9))
    .map(c => ({
      type: c.ownerTypeName || '—',
      id: String(c.custId),
      name: c.custName || '—',
      phone: c.custTel || '—',
      idcard: maskIdcard(c.custIdcard),
      uploaded: c.idcardIsupload === 1,
      token: c.iclFaceToken || '—',
      visit: '—' // 来访登记标识：visitRecAll 暂无数据，待接口补充后接入
    }))

  /* ---- 风险指标（risk）---- */
  const risks = (data.risk || []).map(r => ({
    id: 'R' + r.riskItemId,
    cat: RISK_TYPE_NAME[r.riskType] || '其他风险',
    point: r.riskItem,
    rule: r.riskRule,
    situation: r.gradeDesc,
    level: GRADE_LEVEL[r.grade] || '—',
    status: r.gradeStatus === '风险' ? '触发' : r.gradeStatus,
    state: r.gradeStatus === '风险' ? 'risk' : 'ok'
  }))
  const triggered = risks.filter(r => r.state === 'risk')

  /* ---- 账龄（逾期未回款）：固定显示 riskItemId=7；无账龄数据时也显示该项（状态正常，描述"无逾期未回款项"）---- */
  {
    let r7 = {
      id: 'R7',
      cat: '交易风险',
      point: '逾期未回款',
      rule: '款项超过考核日期未回款，按逾期天数分级',
      situation: '无逾期未回款项',
      level: GRADE_LEVEL[1] || '—',
      status: '正常',
      state: 'ok'
    }
    if (agingInfo && (agingInfo.yqMoney !== undefined || agingInfo.recMoney !== undefined)) {
      const yq = Number(agingInfo.yqMoney) || 0
      const days = Number(agingInfo.maxYqDays) || 0
      // 口径：逾期未回款金额 > 0 才算触发风险；<= 0 一律正常（天数仅作展示参考）
      const hit = yq > 0
      r7 = {
        ...r7,
        situation: `已回款 ${fmtMoney(agingInfo.recMoney)}；逾期金额 ${fmtMoney(yq)}；最大逾期天数 ${days} 天（最近应收日期 ${agingInfo.minRecDate || '—'}）`,
        status: hit ? '触发' : '正常',
        state: hit ? 'risk' : 'ok'
      }
    }
    const i7 = risks.findIndex(r => r.id === 'R7')
    if (i7 >= 0) risks[i7] = r7; else risks.push(r7)
    triggered.length = 0
    triggered.push(...risks.filter(r => r.state === 'risk'))
  }

  /* ---- 生命周期链路（process 按 dataType 分组）---- */
  const groups = {}
  for (const p of (data.process || [])) (groups[p.dataType] = groups[p.dataType] || []).push(p)
  const sortDT = arr => arr.slice().sort((a, b) => String(a.dataTime).localeCompare(String(b.dataTime)))

  // 到访节点：客户录入(5) + 人脸抓拍(3) 均计入到访。
  // 注意：来访登记事件 process 的客户录入里已包含，不再合并 visitRecAll（避免同一事件重复出现）
  groups[5] = [...(groups[5] || []), ...(groups[3] || [])]

  // 触发风险挂到对应节点：渠道风险(riskType=1)统一挂报备；其余按 riskItemId 映射（4/11->到访, 6->签约, 7->回款, 8/13->认购）
  // 注意：risks 已映射为 { id: 'R<riskItemId>', ... }，原始 riskItemId 需从 id 还原
  const riskTagByNode = {}
  for (const r of triggered) {
    const itemId = Number(String(r.id).replace(/^R/, ''))
    const node = r.cat === '渠道风险' ? '报备' : RISK_NODE_MAP[itemId]
    if (node) riskTagByNode[node] = r.point
  }

  const lc = NODE_DEFS.map(def => {
    const all = sortDT(groups[def.type] || [])
    // 报备/排号/变更：有数据才展示；但若该节点挂了触发风险（如渠道风险→报备），保留节点并标为"缺失"（红色）
    if (!all.length) {
      const tag = riskTagByNode[def.name]
      if (def.optional && !tag) return null
      return { name: def.name, date: '—', state: tag ? 'miss' : 'todo', sub: '未产生记录', riskTag: tag, detail: { note: '本节点无记录。' } }
    }
    const main = all.filter(p => p.defaultShow === 1)

    const first = (main[0] || all[0])
    const date = main.length > 1
      ? (md(main[0].dataTime) === md(main[main.length - 1].dataTime)
        ? md(main[0].dataTime)
        : `${md(main[0].dataTime)}~${md(main[main.length - 1].dataTime)}`)
      : md(first.dataTime)

    // 节点摘要：多主线 = “名称 ×N”；单主线按节点取关键信息
    let sub = main.length > 1 ? `${def.name} ×${main.length}` : def.name
    let state = 'done'
    let riskTag = riskTagByNode[def.name] || undefined
    if (def.type === 15) {
      const m = /成交金额：([\d.]+)/.exec(first.dataTitle || '')
      if (m) sub = '成交 ' + fmtMoney(Number(m[1]))
    } else if (def.type === 1) {
      // 报备：显示报备次数（同到访口径，计全部记录）
      sub = `报备 ×${all.length}`
    } else if (def.type === 30) {
      const last = all[all.length - 1]
      const m = /累计回款：([\d.]+)；欠款：([\d.]+)/.exec(last.dataDesc || '')
      if (m) {
        sub = `回款 ${all.length} 笔 · 累计 ${fmtMoney(Number(m[1]))} · 欠款 ${fmtMoney(Number(m[2]))}`
        // 仍有欠款：回款节点黄色警示（不打勾）
        if (Number(m[2]) > 0) {
          state = 'warn'
          riskTag = riskTag || '欠款未清'
        }
      } else {
        sub = `回款 ${all.length} 笔`
      }
    } else if (def.type === 16) {
      sub = `变更 ${main.length || all.length} 次`
    } else if (def.type === 5) {
      sub = `到访 ×${all.length}`
    } else if (def.type === 10) {
      const m = /号码：(\d+)/.exec(first.dataTitle || '')
      if (m) sub = `排号 ${m[1]} 号`
    }

    // 节点弹窗：该 dataType 全量记录（含 defaultShow=0 的明细）
    // 到访节点：人脸抓拍记录匹配 faceLibAll（时间+质量分），来访登记记录直接带图片 key，拼人脸/背景圆形图
    const renderFacePair = (face, bkg) => {
      if (!face && !bkg) return ''
      const url = k => FACE_URL_PREFIX + k
      const esc = s => String(s).replace(/'/g, '%27')
      const img = (k, other) =>
        `<img src="${url(k)}" style="width:44px;height:44px;border-radius:50%;object-fit:cover;border:1px solid var(--border);display:block;cursor:zoom-in;" onclick="window.faceViewer&&window.faceViewer('${esc(url(k))}','${esc(other)}')" onerror="this.style.display='none'">`
      const parts = []
      if (face) parts.push(img(face, url(bkg)))
      if (bkg) parts.push(img(bkg, url(face)))
      return parts.length ? `<div style="display:flex;gap:6px;align-items:center;">${parts.join('')}</div>` : ''
    }
    let head = ['时间', '内容', '详情']
    let rows = all.map(p => [p.dataTime, p.dataTitle, p.dataDesc || '—'])
    let detailToggle = null // 到访节点：报备记录开关数据（弹窗内"显示报备记录"）
    if (def.type === 5) {
      // 人脸抓拍：匹配 faceLibAll（faceTimeText + 质量分）
      const faceMap = {}
      for (const f of (data.faceLibAll || [])) {
        const k = (f.faceTimeText || '') + '|' + (f.fbFaceScore === undefined || f.fbFaceScore === null ? '' : f.fbFaceScore)
        if (!(k in faceMap)) faceMap[k] = { face: f.fbFaceKey || '', bkg: f.fbBackgroundKey || '' }
      }
      const faceImg = p => {
        const m = /人脸质量分：(\d+)/.exec(p.dataDesc || '')
        const hit = faceMap[(p.dataTime || '') + '|' + (m ? m[1] : '')]
        return hit ? renderFacePair(hit.face, hit.bkg) : ''
      }
      head = ['时间', '内容', '详情', '到访图片']
      rows = all.map(p => {
        let img = '—'
        if (p.dataName === '人脸抓拍') img = faceImg(p) || '—'
        // 来访登记类记录（内容以"客户："开头）加"来访登记"前缀
        let title = p.dataTitle || '—'
        if (p.dataName !== '人脸抓拍' && /^客户：/.test(title)) title = '来访登记 ' + title
        return [p.dataTime, title, p.dataDesc || '—', img]
      })
      // 到访弹窗附带的报备记录（默认不显示，弹窗内开关"显示报备记录"开启后与到访记录合并、按时间排序）
      const repRows = sortDT(groups[1] || []).map(p => [p.dataTime, '渠道报备 ' + (p.dataTitle || '—'), p.dataDesc || '—', '—'])
      if (repRows.length) detailToggle = { label: '显示报备记录', rows: repRows }
    }
    const detail = {
      head,
      rows,
      toggle: detailToggle,
      note: def.type === 5
        ? `共 ${all.length} 条到访相关记录（含客户录入、人脸抓拍），其中主线 ${main.length} 条；到访图片来自人脸抓拍相机（人脸 / 背景双图，点击可放大）。` + (detailToggle ? '开启顶部「显示报备记录」开关可同时查看报备记录。' : '')
        : `共 ${all.length} 条记录，其中主线 ${main.length} 条、辅助明细 ${all.length - main.length} 条（defaultShow=0 不在链路主线上直接展示）。`
    }

    return { name: def.name, date, state, sub, riskTag, detail }
  }).filter(Boolean)

  // 当前节点：第一个未到达（todo）的节点（蓝色闪烁）
  // 注意不能按"最后一个已完成节点的下一个"判定：回款可能有流水（done）但在其之前的网签等节点仍未办理
  // 因挂载风险标签而保留的空节点（riskTag 存在）不参与判定，避免误闪烁
  const firstTodo = lc.find(n => n.state === 'todo' && !n.riskTag)
  if (firstTodo) firstTodo.state = 'current'

  /* ---- 交易指标（由 trade 日期字段计算）---- */
  const d1 = daySpan(t.reportTime, t.custCreateDate)
  const d2 = daySpan(t.custCreateDate, t.saleDate)
  const d3 = daySpan(t.saleDate, t.signDate)
  const d4 = daySpan(t.signDate, t.netDate)
  const d5 = daySpan(t.saleDate, t.recvAllDate)
  const metrics = [
    { v: d1 === null ? '—' : d1 + ' 天', l: '报备 → 到访', c: dayTone(d1) },
    { v: d2 === null ? '—' : d2 + ' 天', l: '到访 → 认购', c: dayTone(d2) },
    { v: d3 === null ? '—' : d3 + ' 天', l: '认购 → 签约', c: dayTone(d3) },
    { v: d4 === null ? '—' : d4 + ' 天', l: '签约 → 网签', c: dayTone(d4) },
    { v: d5 === null ? '—' : d5 + ' 天', l: '认购 → 全款回款', c: dayTone(d5) },
    { v: t.premiumMoney ? fmtMoney(t.premiumMoney) : '无溢价', l: `底价溢价（${pct(t.premiumRate)}）`, c: t.premiumMoney ? 'k-success' : 'k-primary' }
  ]
  // 逾期未回款金额（来自账龄接口 getSaleAgingInfo）
  if (agingInfo) {
    const yq = Number(agingInfo.yqMoney) || 0
    metrics.push({ v: fmtMoney(yq), l: '逾期未回款金额', c: yq > 0 ? 'k-danger' : 'k-success' })
  }

  /* ---- 渠道及来访记录：报备(1) / 来访(5 客户录入 + 3 人脸抓拍) / 排号(10) / 认购(15)，全量记录按时间顺序拉通 ---- */
  const CH_MAP = { 1: '渠道报备', 3: '来访·人脸抓拍', 5: '来访', 10: '排号', 15: '认购' }
  const channelRecords = (data.process || [])
    .filter(p => CH_MAP[p.dataType])
    .map(p => {
      // 来访登记类记录加"来访登记"标识，与看板弹窗口径一致
      const title = /^客户：/.test(p.dataTitle || '') ? '来访登记 ' + p.dataTitle : p.dataTitle
      return [p.dataTime || '—', CH_MAP[p.dataType], title + (p.dataDesc ? '；' + p.dataDesc : '')]
    })
    .sort((a, b) => String(a[0]).localeCompare(String(b[0])))

  /* ---- 房源信息 / 交易信息（优先明细接口 trade，缺失字段回落列表接口行数据）---- */
  const sr = sourceRow || {}
  const val = (obj, k) => { const v = obj ? obj[k] : undefined; return (v === undefined || v === null || v === '') ? null : v }
  const pick = (tk, rk, fmt) => {
    const a = val(t, tk); if (a !== null) return fmt ? fmt(a) : a
    const b = val(sr, rk === undefined ? tk : rk); if (b !== null) return fmt ? fmt(b) : b
    return '—'
  }
  const house = [
    ['房间ID', pick('roomId')],
    ['项目', pick('projName')],
    ['楼栋', pick('buildName')],
    ['房号', pick('roomNum')],
    ['业态', pick('bigProductTypeName')],
    ['二级业态', pick('smallProductTypeName')],
    ['面积类型', pick('areaType')],
    ['建筑面积', pick('forecastArea', 'forecastArea', v => v + ' ㎡')],
    ['套内面积', pick('useArea', 'useArea', v => v + ' ㎡')],
    ['实测面积', pick('realArea', 'realArea', v => v + ' ㎡')],
    ['成交时系统底价', pick('floorMoney', 'orderFloorMoney', fmtMoney)]
  ]

  const mainOwner = owners.find(o => o.id === String(t.custId)) || owners[0]
  const ownerName = (mainOwner && mainOwner.name) || val(sr, 'custName') || '—'
  const ownerTel = (mainOwner && mainOwner.phone && mainOwner.phone !== '—') ? mainOwner.phone : (val(sr, 'custTel') || '—')
  const changeTxt = (sortDT(groups[16] || []).length)
    ? `${sortDT(groups[16]).length} 次`
    : (val(sr, 'remark') ? '—' : '无')
  const premiumTxt = t.premiumMoney
    ? `${fmtMoney(t.premiumMoney)}（${pct(t.premiumRate)}）`
    : '无'
  const txInfo = [
    ['交易ID', String(t.saleOrderId)],
    ['业主', ownerName === '—' ? '—' : `${ownerName} ${ownerTel}`],
    ['置业顾问', pick('salerName')],
    ['渠道来源', `${val(t, 'pathWayName') || val(sr, 'pathWayName') || '—'}${t.reportStatus ? ' · ' + t.reportStatus : ''}`],
    ['排号日期', pick('phDate', null, v => String(v).slice(0, 10))],
    ['认购日期', pick('saleDate', 'saleDate')],
    ['成交总价', pick('saleMoney', 'saleMoney', fmtMoney)],
    ['成交单价', pick('unitPrice', 'unitPrice', fmtMoney)],
    ['已回款', pick('receivedMoney', 'receivedMoney', fmtMoney)],
    ['未回款', pick('outstdMoney', 'outstdMoney', fmtMoney)],
    ['签约日期', pick('signDate', 'signDate', v => String(v).slice(0, 16))],
    ['网签日期', pick('netDate', 'netDate', v => String(v).slice(0, 10))],
    ['银行放款日期', pick('loanDate', null, v => String(v).slice(0, 10))],
    ['款清日期', pick('recvAllDate', null, v => String(v).slice(0, 10))],
    ['溢价金额', premiumTxt]
  ]
  // 其他说明（多行文本，来自列表接口 remark，详情接口无此字段）
  const remark = val(sr, 'remark') ? String(sr.remark) : ''

  /* ---- 状态徽标 ---- */
  const status = t.netDate ? { text: '网签', tone: 'blue' } : t.signDate ? { text: '签约', tone: 'green' } : { text: '已认购', tone: 'blue' }
  const riskBadge = triggered.length ? { text: `${triggered.length} 项触发`, tone: 'orange' } : { text: '0 项触发', tone: 'green' }

  /* ---- 销售赠送：明细单据接口暂未提供，先展示赠品风险检查结果 ---- */
  const giftRisks = risks.filter(r => r.cat === '赠品风险')
  const gift = {
    rows: giftRisks.length
      ? giftRisks.map(r => [r.point, r.situation])
      : [['赠送项', '—'], ['已兑现项', '—'], ['未兑现项', '—']]
  }
  const giftNote = giftRisks.length
    ? '以上为赠品风险检查结果（数据来源：风险指标接口）；赠送明细单据接口暂未提供，待后端补充后接入。'
    : '销售赠送明细接口暂未提供数据。'

  return {
    txNo,
    title: `${t.projName} ${t.roomNum} · 交易详情（${t.saleOrderId}）`,
    status, risk: riskBadge,
    source: 'api',
    updatedAt: t.createtime || '',
    remark,
    house, txInfo, owners, metrics, risks, lc, channelRecords,
    gift, giftHead: [['数据更新时间', t.createtime || '—']], giftDetail: null, giftNote,
    listRow: {
      txNo, project: t.projName, room: t.roomNum,
      sequence: '实时', sequenceTone: 'green',
      customer: ownerName === '—' ? '—' : ownerName,
      subscribeDate: t.saleDate || '—',
      signDate: t.signDate ? t.signDate.slice(0, 10) : '—',
      amount: t.saleMoney ? Number(t.saleMoney).toLocaleString('zh-CN') : '—',
      received: '—',
      status: status.text, statusTone: status.tone,
      risk: triggered.length ? triggered.length + '项' : '0项',
      riskTone: triggered.length ? 'orange' : 'green',
      demoOnly: false
    }
  }
}
