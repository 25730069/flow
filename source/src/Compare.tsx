import { useState } from 'react'
import { ArrowLeft, FileText, X } from 'lucide-react'
import { Avatar, Badge, Button, Drawer, Empty, Select, toneOf } from './ui'
import { analyze, type Cell } from './fit'
import { jobOf, useApp } from './store'

const CELL: Record<Cell['status'], { bg: string; bd: string; fg: string }> = {
  확인됨: { bg: 'var(--teal-soft)', bd: 'var(--teal)', fg: 'var(--text)' },
  '일부 확인': { bg: 'var(--warning-soft)', bd: 'var(--warning)', fg: 'var(--text)' },
  '추가 확인 필요': { bg: 'transparent', bd: 'var(--border)', fg: 'var(--text-muted)' },
}

export default function ComparePage() {
  const { s, route, go } = useApp()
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
  const th = { padding: '10px 12px', textAlign: 'left' as const, verticalAlign: 'top' as const }
  const td = { padding: '10px 12px', borderTop: '1px solid var(--border)', fontSize: 13, verticalAlign: 'top' as const }
  const SYM: Record<string, [string, string]> = { 확인됨: ['●', 'var(--teal)'], '일부 확인': ['◐', 'var(--warning)'], '추가 확인 필요': ['○', 'var(--text-muted)'] }
  return (
    <main className="main-content recruitment-page">
      <button type="button" className="back-link" onClick={() => go('지원자', { job: job.id })}><ArrowLeft size={16} /> 지원자 목록</button>
      <div className="recruit-heading"><div><div className="greeting">지원자 비교</div><div className="page-subtitle">{job.title} · {cands.length}명</div></div>
        {cands.length < 4 && same.length > 0 && <div style={{ minWidth: 220 }}><Select value="" placeholder="지원자 추가" onChange={(v) => setIds([...cands.map((c) => c.id), v])} options={same.map((c) => ({ value: c.id, label: `${c.name} · ${c.stage}` }))} /></div>}</div>
      {summary && <div className="card" style={{ padding: '12px 16px', marginBottom: 12, borderColor: 'var(--primary)', fontSize: 14, fontWeight: 600 }}>{summary}</div>}
      <section className="card" style={{ padding: 6, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560 }}>
          <thead><tr><th style={{ ...th, width: 150 }} />{fits.map((f) => <th key={f.cand.id} style={th}><div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Badge tone={f.rank === 1 ? 'indigo' : 'neutral'}>{f.rank}</Badge><Avatar name={f.cand.name} tone={toneOf(f.cand.name)} /><button type="button" onClick={() => go('지원자', { id: f.cand.id })} style={{ background: 'transparent', fontWeight: 700, font: 'inherit' }}>{f.cand.name}</button>{cands.length > 1 && <button type="button" aria-label="비교에서 빼기" onClick={() => setIds(cands.filter((c) => c.id !== f.cand.id).map((c) => c.id))} style={{ background: 'transparent', color: 'var(--text-muted)' }}><X size={13} /></button>}</div><small style={{ color: 'var(--text-muted)', fontWeight: 400 }}>{f.cand.stage}</small></th>)}</tr></thead>
          <tbody>
            <tr><td style={{ ...td, color: 'var(--text-muted)' }}>추천 이유</td>{fits.map((f) => <td key={f.cand.id} style={td}>{f.reasons[0]}</td>)}</tr>
            {reqs.map((r, i) => <tr key={r.skill}><td style={td}><strong>{r.skill}</strong> <small style={{ color: 'var(--text-muted)' }}>{r.tag}</small></td>
              {fits.map((f) => { const c = f.cells[i]; const [sym, col] = SYM[c.status]; return <td key={f.cand.id} style={td}><button type="button" onClick={() => setView({ cand: f.cand.id, skill: r.skill })} style={{ background: 'transparent', font: 'inherit', cursor: 'pointer', color: col, padding: 0 }}><span style={{ fontSize: 15 }}>{sym}</span> <span style={{ fontSize: 12 }}>{c.status}</span></button></td> })}</tr>)}
            <tr><td style={{ ...td, color: 'var(--text-muted)' }}>확인할 점</td>{fits.map((f) => <td key={f.cand.id} style={{ ...td, fontSize: 12 }}>{f.gaps[0] ?? '없음'}</td>)}</tr>
          </tbody>
        </table>
      </section>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', margin: '8px 4px' }}>● 확인됨 · ◐ 일부 확인 · ○ 추가 확인 필요 — 누르면 근거를 볼 수 있어요.</div>
      {view && cur && curCell && <Drawer title={`${cur.cand.name} · ${view.skill}`} badge={<Badge tone={curCell.status === '확인됨' ? 'indigo' : 'warning'}>{curCell.status}</Badge>} onClose={() => setView(null)}>
        <div className="source-original"><span><FileText size={12} /> {curCell.source || '근거 없음'}</span><p>{curCell.text}</p><small>{cur.cand.name} · {job.title}</small></div>
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}><Button variant="primary" onClick={() => go('지원자', { id: cur.cand.id })}>지원자 상세</Button></div>
      </Drawer>}
    </main>
  )
}
