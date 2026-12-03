/**
 * 交易全周期分析报告生成器
 * ------------------------------------------------------------------
 * 报告内容 100% 由交易数据渲染，与详情页同源。
 * 输入为 useDashboard().currentTx 的交易对象。
 * 版本标记: v20261203-b（八、风险指标修复 + 删除报告编号/制表审核落款；同步后可在文件头搜索此标记确认版本）
 */

/* 生命周期节点状态：仅 4 种（与 adapter.js 实际赋值一致）；风险提示通过 riskTag 红色标签单独渲染 */
const RP_STATE = { done: '已完成', current: '当前进行节点', warn: '停留 · 有欠款未清', miss: '缺失（应办未办）', todo: '未到达' }
const RP_STATE_C = { done: 'bg-blue', current: 'bg-blue', warn: 'bg-orange', miss: 'bg-red', todo: 'bg-gray' }
const RP_LV_C = { '高': 'bg-red', '中': 'bg-orange', '低': 'bg-green', '—': 'bg-gray' }
const RP_ST_C = { ok: 'bg-green', risk: 'bg-red', warn: 'bg-orange', na: 'bg-gray' }
const RP_ST_T = { ok: '正常', risk: '触发', warn: '监控中', na: '不适用' }

function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') }
function rpStrip(h) { return String(h).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() }
function rpKV(rows) {
  let h = '<table><tbody>'
  for (let i = 0; i < rows.length; i += 2) {
    const a = rows[i], b = rows[i + 1]
    h += b
      ? `<tr><th style="width:108px;">${a[0]}</th><td>${a[1]}</td><th style="width:108px;">${b[0]}</th><td>${b[1]}</td></tr>`
      : `<tr><th style="width:108px;">${a[0]}</th><td colspan="3">${a[1]}</td></tr>`
  }
  return h + '</tbody></table>'
}

function rpCSS() {
  return `@page{size:A4;margin:14mm 12mm;}
:root{--p:#2563eb;--d:#dc2626;--w:#d97706;--s:#16a34a;--g:#6b7280;--bd:#dbe3ee;--tx:#1f2937;}
*{margin:0;padding:0;box-sizing:border-box;}
body{font-family:"Microsoft YaHei","PingFang SC",system-ui,sans-serif;color:var(--tx);font-size:12px;line-height:1.6;background:#eef1f5;}
.rp-doc{width:800px;margin:0 auto;padding:30px 38px 34px;background:#fff;box-shadow:0 6px 30px rgba(15,23,42,.14);}
.rp-head{display:flex;align-items:flex-end;gap:16px;border-bottom:2px solid var(--p);padding-bottom:10px;}
.rp-brand{font-size:12px;font-weight:700;color:var(--p);margin-bottom:3px;}
.rp-title{font-size:19px;font-weight:700;letter-spacing:.5px;}
.rp-meta{margin-left:auto;text-align:right;font-size:10.5px;color:var(--g);line-height:1.75;}
.rp-sum{margin-top:9px;font-size:11.5px;color:#374151;background:#f8fafc;border:1px solid #eef2f7;border-radius:5px;padding:7px 11px;}
.rp-cards{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;margin-top:11px;}
.rp-card{border:1px solid var(--bd);border-radius:6px;padding:8px 11px;background:#f8fafc;}
.rp-card .c-l{font-size:10.5px;color:var(--g);}
.rp-card .c-v{font-size:14px;font-weight:700;margin-top:2px;}
.rp-card .c-v.red{color:var(--d);}.rp-card .c-v.blue{color:var(--p);}.rp-card .c-v.green{color:var(--s);}
.rp-h{font-size:13px;font-weight:700;margin:17px 0 7px;padding-left:9px;border-left:4px solid var(--p);line-height:1.25;}
.rp-h .rp-src{font-weight:400;font-size:10.5px;color:var(--g);margin-left:8px;}
.rp-sub{font-size:11.5px;font-weight:700;color:#1e3a5f;margin:11px 0 5px;}
table{width:100%;border-collapse:collapse;font-size:11px;}
th,td{border:1px solid var(--bd);padding:5px 7px;vertical-align:top;text-align:left;}
th{background:#eef4fd;color:#1e3a5f;font-weight:600;}
td.tc,th.tc{text-align:center;}
th.ph,td.ph{border:none;background:#fff;}
tr.hit td{background:#fff6f6;}
.muted{color:var(--g);}
.rp-note{font-size:10.5px;color:var(--g);line-height:1.7;margin-top:6px;}
.tg{display:inline-block;padding:1px 7px;border-radius:10px;font-size:10.5px;font-weight:600;white-space:nowrap;}
.bg-red{background:#fef2f2;color:#dc2626;border:1px solid #fecaca;}
.bg-orange{background:#fffbeb;color:#d97706;border:1px solid #fde68a;}
.bg-green{background:#f0fdf4;color:#16a34a;border:1px solid #bbf7d0;}
.bg-gray{background:#f3f4f6;color:#6b7280;border:1px solid #e5e7eb;}
.bg-blue{background:#eff6ff;color:#2563eb;border:1px solid #bfdbfe;}
.rp-chain{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin:2px 0 9px;}
.rp-chain .ch{display:inline-block;padding:3px 9px;border-radius:12px;font-size:11px;font-weight:600;}
.rp-chain .arw{color:#94a3b8;font-size:11px;}
.rp-alert{border-radius:6px;padding:8px 12px;font-size:11.5px;margin:2px 0 4px;}
.rp-alert.warn{background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;}
.rp-alert.ok{background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;}
.rp-foot{margin-top:18px;padding-top:9px;border-top:1px dashed var(--bd);font-size:10.5px;color:var(--g);line-height:1.8;}
@media print{
  body{background:#fff;}
  .rp-doc{width:auto;margin:0;padding:0;box-shadow:none;}
  .rp-cards,.rp-sum,.rp-chain,tr,.rp-h,.rp-sub,.rp-alert{break-inside:avoid;}
}`
}

