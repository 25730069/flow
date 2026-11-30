import { useState } from 'react'
import { Check, CircleAlert, FileText, Plus, Sparkles } from 'lucide-react'
import { Badge, Button } from './ui'
import { deepAnalysis, type DocKind } from './fit'
import { useApp, candOf, type Cand, type Job, type State } from './store'

const LV: Record<string, 'warning' | 'indigo' | 'neutral'> = { 높음: 'warning', 보통: 'indigo', 낮음: 'neutral' }
const ST: Record<string, { sym: string; col: string }> = { 확인됨: { sym: '●', col: 'var(--teal)' }, 근거있음: { sym: '◐', col: 'var(--warning)' }, 근거없음: { sym: '○', col: 'var(--danger, #d14343)' } }
const TYPE_COL: Record<string, 'indigo' | 'warning' | 'ai' | 'neutral'> = { 개요: 'neutral', 깊이: 'indigo', 검증: 'warning', 경험: 'ai', 공통: 'neutral' }
/** 질문 한 개당 평균 면접 시간(분) */
export const Q_MIN = 5

export type QMeta = { tag: string; type: string }

const tplOf = (s: State, job: Job) => s.templates.find((x) => x.used && (x.name.includes(job.title) || job.title.includes(x.name.replace(/ 면접.*| 평가.*/, '')))) ?? s.templates.find((x) => x.used)

/** 질문 → 평가 역량·질문 유형 (면접 질문 템플릿 패널에서 보여줘요) */
export function qMetaOf(s: State, c: Cand, job: Job): Record<string, QMeta> {
  const d = deepAnalysis(c, job)
  const m: Record<string, QMeta> = {}
  d.claims.forEach((cl) => { const t = ['개요', '검증', '깊이']; cl.questions.forEach((q, i) => { m[q.q] = { tag: cl.tag, type: t[i] ?? '깊이' } }) })
  d.answerQs.forEach((a) => { m[a.q] = { tag: '지원서 답변', type: '경험' } })
  ;(tplOf(s, job)?.items ?? []).forEach((it) => (it.questions ?? []).forEach((q) => { m[q] = { tag: it.name, type: '공통' } }))
  return m
}

export function usePicks(c: Cand) {
  const { set, toast } = useApp()
  const picks = c.picks ?? []
  const toggle = (q: string) => set((d) => { const x = candOf(d, c.id)!; const cur = x.picks ?? []; x.picks = cur.includes(q) ? cur.filter((y) => y !== q) : [...cur, q] })
  const move = (i: number, dir: -1 | 1) => set((d) => { const x = candOf(d, c.id)!; const a = [...(x.picks ?? [])]; const j = i + dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; x.picks = a })
  const clear = () => set((d) => { candOf(d, c.id)!.picks = [] })
  const copy = () => { navigator.clipboard?.writeText(picks.map((q, i) => `${i + 1}. ${q}`).join('\n')); toast('질문지를 복사했어요.') }
  return { picks, toggle, move, clear, copy }
}

