import { useState } from 'react'
import { ArrowLeft, CircleAlert, FileText, Plus, Sparkles, X } from 'lucide-react'
import { Avatar, Badge, Button, Drawer, Empty, Select, toneOf } from './ui'
import { analyze, type Cell } from './fit'
import { internPeriod, jobOf, useApp } from './store'

const CELL: Record<Cell['status'], { bg: string; bd: string; fg: string }> = {
  확인됨: { bg: 'var(--teal-soft)', bd: 'var(--teal)', fg: 'var(--text)' },
  '일부 확인': { bg: 'var(--warning-soft)', bd: 'var(--warning)', fg: 'var(--text)' },
  '추가 확인 필요': { bg: 'transparent', bd: 'var(--border)', fg: 'var(--text-muted)' },
}

export default function ComparePage() {
  const { s, route, go, toast } = useApp()
  const ids = (route.params.ids ?? '').split(',').filter(Boolean)
  const picked = ids.map((id) => s.cands.find((c) => c.id === id && !c.deleted)).filter((c): c is NonNullable<typeof c> => !!c)
  const jobId = picked[0]?.jobId
  const job = jobId ? jobOf(s, jobId) : undefined
  const [view, setView] = useState<null | { cand: string; skill: string }>(null)
  if (!job || picked.length === 0) return <main className="main-content recruitment-page"><Empty title="비교할 지원자를 선택해 주세요" text="지원자 목록에서 같은 공고의 지원자를 2~4명 체크하면 비교할 수 있어요." action={<Button variant="primary" onClick={() => go('지원자')}>지원자 목록으로</Button>} /></main>
  const cands = picked.filter((c) => c.jobId === job.id).slice(0, 4)
  const { reqs, fits, summary } = analyze(s, job, cands)
  const same = s.cands.filter((c) => !c.deleted && c.status === 'active' && c.jobId === job.id && !cands.some((x) => x.id === c.id))
  const setIds = (next: string[]) => go('지원자 비교', { ids: next.join(',') })
  const byId = (id: string) => fits.find((f) => f.cand.id === id)!
  const cur = view ? byId(view.cand) : null
  const curCell = view && cur ? cur.cells[reqs.findIndex((r) => r.skill === view.skill)] : null
  const period = internPeriod(job)
  return (
    <main className="main-content recruitment-page">
      <button type="button" className="back-link" onClick={() => go('지원자', { job: job.id })}><ArrowLeft size={16} /> 지원자 목록</button>
      <div className="recruit-heading"><div><div className="greeting">지원자 비교</div><div className="page-subtitle">{job.title} · 선택한 지원자 {cands.length}명을 직무 요구 역량 기준으로 비교해요.</div></div>
        {cands.length < 4 && same.length > 0 && <div style={{ minWidth: 220 }}><Select value="" placeholder="지원자 추가" onChange={(v) => setIds([...cands.map((c) => c.id), v])} options={same.map((c) => ({ value: c.id, label: `${c.name} · ${c.stage}` }))} /></div>}</div>

      <section className="card" style={{ padding: 18, marginBottom: 14 }}>
        <div className="wizard-section-title"><strong>지금 채용하는 직무</strong><span>비교는 이 직무가 필요로 하는 업무와 역량을 기준으로 해요.</span></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 14, fontSize: 13 }}>
          <div><small style={{ color: 'var(--text-muted)' }}>필요한 업무·분야</small><div style={{ fontWeight: 650 }}>{job.need || job.title}</div></div>
          <div><small style={{ color: 'var(--text-muted)' }}>채용 형태 · 인원</small><div style={{ fontWeight: 650 }}>{job.type} · {job.headcount}명{period && <><br /><span style={{ fontWeight: 400 }}>{period}</span></>}</div></div>
          <div><small style={{ color: 'var(--text-muted)' }}>평가 기준</small><div style={{ fontWeight: 650 }}>{job.preset}</div></div>
          <div><small style={{ color: 'var(--text-muted)' }}>맡게 될 업무</small><div>{job.duties.slice(0, 3).map((d) => <div key={d} style={{ fontSize: 12 }}>· {d}</div>)}</div></div>
        </div>
      </section>

      <section className="card" style={{ padding: 18, marginBottom: 14, borderColor: 'var(--primary)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><Badge tone="ai"><Sparkles size={11} /> AI 직무 적합 분석</Badge><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>점수가 아니라 근거로 설명해요. 판단과 확정은 담당자가 해요.</span></div>
        <div style={{ fontSize: 15, fontWeight: 650, marginBottom: 12 }}>{summary}</div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(fits.length, 2)}, minmax(0,1fr))`, gap: 12 }}>
          {fits.map((f) => <article key={f.cand.id} className="card" style={{ padding: 14, background: f.rank === 1 && fits.length > 1 ? 'var(--primary-soft)' : undefined }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Badge tone={f.rank === 1 ? 'indigo' : 'neutral'}>{f.rank}순위 검토</Badge><Avatar name={f.cand.name} tone={toneOf(f.cand.name)} /><strong>{f.cand.name}</strong><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{f.cand.stage}</span></div>
            <div style={{ marginTop: 8, fontSize: 13 }}>{f.reasons.map((r) => <div key={r}>· {r}</div>)}</div>
            {f.gaps.length > 0 && <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-muted)' }}><CircleAlert size={12} /> 더 확인할 점: {f.gaps.join(', ')}</div>}
            <div style={{ marginTop: 8, fontSize: 12 }}><strong>면접에서 확인하면 좋은 질문</strong>{f.questions.map((q) => <div key={q}>· {q}</div>)}</div>
            <div style={{ marginTop: 10, display: 'flex', gap: 8 }}><Button variant="secondary" onClick={() => go('지원자', { id: f.cand.id })}>지원자 상세</Button><Button variant="ghost" onClick={() => toast('질문을 면접 준비에 추가했어요.')}>질문 담기</Button></div>
          </article>)}
        </div>
      </section>

      <section className="card" style={{ padding: 18 }}>
        <div className="wizard-section-title"><strong>역량 비교</strong><span>칸을 누르면 근거를 볼 수 있어요. 점선 칸은 아직 확인되지 않은 역량이에요.</span></div>
        <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 8, minWidth: 560 }}>
          <thead><tr><th style={{ textAlign: 'left', fontSize: 12, color: 'var(--text-muted)', width: 150 }}>직무 요구 역량</th>{fits.map((f) => <th key={f.cand.id} style={{ textAlign: 'left' }}><div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Avatar name={f.cand.name} tone={toneOf(f.cand.name)} /><span><strong style={{ fontSize: 13 }}>{f.cand.name}</strong><br /><small style={{ color: 'var(--text-muted)', fontWeight: 400 }}>{f.cand.stage}{f.avg ? ` · 평균 ${f.avg}` : ''}</small></span>{cands.length > 1 && <button type="button" aria-label="비교에서 제외" onClick={() => setIds(cands.filter((c) => c.id !== f.cand.id).map((c) => c.id))} style={{ marginLeft: 'auto', color: 'var(--text-muted)', background: 'transparent' }}><X size={14} /></button>}</div></th>)}</tr></thead>
          <tbody>{reqs.map((r, i) => <tr key={r.skill}><td><strong style={{ fontSize: 13 }}>{r.skill}</strong><br /><small style={{ color: 'var(--text-muted)' }}>{r.tag}</small></td>
            {fits.map((f) => { const cell = f.cells[i]; const st = CELL[cell.status]; return <td key={f.cand.id} style={{ padding: 0 }}><button type="button" onClick={() => setView({ cand: f.cand.id, skill: r.skill })} style={{ width: '100%', minHeight: 58, textAlign: 'left', padding: '8px 10px', borderRadius: 8, background: st.bg, border: `1.5px ${cell.status === '추가 확인 필요' ? 'dashed' : 'solid'} ${st.bd}`, color: st.fg }}><strong style={{ fontSize: 12 }}>{cell.status}</strong><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{cell.source || '근거 없음'}</div></button></td> })}</tr>)}</tbody>
        </table></div>
        <div style={{ display: 'flex', gap: 14, fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}><span><i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: 'var(--teal-soft)', border: '1px solid var(--teal)', marginRight: 4 }} />확인됨</span><span><i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: 'var(--warning-soft)', border: '1px solid var(--warning)', marginRight: 4 }} />일부 확인</span><span><i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, border: '1px dashed var(--text-muted)', marginRight: 4 }} />추가 확인 필요</span></div>
      </section>
      <div style={{ marginTop: 10 }}><Button variant="ghost" onClick={() => go('지원자', { job: job.id })}><Plus size={0} />목록으로 돌아가기</Button></div>
      {view && cur && curCell && <Drawer title={`${cur.cand.name} · ${view.skill}`} badge={<Badge tone={curCell.status === '확인됨' ? 'indigo' : 'warning'}>{curCell.status}</Badge>} onClose={() => setView(null)}>
        <div className="source-original"><span><FileText size={12} /> {curCell.source || '근거 없음'}</span><p>{curCell.text}</p><small>{cur.cand.name} · {job.title}</small></div>
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}><Button variant="primary" onClick={() => go('지원자', { id: cur.cand.id })}>원본 서류 보기</Button></div>
        <div className="privacy-note"><span>이 칸은 AI가 서류와 평가에서 찾은 근거예요. 담당자가 확인한 뒤 확정해 주세요.</span></div>
      </Drawer>}
    </main>
  )
}