export function buildReportDoc(d, categories) {
  const now = new Date(), p2 = n => (n < 10 ? '0' : '') + n
  const gen = now.getFullYear() + '-' + p2(now.getMonth() + 1) + '-' + p2(now.getDate()) + ' ' + p2(now.getHours()) + ':' + p2(now.getMinutes())
  const rpNo = 'RP-' + d.txNo + '-' + now.getFullYear() + p2(now.getMonth() + 1) + p2(now.getDate())
  const v = k => { const r = d.txInfo.find(x => x[0] === k); return r ? r[1] : '—' }
  const hv = k => { const r = d.house.find(x => x[0] === k); return r ? r[1] : '' }
  const seq = (d.title.match(/第\s*(\d+)\s*次/) || ['', '—'])[1]

  const trig = d.risks.filter(r => r.state === 'risk' || r.state === 'warn')
  const hi = trig.filter(r => r.level === '高').length, mi = trig.filter(r => r.level === '中').length, lo = trig.filter(r => r.level === '低').length
  const cats = categories.map(c => {
    const rows = d.risks.filter(r => r.cat === c)
    return { cat: c, rows, w: rows.filter(r => r.state === 'risk' || r.state === 'warn') }
  })

  const summary = `交易对象：<b>${hv('项目').replace(/（[^）]*）/,'')} ${hv('楼栋房号')}</b>（第 ${seq} 次交易）　客户：<b>${v('客户')}</b>　置业顾问：<b>${v('置业顾问')}</b>　认购日期：<b>${v('认购日期')}</b>　签约日期：<b>${v('签约日期')}</b>`
  const cards = '<div class="rp-cards">'
    + `<div class="rp-card"><div class="c-l">交易状态</div><div class="c-v blue">${rpStrip(d.status.text)}</div></div>`
    + `<div class="rp-card"><div class="c-l">触发预警</div><div class="c-v ${trig.length ? 'red' : 'green'}">${trig.length} 项</div><div class="c-l">高 ${hi} · 中 ${mi} · 低 ${lo}</div></div>`
    + `<div class="rp-card"><div class="c-l">成交金额</div><div class="c-v">${v('成交总价')}</div></div>`
    + `<div class="rp-card"><div class="c-l">已回款</div><div class="c-v">${v('已回款')}</div></div>`
    + '</div>'

  const ownerSection = (d.owners && d.owners.length)
    ? `<div class="rp-h">四、业主信息<span class="rp-src">只读数据 · 来源：客户档案 / 访客登记 · 共 ${d.owners.length} 位</span></div>`
      + '<table><thead><tr><th style="width:88px;">业主类型</th><th style="width:104px;">业主标识（ID）</th><th style="width:110px;">姓名</th><th style="width:88px;">电话号码</th><th style="width:116px;">身份证号码</th><th style="width:66px;">上传身份证</th><th style="width:86px;">身份证Token</th><th style="width:106px;">来访登记标识</th></tr></thead><tbody>'
      + d.owners.map(o => `<tr><td>${escHtml(o.type)}</td><td>${escHtml(o.id)}</td><td><b>${escHtml(o.name)}</b></td><td>${escHtml(o.phone)}</td><td>${escHtml(o.idcard)}</td>`
        + `<td class="tc"><span class="tg ${o.uploaded ? 'bg-green' : 'bg-orange'}">${o.uploaded ? '已上传' : '未上传'}</span></td>`
        + `<td>${escHtml(o.token)}</td><td>${escHtml(o.visit)}</td></tr>`).join('')
      + '</tbody></table>'
      + '<div class="rp-note">业主类型为枚举字段（自然人业主 / 法人·企业业主 / 共有人 / 代理人），此处按只读方式展示；身份证号与 Token 已脱敏。是否上传身份证、来访登记标识分别关联认购实名校验与访客登记记录。</div>'
    : ''

  const chain = d.lc.map(n => `<span class="ch ${RP_STATE_C[n.state] || 'bg-gray'}">${n.name}</span>`).join('<span class="arw">→</span>')
  const lcRows = d.lc.map(n => `<tr><td class="tc"><b>${n.name}</b></td><td class="tc">${n.date}</td>`
    + `<td class="tc"><span class="tg ${RP_STATE_C[n.state] || 'bg-gray'}">${RP_STATE[n.state] || '—'}</span>${n.riskTag ? ` <span class="tg bg-red">${n.riskTag}</span>` : ''}</td>`
    + `<td>${n.sub || '—'}</td></tr>`).join('')

  let mRows = ''
  for (let i = 0; i < d.metrics.length; i += 2) {
    const a = d.metrics[i], b = d.metrics[i + 1]
    mRows += `<tr><th style="width:150px;">${a.l}</th><td class="tc"><b>${a.v}</b></td>`
      + (b ? `<th style="width:150px;">${b.l}</th><td class="tc"><b>${b.v}</b></td>` : '<th class="ph"></th><td class="ph"></td>') + '</tr>'
  }

  const alert = trig.length
    ? `<div class="rp-alert warn">⚠ 本笔交易触发 <b>${trig.length}</b> 项预警：${trig.map(r => `<b>${escHtml(r.point)}</b>（${r.level}）`).join('、')}</div>`
    : '<div class="rp-alert ok">✓ 本笔交易各项风险检查正常，未触发预警</div>'
  const catRows = cats.map(c => `<tr><td><b>${c.cat}</b></td><td class="tc">${c.rows.length} 项</td>`
    + `<td class="tc">${c.w.length ? `<span class="tg bg-red">${c.w.length} 项</span>` : '<span class="tg bg-green">0 项</span>'}</td>`
    + `<td>${c.w.length ? c.w.map(r => r.level).join(' · ') : '—'}</td></tr>`).join('')
  const rBlocks = cats.map(c => `<div class="rp-sub">${c.cat}（检查 ${c.rows.length} 项，触发 ${c.w.length} 项）</div>`
    + '<table><thead><tr><th style="width:150px;">风险点</th><th style="width:180px;">判定规则（数据口径）</th><th>本笔交易情况</th><th style="width:52px;">等级</th><th style="width:66px;">状态</th></tr></thead><tbody>'
    + c.rows.map(r => `<tr${r.state === 'risk' ? ' class="hit"' : ''}><td><b>${escHtml(r.point)}</b></td><td class="muted">${r.rule}</td><td>${r.situation}</td>`
      + `<td class="tc"><span class="tg ${RP_LV_C[r.level] || 'bg-gray'}">${r.level}</span></td>`
      + `<td class="tc"><span class="tg ${RP_ST_C[r.state] || 'bg-gray'}">${RP_ST_T[r.state] || '—'}</span></td></tr>`).join('')
    + '</tbody></table>').join('')

  const giftHTML = rpKV(d.gift.rows)
    + '<div class="rp-sub">赠送单据信息</div>' + rpKV(d.giftHead || [])
    + '<div class="rp-sub">赠送及兑现明细</div>'
    + (d.giftDetail
      ? '<table><thead><tr>' + d.giftDetail.head.map(h => `<th>${h}</th>`).join('') + '</tr></thead><tbody>'
        + d.giftDetail.rows.map(r => '<tr>' + r.map((c, i) => `<td${(i === 0 || (i >= 5 && i <= 8)) ? ' class="tc"' : ''}>${c}</td>`).join('') + '</tr>').join('')
        + '</tbody></table><div class="rp-note">' + d.giftDetail.extra + '</div>'
      : '<div class="rp-note">—（无有效的赠送及兑现明细）</div>')
    + `<div class="rp-note">${d.giftNote}</div>`

  const trigRows = trig.length
    ? '<table><thead><tr><th style="width:34px;">序号</th><th style="width:68px;">风险类别</th><th style="width:110px;">风险点</th><th style="width:44px;">等级</th><th style="width:56px;">状态</th><th style="width:290px;">本笔交易情况</th><th style="width:180px;">判定规则（数据口径）</th></tr></thead><tbody>'
      + trig.map((r, i) => `<tr class="hit"><td class="tc">${i + 1}</td><td>${r.cat}</td><td><b>${escHtml(r.point)}</b></td>`
        + `<td class="tc"><span class="tg ${RP_LV_C[r.level] || 'bg-gray'}">${r.level}</span></td>`
        + `<td class="tc"><span class="tg ${RP_ST_C[r.state] || 'bg-gray'}">${RP_ST_T[r.state] || '—'}</span></td>`
        + `<td>${r.situation}</td><td class="muted">${r.rule}</td></tr>`).join('')
      + '</tbody></table>'
    : ''
  const trigSection = `<div class="rp-h">一、触发预警项<span class="rp-src">共检查 ${d.risks.length} 项 · 触发 ${trig.length} 项（高 ${hi} · 中 ${mi} · 低 ${lo}）</span></div>`
    + (trig.length
      ? `<div class="rp-alert warn">⚠ 本笔交易触发 <b>${trig.length}</b> 项预警：${trig.map(r => `<b>${escHtml(r.point)}</b>（${r.level}）`).join('、')}。明细如下：</div>` + trigRows
        + '<div class="rp-note">等级口径：高＝须立即处理并上报；中＝限期整改；低＝提示关注。完整风险检查结果见「八、风险指标」。</div>'
      : '<div class="rp-alert ok">✓ 本笔交易触发预警 0 项，各项风险检查正常。完整风险检查结果见「八、风险指标」。</div>')

  const body = '<div class="rp-doc">'
    + '<div class="rp-head"><div><div class="rp-brand">📊 和喜销售系统</div><div class="rp-title">交易全周期分析报告</div></div>'
    + `<div class="rp-meta">报告编号：${rpNo}<br>生成时间：${gen}<br>报告对象：${d.txNo}</div></div>`
    + `<div class="rp-sum">${summary}</div>` + cards + trigSection
    + `<div class="rp-h">二、房源信息<span class="rp-src">数据来源：房源查询</span></div>` + rpKV(d.house)
    + `<div class="rp-h">三、交易信息<span class="rp-src">数据来源：认购 / 签约</span></div>` + rpKV(d.txInfo)
    + (d.remark ? `<div class="rp-note"><b>其他说明：</b>${String(d.remark).replace(/</g, "&lt;")}</div>` : "")
    + ownerSection
    + '<div class="rp-h">五、交易全周期链路<span class="rp-src">节点状态随实际办理进度自动流转</span></div>'
    + `<div class="rp-chain">${chain}</div>`
    + '<table><thead><tr><th style="width:80px;">节点</th><th style="width:96px;">日期</th><th style="width:178px;">状态</th><th>说明</th></tr></thead><tbody>' + lcRows + '</tbody></table>'
    + '<div class="rp-note">节点状态口径：已完成 / 当前进行节点 / 停留·有欠款未清 / 缺失（应办未办）/ 未到达；触发风险以节点上红色标签（如"欠款未清"）标注。</div>'
    + `<div class="rp-h">六、交易指标<span class="rp-src">由交易节点数据计算</span></div><table><tbody>${mRows}</tbody></table>`
    + '<div class="rp-h">七、渠道及来访记录<span class="rp-src">报备 / 来访 / 排号 / 认购 · 按时间顺序拉通</span></div>'
    + '<table><thead><tr><th style="width:150px;">时间</th><th style="width:100px;">类型</th><th>内容</th></tr></thead><tbody>'
    + ((d.channelRecords || []).map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('') || '<tr><td colspan="3" class="tc">暂无记录</td></tr>')
    + '</tbody></table>'
    + `<div class="rp-h">八、风险指标<span class="rp-src">共检查 ${d.risks.length} 项 · 触发 ${trig.length} 项</span></div>`
    + alert
    + '<div class="rp-sub">风险分类汇总</div>'
    + '<table><thead><tr><th style="width:120px;">风险类别</th><th style="width:90px;">检查项数</th><th style="width:90px;">触发预警</th><th>预警等级</th></tr></thead><tbody>' + catRows + '</tbody></table>'
    + '<div class="rp-sub">预警明细（按类别下探）</div>' + rBlocks
    // 销售赠送章节：接口暂未提供明细，先隐藏（待接口就绪后恢复）
    // + `<div class="rp-h">八、销售赠送<span class="rp-src">数据来源：销售赠送平台，按认购唯一标识关联</span></div>` + giftHTML
    + '<div class="rp-foot">'
    + '<div><b>数据来源：</b>交易 / 认购数据（ERP）、房源数据（房源查询）、业主信息（客户档案 / 访客登记）、销售赠送数据（销售赠送平台）。</div>'
    + '<div><b>报告说明：</b>本报告按"交易"维度自动生成，内容与系统「交易详情」页面展示数据完全一致，除系统已录入数据外不含任何人工调整数据。交易维度规则：同一房源退房后再售，计为两笔独立交易。</div>'
    + '</div>'
    + '</div>'

  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><title>交易全周期分析报告 - ${d.txNo}</title><style>${rpCSS()}</style></head><body>${body}</body></html>`
}
