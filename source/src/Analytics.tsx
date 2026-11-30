import { useState } from 'react'
import { Download } from 'lucide-react'
import { Badge, Button, Select } from './ui'
import { Head, Meter, Notice, Page, Panel, Stat, Tabs } from './kit'
import { STAGES, TODAY, addDays, candScore, diffDays, download, jobOf, useApp } from './store'

const DEFS: Record<string, { name: string; formula: string; note: string }> = {
  apply: { name: '지원자 수', formula: '선택 기간·공고의 전체 지원자 수', note: '인재풀·종료 포함' },
  pass: { name: '서류 통과율', formula: '서류 평가 이후 단계에 도달한 지원자 ÷ 지원자 전체', note: '지원 접수 단계는 분모에서 제외' },
  accept: { name: '오퍼 수락률', formula: '수락한 오퍼 ÷ 발송한 오퍼', note: '발송 전 오퍼는 제외' },
  ttf: { name: '평균 채용 기간', formula: '지원일 → 합격(수락)일 평균 일수', note: '합격 처리된 지원자 기준' },
}

export default function AnalyticsPage() {
  const { s, toast } = useApp()
  const [job, setJob] = useState('')
  const [period, setPeriod] = useState('90')
  const [def, setDef] = useState<string>('apply')
  const [tab, setTab] = useState('퍼널')
  const since = addDays(TODAY, -Number(period))
  const cands = s.cands.filter((c) => (!job || c.jobId === job) && c.appliedAt >= since)
  const idx = (c: typeof cands[number]) => STAGES.indexOf(c.stage)
  const reached = STAGES.map((st, i) => cands.filter((c) => c.status === 'ended' && c.result === '합격' ? true : idx(c) >= i).length)
  const passBase = cands.filter((c) => idx(c) > 0 || c.status !== 'active').length
  const passRate = cands.length ? Math.round((cands.filter((c) => idx(c) >= 1).length / cands.length) * 100) : 0
  const offers = s.offers.filter((o) => cands.some((c) => c.id === o.candId) && ['발송됨', '열람', '수락', '거절', '만료'].includes(o.status))
  const acc = offers.length ? Math.round((offers.filter((o) => o.status === '수락').length / offers.length) * 100) : 0
  const hired = cands.filter((c) => c.result === '합격' && c.endDate)
  const ttf = hired.length ? Math.round(hired.reduce((a, c) => a + diffDays(c.endDate!, c.appliedAt), 0) / hired.length) : 0
  const vals: Record<string, string> = { apply: `${cands.length}명`, pass: `${passRate}%`, accept: offers.length ? `${acc}%` : '-', ttf: hired.length ? `${ttf}일` : '-' }
  const byJob = s.jobs.map((j) => { const cs = cands.filter((c) => c.jobId === j.id); return { j, n: cs.length, active: cs.filter((c) => c.status === 'active').length, hired: cs.filter((c) => c.result === '합격').length, avg: cs.filter((c) => candScore(c)).length ? Math.round((cs.reduce((a, c) => a + (candScore(c) ?? 0), 0) / cs.filter((c) => candScore(c)).length) * 10) / 10 : 0 } })
  const evals = cands.flatMap((c) => c.evals)
  const evaluators = [...new Set([...cands.flatMap((c) => c.evaluators)])].map((n) => { const assigned = cands.filter((c) => c.status === 'active' && c.evaluators.includes(n)).length; const done = cands.filter((c) => c.status === 'active' && c.evals.some((e) => e.evaluator === n && e.stage === c.stage)).length; return { n, assigned, done, avg: evals.filter((e) => e.evaluator === n).length ? Math.round((evals.filter((e) => e.evaluator === n).reduce((a, e) => a + e.score, 0) / evals.filter((e) => e.evaluator === n).length) * 10) / 10 : 0 } })
  const ended = cands.filter((c) => c.status !== 'active' && c.result !== '합격')
  const reasons = Object.entries(ended.reduce<Record<string, number>>((a, c) => { const k = c.endReason ?? '기타'; a[k] = (a[k] ?? 0) + 1; return a }, {})).sort((a, b) => b[1] - a[1])
  const max = Math.max(1, ...reached)
  return (
    <Page>
      <Head title="채용 분석" sub="공고별 퍼널과 평가 현황을 보고, 병목 단계를 찾아보세요."
        actions={<><Select value={job} onChange={setJob} placeholder="전체 공고" options={s.jobs.map((j) => ({ value: j.id, label: j.title }))} /><div className="segmented">{[['30', '30일'], ['90', '90일'], ['365', '1년']].map(([v, l]) => <button type="button" key={v} className={period === v ? 'active' : ''} onClick={() => setPeriod(v)}>{l}</button>)}</div>
          <Button onClick={() => { download('채용분석.csv', ['단계,도달 인원', ...STAGES.map((st, i) => `${st},${reached[i]}`)].join('\n')); toast('CSV를 내려받았어요.') }}><Download size={14} />내보내기</Button></>} />
      <div className="x-grid4" style={{ marginBottom: 20 }}>
        {Object.keys(DEFS).map((k) => <Stat key={k} label={DEFS[k].name} value={vals[k]} note="지표 정의 보기" onClick={() => setDef(k)} />)}
      </div>
      <Notice>
        <strong>{DEFS[def].name}</strong> — {DEFS[def].formula}. <span className="x-muted">{DEFS[def].note}</span>
      </Notice>
      <div style={{ height: 16 }} />
      <Tabs value={tab} onChange={setTab} tabs={['퍼널', '공고별', '평가 현황', '탈락 사유']} />
      {tab === '퍼널' && <Panel title="전형 퍼널" sub={`${cands.length}명 · 단계에 도달한 누적 인원`}>
        <div className="x-chart">{STAGES.map((st, i) => <div key={st}><b>{reached[i]}</b><i style={{ height: `${(reached[i] / max) * 100}%` }} /><span style={{ textAlign: 'center' }}>{st}</span></div>)}</div>
        <p className="x-muted x-small" style={{ marginBottom: 0 }}>전환율이 가장 낮은 구간: {(() => { let w = 1, mi = 1; for (let i = 1; i < reached.length; i++) { const r = reached[i - 1] ? reached[i] / reached[i - 1] : 1; if (r < w) { w = r; mi = i } } return `${STAGES[mi - 1]} → ${STAGES[mi]} (${Math.round(w * 100)}%)` })()}</p>
      </Panel>}
      {tab === '공고별' && <Panel flush title="공고별 현황"><table className="x-table"><thead><tr><th>공고</th><th>팀</th><th>지원자</th><th>진행 중</th><th>합격</th><th>평균 점수</th></tr></thead><tbody>{byJob.map(({ j, n, active, hired: h, avg }) => <tr key={j.id}><td className="x-strong">{j.title}</td><td>{j.team}</td><td>{n}</td><td>{active}</td><td>{h}</td><td>{avg ? <span className="x-score">{avg}</span> : '—'}</td></tr>)}</tbody></table></Panel>}
      {tab === '평가 현황' && <Panel flush title="평가자별 제출 현황"><table className="x-table"><thead><tr><th>평가자</th><th>할당</th><th>제출</th><th>제출률</th><th>평균 점수</th></tr></thead><tbody>{evaluators.map((e) => <tr key={e.n}><td className="x-strong">{e.n}</td><td>{e.assigned}</td><td>{e.done}</td><td style={{ width: 200 }}><Meter value={e.assigned ? (e.done / e.assigned) * 100 : 0} tone={e.assigned && e.done / e.assigned < .5 ? 'warn' : undefined} /></td><td>{e.avg || '—'}</td></tr>)}</tbody></table></Panel>}
      {tab === '탈락 사유' && <Panel title="종료 사유">{reasons.length === 0 ? <p className="x-muted">종료된 지원자가 없어요.</p> : <ul className="x-list">{reasons.map(([r, n]) => <li key={r}><div className="x-row between"><span>{r}</span><Badge>{n}명</Badge></div><Meter value={(n / ended.length) * 100} /></li>)}</ul>}</Panel>}
      <div className="x-muted x-small" style={{ marginTop: 14 }}>{passBase}명 기준 · {jobOf(s, job)?.title ?? '전체 공고'} · 최근 {period}일</div>
    </Page>
  )
}
