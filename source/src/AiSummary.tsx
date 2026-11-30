import { CircleAlert, Copy, FileText, Plus, Sparkles, Check } from 'lucide-react'
import { Badge, Button } from './ui'
import { deepAnalysis, type DocKind } from './fit'
import { useApp, candOf, type Cand, type Job } from './store'

const LV: Record<string, 'warning' | 'indigo' | 'neutral'> = { 높음: 'warning', 보통: 'indigo', 낮음: 'neutral' }

export function usePicks(c: Cand) {
  const { set, toast } = useApp()
  const picks = c.picks ?? []
  const toggle = (q: string) => set((d) => { const x = candOf(d, c.id)!; const cur = x.picks ?? []; x.picks = cur.includes(q) ? cur.filter((y) => y !== q) : [...cur, q] })
  const clear = () => set((d) => { candOf(d, c.id)!.picks = [] })
  const copy = () => { navigator.clipboard?.writeText(picks.map((q, i) => `${i + 1}. ${q}`).join('\n')); toast('질문지를 복사했어요.') }
  return { picks, toggle, clear, copy }
}

export function AiSummary({ c, job, onDoc }: { c: Cand; job: Job; onDoc: (k: DocKind) => void }) {
  const d = deepAnalysis(c, job)
  const { picks, toggle } = usePicks(c)
  const { s, toast } = useApp()
  const tpl = s.templates.find((x) => x.used && (x.name.includes(job.title) || job.title.includes(x.name.replace(/ 면접.*| 평가.*/, '')))) ?? s.templates.find((x) => x.used)
  const tplQs = (tpl?.items ?? []).flatMap((it) => (it.questions ?? []).map((q) => ({ q, item: it.name })))
  const addAll = (qs: string[]) => { qs.filter((q) => !picks.includes(q)).forEach((q) => toggle(q)); toast(`질문 ${qs.length}개를 템플릿에 추가했어요.`) }
  return <div className="resume-summary" style={{ display: 'grid', gap: 14 }}>

    <section className="card" style={{ padding: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}><Badge tone="ai"><Sparkles size={11} /> AI 서류 요약</Badge><small style={{ color: 'var(--text-muted)' }}>이력서·포트폴리오·자기소개서를 함께 읽었어요</small></div>
      <div style={{ fontSize: 15, fontWeight: 650, marginBottom: 8 }}>{d.headline}</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>{d.keywords.map((k) => <Badge key={k} tone="indigo">{k}</Badge>)}</div>
      {d.highlights.map((h) => <div key={h.text} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, padding: '5px 0', borderTop: '1px solid var(--border)' }}><span style={{ flex: 1 }}>· {h.text}</span><button type="button" className="x-chip" onClick={() => onDoc(h.doc)}><FileText size={12} /> {h.source}</button></div>)}
    </section>

    {d.gaps.length > 0 && <section className="card" style={{ padding: 14, borderColor: 'var(--warning)' }}>
      <strong style={{ fontSize: 13 }}><CircleAlert size={13} /> 면접에서 꼭 확인할 부분</strong>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>{d.gaps.map((g) => <Badge key={g} tone="warning">{g}</Badge>)}</div>
    </section>}

    {tplQs.length > 0 && <>
      <div className="detail-card-title"><div><strong>면접 템플릿 질문</strong><span>{tpl?.name} · 포지션 공통 평가 항목별 질문이에요.</span></div></div>
      {tplQs.map((a) => { const on = picks.includes(a.q); return <div key={a.q} className="card" style={{ padding: 12, display: 'flex', gap: 8, alignItems: 'flex-start' }}><span style={{ flex: 1, fontSize: 13 }}><small style={{ color: 'var(--text-muted)' }}>평가 항목 · {a.item}</small><br />{a.q}</span><Button variant={on ? 'primary' : 'secondary'} onClick={() => toggle(a.q)}>{on ? '추가됨' : '템플릿 추가'}</Button></div> })}
    </>}
    <div className="detail-card-title"><div><strong>역량 주장 검증</strong><span>서류의 주장이 진짜인지 면접에서 확인할 수 있도록 질문과 판단 신호를 준비했어요. 확인이 급한 순서예요.</span></div></div>
    {d.claims.length === 0 && <section className="card" style={{ padding: 14 }}><small>아직 서류에서 정리된 역량 주장이 없어요.</small></section>}
    {d.claims.map((cl) => <article className="card" key={cl.id} style={{ padding: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}><strong style={{ fontSize: 14 }}>{cl.tag}</strong><Badge tone={LV[cl.level]}>검증 필요도 {cl.level}</Badge><Badge>{cl.state}</Badge><button type="button" className="x-chip" style={{ marginLeft: 'auto' }} onClick={() => onDoc(cl.doc)}><FileText size={12} /> {cl.state === '근거 없음' ? '서류 보기' : `${cl.source} 원본 보기`}</button></div>
      <p style={{ margin: '8px 0', fontSize: 13, padding: '8px 10px', background: 'var(--surface-2, #f6f7f9)', borderRadius: 8, color: cl.claim ? 'inherit' : 'var(--text-muted)' }}>{cl.claim ? `“${cl.claim}”` : '서류에서 직접 확인되지 않은 역량이에요.'}</p>
      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>{cl.reason}</div>
      <div style={{ display: 'grid', gap: 6 }}>{cl.questions.map((q) => { const on = picks.includes(q.q); return <div key={q.q} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 8, background: on ? 'var(--primary-soft)' : 'transparent' }}>
        <span style={{ flex: 1, fontSize: 13 }}>{q.q}<br /><small style={{ color: 'var(--text-muted)' }}>확인 목적 · {q.intent}</small></span>
        <Button variant={on ? 'primary' : 'secondary'} onClick={() => toggle(q.q)}>{on ? <><Check size={13} /> 추가됨</> : <><Plus size={13} /> 템플릿 추가</>}</Button></div> })}</div>
      <details style={{ marginTop: 8, fontSize: 12 }}><summary style={{ cursor: 'pointer', color: 'var(--primary)' }}>답변을 듣고 이렇게 판단해 보세요</summary>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 8 }}>
          <div><strong style={{ color: 'var(--teal)' }}>진짜일 가능성이 높은 신호</strong>{cl.good.map((g) => <div key={g}>· {g}</div>)}</div>
          <div><strong style={{ color: 'var(--warning)' }}>한 번 더 확인할 신호</strong>{cl.flags.map((g) => <div key={g}>· {g}</div>)}</div></div></details>
      <div style={{ marginTop: 8 }}><Button variant="ghost" onClick={() => addAll(cl.questions.map((q) => q.q))}>이 역량 질문 모두 템플릿 추가</Button></div>
    </article>)}

    {d.answerQs.length > 0 && <>
      <div className="detail-card-title"><div><strong>지원서 답변 기반 질문</strong><span>작성한 답변이 실제 경험인지 사례로 확인해요.</span></div></div>
      {d.answerQs.map((a) => { const on = picks.includes(a.q); return <div key={a.q} className="card" style={{ padding: 12, display: 'flex', gap: 8, alignItems: 'flex-start' }}><span style={{ flex: 1, fontSize: 13 }}><small style={{ color: 'var(--text-muted)' }}>문항 · {a.from}</small><br />{a.q}</span><Button variant={on ? 'primary' : 'secondary'} onClick={() => toggle(a.q)}>{on ? '추가됨' : '템플릿 추가'}</Button></div> })}
    </>}
  </div>
}
export const _c = Copy
