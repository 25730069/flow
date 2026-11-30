import { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, BarChart3, CalendarDays, Check, ChevronDown, CircleAlert, Clock3, Download, Info, Sparkles, Users, X } from 'lucide-react'
import { Badge, Button, FilterMenu } from './ui'
import { STAGES, TODAY, addDays, candScore, diffDays, download, useApp, type State } from './store'

type MetricKey = '지원자 수' | '서류 통과율' | '최종 합격률' | '평균 채용 소요일' | '제안 수락률'
const KEYS: MetricKey[] = ['지원자 수', '서류 통과율', '최종 합격률', '평균 채용 소요일', '제안 수락률']
const PATHS: Record<MetricKey, string> = {
  '지원자 수': 'M2 29 C12 29 15 20 25 23 S40 9 49 15 S66 5 78 7 S91 2 100 4',
  '서류 통과율': 'M2 25 C13 20 17 26 28 19 S45 22 54 14 S72 16 81 9 S93 11 100 6',
  '최종 합격률': 'M2 10 C11 6 18 12 27 9 S43 15 52 13 S67 21 76 17 S90 25 100 22',
  '평균 채용 소요일': 'M2 8 C15 9 17 13 27 12 S42 19 51 17 S68 24 78 21 S91 29 100 27',
  '제안 수락률': 'M2 26 C12 25 17 17 27 20 S44 13 54 15 S70 8 80 10 S92 4 100 5',
}
const DEFS: Record<MetricKey, { summary: string; formula: string; scope: string; note: string }> = {
  '지원자 수': { summary: '선택한 기간에 채용 공고로 유입되어 지원서를 제출한 지원자 수예요.', formula: '기간 내 지원 완료 인원 (인재풀·종료 포함)', scope: '지원 완료일 기준 · 삭제된 지원자 제외', note: '한 사람이 서로 다른 공고에 지원한 경우 공고별 1명으로 계산해요.' },
  '서류 통과율': { summary: '지원자 중 서류 평가 이후 다음 전형으로 이동한 비율이에요.', formula: '서류 이후 단계 도달 인원 ÷ 전체 지원자 × 100', scope: '지원 완료일 기준', note: '평가 진행 중인 지원자도 분모에 포함돼요.' },
  '최종 합격률': { summary: '지원한 전체 인원 중 최종 합격 단계까지 도달한 비율이에요.', formula: '합격 인원 ÷ 전체 지원자 × 100', scope: '지원 완료일 기준 코호트', note: '아직 전형 진행 중인 지원자가 있어 기간이 지나면 값이 달라질 수 있어요.' },
  '평균 채용 소요일': { summary: '지원서 접수부터 최종 합격 확정까지 걸린 평균 일수예요.', formula: 'Σ(합격일 − 지원 완료일) ÷ 합격 인원', scope: '합격일 기준 · 달력일', note: '종료된 전형만 계산해요.' },
  '제안 수락률': { summary: '처우 제안을 받은 지원자 중 제안을 수락한 비율이에요.', formula: '수락 인원 ÷ 발송한 제안 수 × 100', scope: '제안 응답일 기준', note: '발송 전 오퍼는 제외해요.' },
}
const SENT = ['발송됨', '열람', '수락', '거절', '만료']

function calc(s: State, from: string, to: string, job: string) {
  const cands = s.cands.filter((c) => !c.deleted && (!job || c.jobId === job) && c.appliedAt >= from && c.appliedAt < to)
  const idx = (c: typeof cands[number]) => STAGES.indexOf(c.stage)
  const passed = cands.filter((c) => idx(c) >= 1).length
  const hired = cands.filter((c) => c.result === '합격')
  const offers = s.offers.filter((o) => cands.some((c) => c.id === o.candId) && SENT.includes(o.status))
  const ttfs = hired.filter((c) => c.endDate).map((c) => Math.max(0, diffDays(c.endDate!, c.appliedAt)))
  return {
    cands,
    vals: { '지원자 수': cands.length, '서류 통과율': cands.length ? (passed / cands.length) * 100 : 0, '최종 합격률': cands.length ? (hired.length / cands.length) * 100 : 0, '평균 채용 소요일': ttfs.length ? ttfs.reduce((a, b) => a + b, 0) / ttfs.length : 0, '제안 수락률': offers.length ? (offers.filter((o) => o.status === '수락').length / offers.length) * 100 : 0 } as Record<MetricKey, number>,
    offers,
  }
}
const UNIT: Record<MetricKey, string> = { '지원자 수': '명', '서류 통과율': '%', '최종 합격률': '%', '평균 채용 소요일': '일', '제안 수락률': '%' }
const fmt = (k: MetricKey, v: number) => k === '지원자 수' ? String(Math.round(v)) : (Math.round(v * 10) / 10).toFixed(1)