export function AiSummary({ c, job, onDoc }: { c: Cand; job: Job; onDoc: (k: DocKind, line?: string) => void }) {
  const d = deepAnalysis(c, job)
  const { picks, toggle } = usePicks(c)
  const { s, toast } = useApp()
  const [more, setMore] = useState<'답변' | '템플릿' | null>(null)
  const tpl = tplOf(s, job)
  const tplQs = (tpl?.items ?? []).flatMap((it) => (it.questions ?? []).map((q) => ({ q, item: it.name })))
  const addAll = (qs: string[]) => { const n = qs.filter((q) => !picks.includes(q)); n.forEach((q) => toggle(q)); toast(`질문 ${n.length}개를 템플릿에 추가했어요.`) }
  const cnt = { ok: d.claims.filter((x) => x.state === '확인됨').length, part: d.claims.filter((x) => x.state === '근거 있음').length, none: d.claims.filter((x) => x.state === '근거 없음').length }
  const stKey = (x: string) => x.replace(' ', '')
  const QRow = ({ q, sub, type }: { q: string; sub?: string; type: string }) => { const on = picks.includes(q); return <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '9px 11px', border: '1px solid var(--border)', borderRadius: 8, background: on ? 'var(--primary-soft)' : 'transparent' }}>
    <Badge tone={TYPE_COL[type]}>{type}</Badge>
    <span style={{ flex: 1, fontSize: 13, lineHeight: 1.5 }}>{q}{sub && <><br /><small style={{ color: 'var(--text-muted)' }}>{sub}</small></>}</span>
    <Button variant={on ? 'primary' : 'secondary'} onClick={() => toggle(q)}>{on ? <><Check size={13} /> 추가됨</> : <><Plus size={13} /> 템플릿 추가</>}</Button></div> }
  const lineOf = (text: string) => text && text.length > 8 ? text.slice(0, 14) : ''

  return <div className="resume-summary" style={{ display: 'grid', gap: 14 }}>
    {/* A. 한눈에 요약 */}
    <section className="card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><Badge tone="ai"><Sparkles size={11} /> AI 서류 요약</Badge><small style={{ color: 'var(--text-muted)' }}>이력서·포트폴리오·자기소개서를 함께 읽었어요</small></div>
      <div style={{ fontSize: 15, fontWeight: 650, marginBottom: 10 }}>{d.headline}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 12 }}>
        {[['확인됨', cnt.ok, 'var(--teal)'], ['일부 확인', cnt.part, 'var(--warning)'], ['면접 확인 필요', cnt.none, 'var(--danger, #d14343)'], ['담은 질문', picks.length, 'var(--primary)']].map(([l, n, col]) => <div key={l as string} style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 8 }}><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{l}</div><div style={{ fontSize: 20, fontWeight: 700, color: col as string }}>{n}</div></div>)}
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>{d.keywords.map((k) => <Badge key={k} tone="indigo">{k}</Badge>)}</div>
      <div style={{ display: 'grid' }}>{d.claims.map((cl) => { const k = ST[stKey(cl.state)]; return <div key={cl.id} style={{ display: 'grid', gridTemplateColumns: '104px 1fr auto', gap: 10, alignItems: 'start', padding: '9px 0', borderTop: '1px solid var(--border)', fontSize: 13 }}>
        <div><strong>{cl.tag}</strong><div style={{ color: k.col, fontSize: 12, marginTop: 2 }}>{k.sym} {cl.state === '근거 있음' ? '일부 확인' : cl.state}</div></div>
        <span style={{ color: cl.claim ? 'inherit' : 'var(--text-muted)', lineHeight: 1.5 }}>{cl.claim ? `“${cl.claim}”` : '서류에서 확인되지 않았어요'}</span>
        <button type="button" className="x-chip" onClick={() => onDoc(cl.doc, lineOf(cl.claim))}><FileText size={12} /> {cl.state === '근거 없음' ? '서류' : cl.source}</button></div> })}</div>
      {d.highlights.length > 0 && <div style={{ marginTop: 10 }}>{d.highlights.map((h) => <div key={h.text} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, padding: '6px 0', borderTop: '1px solid var(--border)' }}><span style={{ flex: 1 }}>· {h.text}</span><button type="button" className="x-chip" onClick={() => onDoc(h.doc, h.text)}><FileText size={12} /> {h.source}</button></div>)}</div>}
      {d.gaps.length > 0 && <div style={{ marginTop: 10, padding: '8px 10px', background: 'var(--warning-soft)', borderRadius: 8, fontSize: 12.5 }}><CircleAlert size={13} /> <strong>면접에서 꼭 확인</strong> · {d.gaps.join(' / ')}</div>}
    </section>

    {/* B. 역량 주장 검증 */}
    <div className="detail-card-title"><div><strong>역량 주장 검증</strong><span>서류의 주장이 실제인지 가려낼 질문이에요. 확인이 급한 순서로 정렬했고, 질문은 개요 → 깊이 → 검증 순서로 이어서 물어보세요.</span></div></div>
    {d.claims.length === 0 && <section className="card" style={{ padding: 14 }}><small>아직 서류에서 정리된 역량 주장이 없어요.</small></section>}
    {d.claims.map((cl, ci) => { const qs = [{ ...cl.questions[0], type: '개요' }, { ...cl.questions[2], type: '깊이' }, { ...cl.questions[1], type: '검증' }]; return <article className="card" key={cl.id} style={{ padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}><span style={{ width: 22, height: 22, borderRadius: 11, background: 'var(--primary)', color: '#fff', display: 'inline-grid', placeItems: 'center', fontSize: 12, fontWeight: 700 }}>{ci + 1}</span><strong style={{ fontSize: 15 }}>{cl.tag}</strong><Badge tone={LV[cl.level]}>검증 필요도 {cl.level}</Badge><Badge>{cl.state}</Badge>
        <button type="button" className="x-chip" style={{ marginLeft: 'auto' }} onClick={() => onDoc(cl.doc, lineOf(cl.claim))}><FileText size={12} /> {cl.state === '근거 없음' ? '서류 보기' : `${cl.source}에서 보기`}</button></div>
      <p style={{ margin: '10px 0 6px', fontSize: 13, padding: '8px 10px', background: 'var(--surface-2, #f6f7f9)', borderRadius: 8, color: cl.claim ? 'inherit' : 'var(--text-muted)' }}>{cl.claim ? `“${cl.claim}”` : '서류에서 직접 확인되지 않은 역량이에요.'}</p>
      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>{cl.reason}</div>
      <div style={{ display: 'grid', gap: 6 }}>{qs.map((q) => <QRow key={q.q} q={q.q} sub={`확인 목적 · ${q.intent}`} type={q.type} />)}</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 12, fontSize: 12 }}>
        <div style={{ padding: 10, borderRadius: 8, background: 'var(--teal-soft)' }}><strong style={{ color: 'var(--teal)' }}>이런 답이면 진짜일 가능성이 높아요</strong>{cl.good.map((g) => <div key={g} style={{ marginTop: 3 }}>· {g}</div>)}</div>
        <div style={{ padding: 10, borderRadius: 8, background: 'var(--warning-soft)' }}><strong style={{ color: 'var(--warning)' }}>이런 답이면 한 번 더 확인하세요</strong>{cl.flags.map((g) => <div key={g} style={{ marginTop: 3 }}>· {g}</div>)}</div></div>
      <div style={{ marginTop: 10 }}><Button variant="ghost" onClick={() => addAll(qs.map((q) => q.q))}>이 역량 질문 모두 템플릿 추가</Button></div>
    </article> })}

    {/* C. 추가 질문 */}
    {(d.answerQs.length > 0 || tplQs.length > 0) && <section className="card" style={{ padding: 14 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><strong style={{ fontSize: 14 }}>추가 질문</strong>
        {d.answerQs.length > 0 && <button type="button" className={`x-chip ${more === '답변' ? 'on' : ''}`} style={more === '답변' ? { background: 'var(--primary-soft)', borderColor: 'var(--primary)' } : undefined} onClick={() => setMore(more === '답변' ? null : '답변')}>지원서 답변 기반 {d.answerQs.length}</button>}
        {tplQs.length > 0 && <button type="button" className="x-chip" style={more === '템플릿' ? { background: 'var(--primary-soft)', borderColor: 'var(--primary)' } : undefined} onClick={() => setMore(more === '템플릿' ? null : '템플릿')}>면접 템플릿 질문 {tplQs.length}</button>}</div>
      {more === '답변' && <div style={{ display: 'grid', gap: 6, marginTop: 10 }}>{d.answerQs.map((a) => <QRow key={a.q} q={a.q} sub={`문항 · ${a.from}`} type="경험" />)}</div>}
      {more === '템플릿' && <div style={{ display: 'grid', gap: 6, marginTop: 10 }}>{tplQs.map((a) => <QRow key={a.q} q={a.q} sub={`평가 항목 · ${a.item}`} type="공통" />)}</div>}
      {more === null && <small style={{ color: 'var(--text-muted)', display: 'block', marginTop: 6 }}>눌러서 펼쳐요. {tpl ? `“${tpl.name}” 면접 템플릿 질문도 여기서 추가할 수 있어요.` : ''}</small>}
    </section>}
  </div>
}