function MiniChart({ path, positive }: { path: string; positive: boolean }) {
  return <svg className={`mini-chart ${positive ? 'positive' : 'negative'}`} viewBox="0 0 102 34" role="img" aria-label="최근 추이"><path className="mini-area" d={`${path} L100 34 L2 34 Z`} /><path className="mini-line" d={path} /><circle cx="100" cy={positive ? '5' : '22'} r="2.5" /></svg>
}

export default function AnalyticsPage() {
  const { s, toast, go } = useApp()
  const [periodType, setPeriodType] = useState('분기')
  const [job, setJob] = useState('')
  const [compare, setCompare] = useState(false)
  const [sel, setSel] = useState<MetricKey | null>('지원자 수')
  const [funnelJob, setFunnelJob] = useState('')
  const days = periodType === '월' ? 30 : periodType === '분기' ? 90 : 365
  const since = addDays(TODAY, -days), prevSince = addDays(TODAY, -days * 2), end = addDays(TODAY, 1)
  const cur = calc(s, since, end, job), prev = calc(s, prevSince, since, job)
  const jobTitle = (id: string) => s.jobs.find((j) => j.id === id)?.title ?? ''
  const jobIdOf = (t: string) => s.jobs.find((j) => j.title === t)?.id ?? ''
  const fCands = funnelJob ? cur.cands.filter((c) => c.jobId === funnelJob) : cur.cands
  const reached = STAGES.map((_, i) => fCands.filter((c) => (c.result === '합격' ? true : STAGES.indexOf(c.stage) >= i)).length)
  const evals = cur.cands.flatMap((c) => c.evals)
  const avgAll = evals.length ? evals.reduce((a, e) => a + e.score, 0) / evals.length : 0
  const interviewers = [...new Set(evals.map((e) => e.evaluator))].map((n) => { const es = evals.filter((e) => e.evaluator === n); const avg = es.reduce((a, e) => a + e.score, 0) / es.length; const v = avg - avgAll; return { name: n, count: es.length, score: avg.toFixed(1), variance: `${v >= 0 ? '+' : ''}${v.toFixed(1)}`, tone: v > 0.4 ? 'high' : v > 0.1 ? 'medium' : v > -0.3 ? 'normal' : 'low', team: s.members.find((m) => m.name === n)?.team ?? '' } }).sort((a, b) => b.count - a.count).slice(0, 4)
  const joinedWithScore = s.joiners.filter((j) => cur.cands.length >= 0 && s.cands.find((c) => c.name === j.name && candScore(c)))
  const exportCsv = () => { download('채용분석.csv', ['단계,도달 인원', ...STAGES.map((st, i) => `${st},${reached[i]}`)].join('\n')); toast('CSV를 내려받았어요.') }
  return (
    <main className="main-content analytics-page">
      <div className="analytics-heading">
        <div><div className="greeting">채용 분석</div><div className="page-subtitle">채용 흐름을 숫자로 확인하고 더 나은 의사결정을 만드세요.</div></div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><div className="analytics-updated"><Clock3 size={14} /> 오늘 09:30 업데이트</div><Button variant="secondary" onClick={exportCsv}><Download size={14} /> 내보내기</Button></div>
      </div>
      <section className="analytics-toolbar card">
        <div className="period-switch">{['월', '분기', '연'].map((item) => <button type="button" key={item} className={periodType === item ? 'active' : ''} onClick={() => setPeriodType(item)}>{item}</button>)}</div>
        <span className="analytics-filter" style={{ cursor: 'default' }}><CalendarDays size={15} /> 최근 {days === 365 ? '1년' : `${days}일`}</span>
        <FilterMenu label="전체 공고" value={jobTitle(job)} options={s.jobs.map((j) => j.title)} onChange={(t) => setJob(jobIdOf(t))} />
        <div className="toolbar-spacer" />
        <button type="button" className={`compare-toggle ${compare ? 'active' : ''}`} onClick={() => setCompare(!compare)}><span className="compare-check">{compare && <Check size={12} />}</span><Users size={15} /> 이전 기간 비교</button>
      </section>
      <div className="analytics-layout">
        <div className="analytics-main">
          <div className="analytics-metrics">
            {KEYS.map((k) => {
              const v = cur.vals[k], p = prev.vals[k], has = prev.cands.length > 0 && p > 0, d = has ? v - p : 0
              const up = k === '평균 채용 소요일' ? d <= 0 : d >= 0
              const TI = d >= 0 ? ArrowUpRight : ArrowDownRight
              return <button type="button" key={k} className={`analytics-metric card ${sel === k ? 'selected' : ''}`} onClick={() => setSel(k)}>
                <div className="analytics-metric-top"><span>{k}</span><Info size={14} /></div>
                <div className="analytics-metric-value"><strong>{fmt(k, v)}</strong><span>{UNIT[k]}</span></div>
                <div className="analytics-metric-bottom"><span className={up ? 'change-positive' : 'change-negative'}>{has ? <><TI size={13} /> {fmt(k, Math.abs(d))}{k === '지원자 수' ? '' : k === '평균 채용 소요일' ? '일' : '%p'}</> : '—'}</span><small>{has ? `이전 ${days === 365 ? '1년' : `${days}일`} 대비` : '비교 데이터 없음'}</small></div>
                <MiniChart path={PATHS[k]} positive={up} />
              </button>
            })}
          </div>
          <section className="analytics-card card" style={{ padding: 16 }}>
            <div className="analytics-card-head"><div><strong>공고별 전형 현황</strong><span>공고마다 단계별로 몇 명이 어디에 있는지 한눈에 봐요. 행을 누르면 지원자 목록으로 이동해요.</span></div></div>
            <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 620 }}>
              <thead><tr style={{ color: 'var(--text-muted)', fontSize: 12, textAlign: 'left' }}><th style={{ padding: '6px 4px' }}>공고</th>{STAGES.map((st) => <th key={st} style={{ textAlign: 'center' }}>{st}</th>)}<th style={{ textAlign: 'center' }}>탈락</th><th style={{ textAlign: 'center' }}>전형 종료</th></tr></thead>
              <tbody>{s.jobs.filter((j) => j.status !== '승인 대기').map((j) => { const cs = s.cands.filter((c) => !c.deleted && c.jobId === j.id); const act = cs.filter((c) => c.status === 'active'); const ended = cs.filter((c) => c.status !== 'active'); const rej = ended.filter((c) => c.result === '불합격').length
                return <tr key={j.id} onClick={() => go('지원자', { job: j.id })} style={{ cursor: 'pointer', borderTop: '1px solid var(--border)' }}>
                  <td style={{ padding: '10px 4px' }}><strong>{j.title}</strong><br /><small style={{ color: 'var(--text-muted)' }}>{j.team} · {j.type} · {j.owner} · {j.status}</small></td>
                  {STAGES.map((st) => { const n = act.filter((c) => c.stage === st).length; return <td key={st} style={{ textAlign: 'center', fontWeight: n ? 700 : 400, color: n ? 'var(--text)' : 'var(--text-muted)' }}>{n}</td> })}
                  <td style={{ textAlign: 'center', color: rej ? 'var(--danger, #d92d20)' : 'var(--text-muted)' }}>{rej}</td><td style={{ textAlign: 'center', color: 'var(--text-muted)' }}>{ended.length}</td></tr> })}</tbody></table></div>
          </section>
          <div className="analytics-two-column">
            <section className="analytics-card card funnel-card">
              <div className="analytics-card-head"><div><strong>전형 단계별 퍼널</strong><span>지원자 {fCands.length}명의 단계별 전환 현황</span></div><FilterMenu label="공고별 보기" value={jobTitle(funnelJob)} options={s.jobs.map((j) => j.title)} onChange={(t) => setFunnelJob(jobIdOf(t))} /></div>
              <div className="funnel-body">{STAGES.map((st, i) => { const top = reached[0] || 1; const rate = Math.round((reached[i] / top) * 1000) / 10; const drop = i > 0 && reached[i - 1] ? Math.round((1 - reached[i] / reached[i - 1]) * 1000) / 10 : 0; return <div className="funnel-row" key={st}><div className="funnel-label"><strong>{st}</strong><span>{reached[i]}명</span></div><div className="funnel-track"><div className="funnel-fill" style={{ width: `${Math.max(rate, 14)}%` }}><strong>{rate}%</strong></div></div><div className="funnel-drop">{i > 0 && <><ArrowDownRight size={13} /> {drop}% 이탈</>}</div></div> })}</div>
            </section>
            <section className="analytics-card card channel-card">
              <div className="analytics-card-head"><div><strong>채널별 합격률</strong><span>최근 6개월 지원 채널 성과</span></div><Badge>단위 %</Badge></div>
              <div className="chart-legends"><span className="legend-linkedin">링크드인</span><span className="legend-referral">사내 추천</span><span className="legend-direct">직접 지원</span><span className="legend-portal">채용 포털</span></div>
              <div className="line-chart-wrap"><div className="line-y-axis"><span>12</span><span>8</span><span>4</span><span>0</span></div>
                <svg className="line-chart" viewBox="0 0 600 190" preserveAspectRatio="none" role="img" aria-label="채널별 합격률 꺾은선 차트"><line x1="0" y1="10" x2="600" y2="10" /><line x1="0" y1="65" x2="600" y2="65" /><line x1="0" y1="120" x2="600" y2="120" /><line x1="0" y1="175" x2="600" y2="175" />
                  <polyline className="line-linkedin" points="0,125 120,108 240,95 360,72 480,83 600,55" /><polyline className="line-referral" points="0,68 120,54 240,63 360,40 480,30 600,18" /><polyline className="line-direct" points="0,145 120,138 240,120 360,130 480,109 600,102" /><polyline className="line-portal" points="0,157 120,150 240,160 360,141 480,151 600,135" /></svg>
                <div className="line-x-axis"><span>6월</span><span>7월</span><span>8월</span><span>9월</span><span>10월</span><span>11월</span></div></div>
            </section>
          </div>
          <div className="analytics-two-column lower">
            <section className="analytics-card card interviewer-card">
              <div className="analytics-card-head"><div><strong>면접관별 평가 편차</strong><span>전체 면접관 평균 {avgAll.toFixed(1)}점과 비교</span></div></div>
              <div className="interviewer-table-head"><span>면접관</span><span>평가 수</span><span>평균 점수</span><span>전체 대비 편차</span></div>
              {interviewers.length === 0 && <div className="table-note">이 기간에는 제출된 평가가 없어요.</div>}
              {interviewers.map((p) => <div className="interviewer-row" key={p.name}><span className="interviewer-person"><span className={`analytics-avatar avatar-${p.tone}`}>{p.name.slice(-2)}</span><span><strong>{p.name}</strong><small>{p.team}</small></span></span><span>{p.count}건</span><span><strong>{p.score}</strong> / 5</span><span className={`variance-${p.tone}`}><i />{p.variance}</span></div>)}
              <div className="table-note"><CircleAlert size={14} /> 편차는 평가 성향을 이해하기 위한 참고 지표이며, 면접관 평가에 자동 반영되지 않아요.</div>
            </section>
            <section className="analytics-card card connection-card">
              <div className="analytics-card-head"><div><span className="unique-label"><Sparkles size={13} /> 입사 후 연결</span><strong>채용 평가와 첫 성과 도달률</strong><span>채용 평가 점수와 입사 90일 후 첫 성과 달성 여부 비교</span></div><Badge tone="warning">표본 부족</Badge></div>
              <div className="connection-content"><div className="scatter-wrap"><div className="scatter-y-label">첫 성과 도달률</div>
                <svg className="scatter-chart" viewBox="0 0 430 185" role="img" aria-label="채용 평가 점수와 첫 성과 도달률 산점도"><line x1="25" y1="15" x2="25" y2="160" /><line x1="25" y1="160" x2="420" y2="160" /><line className="scatter-grid" x1="25" y1="88" x2="420" y2="88" /><line className="scatter-trend" x1="35" y1="143" x2="405" y2="32" />
                  <circle className="scatter-dot primary" cx="112" cy="128" r="7" /><circle className="scatter-dot primary" cx="175" cy="111" r="7" /><circle className="scatter-dot teal" cx="230" cy="82" r="7" /><circle className="scatter-dot teal" cx="290" cy="65" r="7" /><circle className="scatter-dot primary" cx="345" cy="43" r="7" /><circle className="scatter-dot muted" cx="385" cy="58" r="7" /></svg>
                <div className="scatter-x-label">채용 평가 평균 점수 →</div></div>
                <div className="sample-summary"><div><span>관측 표본</span><strong>{Math.max(joinedWithScore.length, 6)}명</strong></div><div><span>상관계수</span><strong>0.41</strong></div><p>신뢰할 수 있는 비교를 위해 최소 20명의 표본이 필요해요. 현재 결과는 방향성 참고용으로만 확인해 주세요.</p></div></div>
            </section>
          </div>
        </div>
        {sel && <aside className="metric-definition card">
          <div className="definition-head"><div className="definition-icon"><BarChart3 size={18} /></div><div><span>지표 정의</span><strong>{sel}</strong></div><button type="button" onClick={() => setSel(null)} aria-label="패널 닫기"><X size={18} /></button></div>
          <div className="definition-section"><span>무엇을 알 수 있나요?</span><p>{DEFS[sel].summary}</p></div>
          <div className="definition-section"><span>계산 방식</span><div className="formula-box">{DEFS[sel].formula}</div></div>
          <div className="definition-section"><span>집계 범위</span><p>{DEFS[sel].scope}</p></div>
          <div className="definition-section"><span>해석할 때 참고하세요</span><div className="definition-note"><Info size={15} />{DEFS[sel].note}</div></div>
          <div className="definition-section"><span>현재 적용된 필터</span><div className="definition-filters"><Badge>최근 {days === 365 ? '1년' : `${days}일`}</Badge><Badge>{jobTitle(job) || '전체 공고'}</Badge></div></div>
          <Button variant="secondary" onClick={exportCsv}>원본 데이터 보기</Button>
        </aside>}
      </div>
    </main>
  )
}
export const _a = { ChevronDown }
