import { useEffect, useRef, useState } from 'react'
import logoIcon from './assets/logo-symbol.svg'
import { ArrowLeft, ArrowRight, Bold, BriefcaseBusiness, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, ClipboardCheck, Clock3, Copy, Download, ExternalLink, FileText, GripVertical, Italic, Link2, List, Mail, MapPin, MessageSquareText, Plus, Send, Smartphone, Sparkles, UserCheck, UserPlus, X } from 'lucide-react'
import { Avatar, Badge, Button, Checkbox, Empty, Field, FilterMenu, Modal, MoreMenu, Segmented, Select, TagInput, fmtWon, toneOf } from './ui'
import { Chip, Notice } from './kit'
import { rankByJob } from './fit'
import { AiSummary, usePicks, qMetaOf, Q_MIN } from './AiSummary'
import { ROUNDS, STAGES, STAGE_TPL, TODAY, addActivity, addDays, aiQuestions, fillVars, blocksOf, suggestSlots as freeSlots, candOf, candScore, dow, download, familyOf, jobOf, md, mdw, nextInterview, nowStamp, resumeLines, rubricLabels, uid, useApp, weekStart, ymd, type Cand, type FileKind, type Interview, type Job, type Offer, type State } from './store'
import { TEAM_LEAD, addInterview, updateInterview, resendIvMail, addToPool, convertToJoiner, endCand, moveCand, nextStage, restoreCand, submitEval } from './actions'

export const INTERVIEWERS = ['이준호', '정하늘', '한민재', '박다은', '김하린', '서지원', '강도윤']
const INTERVIEW_STAGES = ['서류 평가', '면접', '처우 협의']
/* ───────── 공용 모달 ───────── */
export function InterviewModal({ onClose, candId, existing }: { onClose: () => void; candId?: string; existing?: Interview }) {
  const { s, set, toast } = useApp()
  const cands = s.cands.filter((c) => c.status === 'active' && c.stage !== '지원 접수')
  const [cid, setCid] = useState(existing?.candId ?? candId ?? cands[0]?.id ?? '')
  const cand = candOf(s, cid)
  const [stage, setStage] = useState(existing?.stage ?? (cand && INTERVIEW_STAGES.includes(cand.stage) ? cand.stage : '면접'))
  const [round, setRound] = useState(existing?.round ?? '1차 면접')
  const [date, setDate] = useState(existing?.date ?? addDays(TODAY, 1))
  const [time, setTime] = useState(existing?.time ?? '14:00')
  const [dur, setDur] = useState(String(existing?.dur ?? 60))
  const [who, setWho] = useState<string[]>(existing?.interviewers ?? (cand?.evaluators.slice(0, 2) ?? ['이준호']))
  const [loc, setLoc] = useState(existing?.location ?? 'Google Meet')
  const endMin = (t: string, d: number) => { const [h, m] = t.split(':').map(Number); return h * 60 + m + d }
  const conflicts = who.filter((n) => s.interviews.some((i) => i.id !== existing?.id && !i.done && i.date === date && i.interviewers.includes(n) && endMin(i.time, 0) < endMin(time, +dur) && endMin(i.time, i.dur) > endMin(time, 0)))
  const valid = cid && date && time && who.length > 0
  const [slots, setSlots] = useState<{ date: string; time: string }[] | null>(null)
  return (
    <Modal title={existing ? '면접 일정 수정' : '면접 일정 만들기'} subtitle="확정하면 후보자에게 안내 메일이 바로 발송돼요" onClose={onClose}
      actions={<><Button onClick={onClose}>취소</Button><Button variant="primary" disabled={!valid} onClick={() => {
        set((d) => { if (existing) updateInterview(d, existing.id, { stage, round: stage === '면접' ? round : undefined, date, time, dur: +dur, interviewers: who, location: loc }); else addInterview(d, { candId: cid, stage, round: stage === '면접' ? round : undefined, date, time, dur: +dur, interviewers: who, location: loc }) })
        toast(existing ? '일정을 수정하고 변경 안내 메일을 보냈어요.' : '면접 일정을 확정하고 안내 메일을 보냈어요.'); onClose()
      }}>{existing ? '저장' : '일정 확정'}</Button></>}>
      <div className="grid-two">
        <Field label="후보자" required><Select value={cid} onChange={setCid} options={cands.map((c) => ({ value: c.id, label: `${c.name} · ${jobOf(s, c.jobId)?.title}` }))} /></Field>
        <Field label="전형 단계"><Select value={stage} onChange={setStage} options={INTERVIEW_STAGES} /></Field>
        {stage === '면접' && <Field label="면접 회차"><Select value={round} onChange={setRound} options={ROUNDS} /></Field>}
        <Field label="날짜" required><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="시작 시간" required><input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
        <Field label="진행 시간"><Select value={dur} onChange={setDur} options={[{ value: '30', label: '30분' }, { value: '60', label: '60분' }, { value: '90', label: '90분' }]} /></Field>
        <Field label="장소/링크"><input value={loc} onChange={(e) => setLoc(e.target.value)} /></Field>
      </div>
      <Field label="면접관">
        <div className="x-pill-btns">{INTERVIEWERS.map((n) => <Chip key={n} on={who.includes(n)} onClick={() => setWho(who.includes(n) ? who.filter((x) => x !== n) : [...who, n])}>{n}</Chip>)}</div>
      </Field>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
        <Button variant="secondary" disabled={!who.length} onClick={() => setSlots(freeSlots(s, who, +dur, existing?.id))}><Sparkles size={13} /> 일정 자동 추천</Button>
        <span className="hint" style={{ margin: 0 }}>면접관 {who.length}명 · {dur}분 · 모두 가능한 시간만 찾아요 (휴가·미팅·다른 면접 반영)</span>
      </div>
      {slots && <div style={{ marginTop: 8 }}>{slots.length === 0 ? <Notice tone="warn">2주 안에 모두 가능한 시간이 없어요. 면접관을 줄이거나 진행 시간을 바꿔 보세요.</Notice> : <div className="x-pill-btns">{slots.map((o) => <Chip key={o.date + o.time} on={o.date === date && o.time === time} onClick={() => { setDate(o.date); setTime(o.time) }}>{md(o.date)}({dow(o.date)}) {o.time}</Chip>)}</div>}</div>}
      {conflicts.length > 0 && <Notice tone="warn">{conflicts.join(', ')}님은 같은 시간에 다른 면접이 있어요. 시간을 조정해 주세요.</Notice>}
    </Modal>
  )
}

export function EvaluatorModal({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const { s, set, toast } = useApp()
  const first = candOf(s, ids[0])
  const [who, setWho] = useState<string[]>(ids.length === 1 ? first?.evaluators ?? [] : [])
  return (
    <Modal title="평가자 지정" subtitle={ids.length > 1 ? `${ids.length}명에게 동일하게 적용` : first?.name} onClose={onClose}
      actions={<><Button onClick={onClose}>취소</Button><Button variant="primary" disabled={!who.length} onClick={() => { set((d) => ids.forEach((id) => { const c = candOf(d, id); if (c) { c.evaluators = [...who]; addActivity(c, '평가자', `평가자 ${who.join(', ')} 지정`) } })); toast('평가자를 지정했어요.'); onClose() }}>지정</Button></>}>
      <div className="x-pill-btns">{INTERVIEWERS.map((n) => <Chip key={n} on={who.includes(n)} onClick={() => setWho(who.includes(n) ? who.filter((x) => x !== n) : [...who, n])}>{n}</Chip>)}</div>
      <p className="hint">지정된 평가자에게 평가 요청 알림이 전달돼요.</p>
    </Modal>
  )
}

export function MoveModal({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const { s, set, toast, user } = useApp()
  const first = candOf(s, ids[0])!
  const job = jobOf(s, first.jobId)
  const stages = job?.stages ?? STAGES
  const [to, setTo] = useState(nextStage(first.stage))
  const rule = s.mailRules.find((r) => r.on && r.from === first.stage && r.to === to)
  const autoTid = rule?.tpl ?? STAGE_TPL[to]
  const [custom, setCustom] = useState('')
  const tid = custom || autoTid
  const pick = s.mailTpls.find((t) => t.id === tid)
  const rcpt = ids.map((id) => candOf(s, id)).filter((c): c is Cand => !!c)
  return (
    <Modal title="전형 단계 이동" subtitle={ids.length > 1 ? `${ids.length}명` : `${first.name} · 현재 ${first.stage}`} onClose={onClose}
      actions={<><Button onClick={onClose}>취소</Button><Button variant="primary" onClick={() => { set((d) => ids.forEach((id) => moveCand(d, id, to, user, custom ? { tpl: custom } : undefined))); toast(`${to} 단계로 이동하고 “${pick?.name ?? '안내'}” 메일을 보냈어요.`); onClose() }}>{pick ? '이동하고 메일 보내기' : '이동'}</Button></>}>
      <Field label="이동할 단계"><Select value={to} onChange={(v) => { setTo(v); setCustom('') }} options={stages} /></Field>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}><small style={{ color: 'var(--text-muted)' }}>안내 메일</small><Chip on={!custom} onClick={() => setCustom('')}>단계에 맞게 자동</Chip>{s.mailTpls.map((m) => <Chip key={m.id} on={custom === m.id} onClick={() => setCustom(m.id)}>{m.name}</Chip>)}</div>
      {pick && <div style={{ marginTop: 12, fontSize: 12.5 }}>
        <div style={{ color: 'var(--text-muted)', marginBottom: 6 }}>수신 · {rcpt.slice(0, 3).map((c) => `${c.name} <${c.email}>`).join(', ')}{rcpt.length > 3 ? ` 외 ${rcpt.length - 3}명` : ''}</div>
        <div style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 8, whiteSpace: 'pre-wrap' }}><strong>{fillVars(s, first, pick.subject)}</strong>{'\n\n'}{fillVars(s, first, pick.body)}</div>
      </div>}
    </Modal>
  )
}

function QuickMailModal({ ids, onClose, onSent }: { ids: string[]; onClose: () => void; onSent?: () => void }) {
  const { s, set, toast, user } = useApp()
  const cs = ids.map((id) => candOf(s, id)).filter((c): c is Cand => !!c)
  const stages = [...new Set(cs.map((c) => c.stage))]
  const sug = stages.length === 1 ? s.mailRules.find((r) => r.from === stages[0] && r.on)?.tpl : undefined
  const [tid, setTid] = useState('auto')
  const auto = tid === 'auto'
  const tplOf = (c: Cand) => s.mailTpls.find((t) => t.id === (STAGE_TPL[c.stage] ?? s.mailTpls[0]?.id))
  const tp = s.mailTpls.find((t) => t.id === tid)
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [adv, setAdv] = useState(false)
  const [move, setMove] = useState(false)
  const first = cs[0]
  const load = (id: string) => { setTid(id); if (id === 'auto') { setAdv(false); return } const t = s.mailTpls.find((x) => x.id === id); setSubject(t?.subject ?? ''); setBody(t?.body ?? '') }
  const nxt = stages.length === 1 ? nextStage(stages[0]) : ''
  return <Modal title={`${cs.length}명에게 메일 보내기`} subtitle="지원자마다 현재 전형 단계에 맞는 메일이 자동으로 선택돼요." wide onClose={onClose}
    actions={<><Button onClick={onClose}>취소</Button><Button variant="primary" disabled={!auto && (!subject.trim() || !body.trim())} onClick={() => { set((d) => { cs.forEach((c) => { const x = candOf(d, c.id)!; const sj = auto ? fillVars(d, c, tplOf(c)?.subject ?? '') : fillVars(d, c, subject); addActivity(x, '메일', `메일 발송: ${sj}`); d.feed.unshift({ id: uid('f'), text: `${c.name}님에게 메일을 보냈어요: ${sj}`, at: nowStamp(), to: '메일' }); if (move && nxt && x.stage !== nxt) moveCand(d, c.id, nxt, user, { mail: false }) }) }); toast(`${cs.length}명에게 메일을 보냈어요${move ? ` · ${nxt} 단계로 이동` : ''}.`); onSent?.(); onClose() }}><Send size={14} /> {cs.length}명에게 보내기</Button></>}>
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>{cs.map((c) => <Badge key={c.id}>{c.name}</Badge>)}</div>
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10, alignItems: 'center' }}><small style={{ color: 'var(--text-muted)' }}>템플릿</small><Chip on={auto} onClick={() => load('auto')}>상황에 맞게 자동</Chip>{s.mailTpls.map((t) => <Chip key={t.id} on={tid === t.id} onClick={() => load(t.id)}>{t.name}</Chip>)}</div>
    {auto && <div style={{ fontSize: 12.5, marginBottom: 8, color: 'var(--text-muted)' }}>{Object.entries(cs.reduce<Record<string, number>>((acc, c) => { const n = tplOf(c)?.name ?? ''; acc[n] = (acc[n] ?? 0) + 1; return acc }, {})).map(([n, k]) => `${n} ${k}명`).join(' · ')}</div>}
    <div style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 8, fontSize: 13, whiteSpace: 'pre-wrap', background: 'var(--surface-2, #f6f7f9)' }}><small style={{ color: 'var(--text-muted)' }}>수신 · {first?.name} &lt;{first?.email}&gt;{cs.length > 1 ? ` 외 ${cs.length - 1}명` : ''}</small>{'\n'}<strong>{fillVars(s, first, auto ? tplOf(first)?.subject ?? '' : subject)}</strong>{'\n\n'}{fillVars(s, first, auto ? tplOf(first)?.body ?? '' : body)}</div>
    {!auto && <button type="button" className="add-filter" style={{ marginTop: 8 }} onClick={() => setAdv(!adv)}>{adv ? '직접 수정 닫기' : '내용 직접 수정'}</button>}
    {adv && !auto && <div style={{ display: 'grid', gap: 8, marginTop: 8 }}><input value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="제목" /><textarea value={body} rows={6} onChange={(e) => setBody(e.target.value)} aria-label="본문" /></div>}
    {nxt && stages[0] !== '최종 합격' && <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, marginTop: 10 }}><input type="checkbox" checked={move} onChange={(e) => setMove(e.target.checked)} /> 보낸 뒤 {nxt} 단계로 함께 이동</label>}
  </Modal>
}

function EndModal({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const { s, set, toast } = useApp()
  const [res, setRes] = useState<'불합격' | '지원 철회' | '합격'>('불합격')
  const [reason, setReason] = useState('직무 역량 기준 미충족')
  const [pool, setPool] = useState(true)
  const [custom, setCustom] = useState('')
  const rcpt = ids.map((id) => candOf(s, id)).filter((c): c is Cand => !!c)
  const autoTid = res === '불합격' ? 'm2' : res === '합격' ? 'm3' : ''
  const tid = res === '지원 철회' ? '' : custom || autoTid
  const pick = s.mailTpls.find((t) => t.id === tid)
  return (
    <Modal title="전형 종료" subtitle={`${ids.length}명 · 되돌릴 수 있어요`} onClose={onClose}
      actions={<><Button onClick={onClose}>취소</Button><Button variant="danger" onClick={() => { set((d) => ids.forEach((id) => endCand(d, id, res, reason, pool && res === '불합격', tid || undefined))); toast(pick ? `전형을 종료하고 “${pick.name}” 메일을 보냈어요.` : '전형을 종료했어요.'); onClose() }}>{pick ? '종료하고 메일 보내기' : '종료 처리'}</Button></>}>
      <Field label="결과"><Select value={res} onChange={(v) => { setRes(v as '불합격'); setCustom('') }} options={['불합격', '합격', '지원 철회']} /></Field>
      <Field label="사유"><Select value={reason} onChange={setReason} options={['직무 역량 기준 미충족', '컬처핏 불일치', '처우 협의 불발', '타사 오퍼 수락', '개인 사정', '기타']} /></Field>
      {res === '불합격' && <div className="tf-check-row"><Checkbox checked={pool} onChange={setPool} /> 인재풀에 보관하고 이후 재연락해요</div>}
      {res !== '지원 철회' && <>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}><small style={{ color: 'var(--text-muted)' }}>안내 메일</small><Chip on={!custom} onClick={() => setCustom('')}>{res} 안내(자동)</Chip>{s.mailTpls.filter((m) => m.id !== autoTid).map((m) => <Chip key={m.id} on={custom === m.id} onClick={() => setCustom(m.id)}>{m.name}</Chip>)}</div>
        {pick && rcpt[0] && <div style={{ marginTop: 10, fontSize: 12.5 }}><div style={{ color: 'var(--text-muted)', marginBottom: 6 }}>수신 · {rcpt.slice(0, 3).map((c) => `${c.name} <${c.email}>`).join(', ')}{rcpt.length > 3 ? ` 외 ${rcpt.length - 3}명` : ''}</div><div style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 8, whiteSpace: 'pre-wrap' }}><strong>{fillVars(s, rcpt[0], pick.subject)}</strong>{'\n\n'}{fillVars(s, rcpt[0], pick.body)}</div></div>}
      </>}
    </Modal>
  )
}

/* ───────── 지원자 상세 ───────── */
function EvalForm({ cand, onDone }: { cand: Cand; onDone: () => void }) {
  const { s, set, toast, user } = useApp()
  const job = jobOf(s, cand.jobId)!
  const labels = rubricLabels(job.title)
  const me = cand.evaluators.includes(user) ? user : cand.evaluators[0] ?? user
  const [who, setWho] = useState(me)
  const [scores, setScores] = useState<number[]>(labels.map(() => 4))
  const [verdict, setVerdict] = useState<'추천' | '보류' | '비추천'>('추천')
  const [comment, setComment] = useState('')
  const avg = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
  return (
    <Modal title="평가 작성" subtitle={`${cand.name} · ${cand.stage}`} onClose={onDone}
      actions={<><Button onClick={onDone}>취소</Button><Button variant="primary" disabled={comment.trim().length < 5} onClick={() => {
        set((d) => submitEval(d, cand.id, { evaluator: who, role: '평가자', verdict, score: avg, comment, stage: cand.stage, rubric: labels.map((l, i) => ({ label: l, score: scores[i], note: '' })) }))
        toast('평가를 제출했어요.'); onDone()
      }}>제출</Button></>}>
      <Field label="평가자"><Select value={who} onChange={setWho} options={[...new Set([...cand.evaluators, user])]} /></Field>
      {labels.map((l, i) => (
        <div key={l}><div className="x-row between"><span className="x-strong">{l}</span><span className="x-score">{scores[i]}</span></div>
          <input type="range" min={1} max={5} step={1} value={scores[i]} style={{ accentColor: '#1E6FF0', padding: 0 }} onChange={(e) => setScores(scores.map((v, k) => k === i ? +e.target.value : v))} /></div>
      ))}
      <Field label="종합 의견"><div className="x-pill-btns">{(['추천', '보류', '비추천'] as const).map((v) => <Chip key={v} on={verdict === v} onClick={() => setVerdict(v)}>{v}</Chip>)}</div></Field>
      <Field label="코멘트 (필수)"><textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="근거가 되는 관찰 내용을 구체적으로 적어 주세요." /></Field>
      <p className="hint">평균 {avg}점 · 코멘트는 역량 근거로 연결돼요.</p>
    </Modal>
  )
}

/* ───────── 공통 ───────── */
function Header({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return <div className="recruit-heading"><div><div className="greeting">{title}</div><div className="page-subtitle">{description}</div></div>{action}</div>
}
function Score({ value }: { value: number | null }) {
  const v = value == null ? '-' : value.toFixed(1)
  return <span className="score-cell"><strong>{v}</strong>{value != null && <span className="score-meter">{[1, 2, 3, 4, 5].map((i) => <i className={i <= Math.round(value) ? 'filled' : ''} key={i} />)}</span>}</span>
}
const isIv = (stage: string) => stage === '면접'
const hasIv = (s: State, c: Cand) => s.interviews.some((i) => i.candId === c.id && i.stage === c.stage && !i.done)
type Act = { label: string; run: 'eval' | 'move' | 'iv' | 'detail' | 'offer' | 'invite' }
function nextAction(s: State, c: Cand): Act {
  if (c.stage === '최종 합격') return { label: '합격 안내 메일 보내기', run: 'invite' }
  if (c.stage === '처우 협의') return { label: s.offers.some((o) => o.candId === c.id) ? '오퍼 관리' : '오퍼 작성', run: 'offer' }
  if (c.stage === '지원 접수') return { label: '서류 평가로 이동', run: 'move' }
  if (!c.evaluators.length) return { label: '평가자 지정하기', run: 'eval' }
  if (isIv(c.stage) && !hasIv(s, c) && c.evalDone === 0) return { label: '면접 일정 잡기', run: 'iv' }
  if (c.evalDone < c.evaluators.length) return { label: '평가 확인하기', run: 'detail' }
  return { label: '다음 단계로 이동', run: 'move' }
}
const CHECKS: { label: string; test: (s: State, c: Cand) => boolean }[] = [
  { label: '평가자 지정', test: (_s, c) => c.stage !== '지원 접수' && c.stage !== '최종 합격' && c.stage !== '처우 협의' && !c.evaluators.length },
  { label: '면접 일정', test: (s, c) => isIv(c.stage) && !hasIv(s, c) && c.evalDone === 0 && c.evaluators.length > 0 },
  { label: '전형 단계 변경', test: (_s, c) => c.evaluators.length > 0 && c.evalDone >= c.evaluators.length && c.stage !== '최종 합격' },
  { label: '진행 중 평가', test: (_s, c) => c.evaluators.length > 0 && c.evalDone < c.evaluators.length },
  { label: '합격 안내', test: (_s, c) => c.stage === '최종 합격' },
]

function AddCandModal({ onClose, jobId }: { onClose: () => void; jobId: string }) {
  const { s, set, toast } = useApp()
  const [f, setF] = useState({ name: '', email: '', jobId: jobId || s.jobs.find((j) => j.open)?.id || '' })
  const job = jobOf(s, f.jobId)
  return (
    <Modal title="지원자 추가" subtitle="직접 등록한 지원자는 ‘지원 접수’ 단계로 들어가요" onClose={onClose}
      actions={<><Button onClick={onClose}>취소</Button><Button variant="primary" disabled={!f.name.trim() || !/\S+@\S+/.test(f.email) || !job} onClick={() => {
        set((d) => { d.cands.unshift({ id: uid('c-'), name: f.name.trim(), jobId: f.jobId, stage: '지원 접수', status: 'active', email: f.email, evaluators: [], evals: [], seedScore: null, evalDone: 0, memo: 0, appliedAt: TODAY, evidence: [], guided: job!.duties[0] ?? '', activity: [{ at: nowStamp(), type: '지원', text: `${job!.title} 공고에 직접 등록됐어요.` }], resumeFile: `${f.name.trim()}_이력서.pdf`, answers: [], portfolio: 'https://example.com', poolTags: [], recontact: '', poolNote: '' }) })
        toast('지원자를 추가했어요.'); onClose()
      }}>추가</Button></>}>
      <Field label="이름" required><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="이메일" required><input value={f.email} placeholder="name@email.com" onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <Field label="지원 공고"><Select value={f.jobId} onChange={(v) => setF({ ...f, jobId: v })} options={s.jobs.filter((j) => j.open).map((j) => ({ value: j.id, label: j.title }))} /></Field>
    </Modal>
  )
}

/* ───────── 지원자 목록 ───────── */
export function CandidatesList() {
  const { route } = useApp()
  return route.params.job ? <JobApplicants jobId={route.params.job} /> : <JobPicker />
}

function JobPicker() {
  const { s, go } = useApp()
  const [q, setQ] = useState('')
  const [scope, setScope] = useState('진행 중')
  const jobs = s.jobs.filter((j) => j.status !== '승인 대기' && j.status !== '공고 준비').filter((j) => scope === '전체' || (scope === '진행 중' ? j.status === '접수 중' : j.status !== '접수 중')).filter((j) => !q.trim() || (j.title + j.team).toLowerCase().includes(q.trim().toLowerCase()))
  return <main className="main-content recruitment-page advanced-pipeline">
    <Header title="지원자" description="공고를 선택하면 그 공고의 지원자와 전형 단계별 현황을 볼 수 있어요." />
    <div className="recruit-toolbar"><Segmented values={['진행 중', '마감·종료', '전체']} selected={scope} onChange={setScope} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="공고·팀 검색" aria-label="공고 검색" style={{ height: 36, padding: '0 12px', borderRadius: 8, border: '1px solid var(--border)', minWidth: 200 }} /></div>
    <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(200px, 1.6fr) 80px repeat(5, minmax(64px, 1fr)) 100px 28px', gap: 10, padding: '10px 16px', fontSize: 12, color: 'var(--text-muted)', background: 'var(--surface-2, #f6f7f9)' }}><span>공고</span><span>상태</span>{STAGES.map((st) => <span key={st} style={{ textAlign: 'center' }}>{st}</span>)}<span>확인할 일</span><span /></div>
      {jobs.length === 0 && <Empty title="해당하는 공고가 없어요" />}
      {jobs.map((j) => { const act = s.cands.filter((c) => !c.deleted && c.jobId === j.id && c.status === 'active'); const todo = act.filter((c) => CHECKS.slice(0, 3).some((ch) => ch.test(s, c))).length; return (
        <button type="button" key={j.id} onClick={() => go('지원자', { job: j.id })} style={{ display: 'grid', gridTemplateColumns: 'minmax(200px, 1.6fr) 80px repeat(5, minmax(64px, 1fr)) 100px 28px', gap: 10, padding: '12px 16px', alignItems: 'center', borderTop: '1px solid var(--border)', width: '100%', textAlign: 'left', background: 'transparent', fontSize: 13 }}>
          <span><strong style={{ fontSize: 14 }}>{j.title}</strong><br /><small style={{ color: 'var(--text-muted)' }}>{j.team} · {j.owner} · 지원자 {act.length}명</small></span>
          <Badge tone={j.status === '접수 중' ? 'indigo' : 'neutral'}>{j.status}</Badge>
          {STAGES.map((st) => { const n = act.filter((c) => c.stage === st).length; return <span key={st} style={{ textAlign: 'center', fontWeight: n ? 700 : 400, color: n ? 'inherit' : 'var(--text-muted)' }}>{n}</span> })}
          <span>{todo > 0 ? <Badge tone="warning">{todo}명 확인</Badge> : <small style={{ color: 'var(--text-muted)' }}>-</small>}</span><ChevronRight size={16} />
        </button>) })}
    </section>
  </main>
}

function JobApplicants({ jobId }: { jobId: string }) {
  const { s, set, toast, route, go } = useApp()
  const [tab, setTab] = useState('전형 진행 중')
  const [view, setView] = useState<'목록' | '보드'>('목록')
  const [open, setOpen] = useState<string[]>(STAGES)
  const [sel, setSel] = useState<string[]>([])
  const [modal, setModal] = useState<null | 'eval' | 'move' | 'end' | 'add' | 'mail'>(null)
  const [one, setOne] = useState<string[]>([])
  const [ivFor, setIvFor] = useState<string | null>(null)
  const [drag, setDrag] = useState<{ id: string; to: string } | null>(null)
  const [mail, setMail] = useState(true)
  const [owner, setOwner] = useState('')
  const [stage, setStage] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [focus, setFocus] = useState<number | null>(null)
  const [endFilter, setEndFilter] = useState('전체')
  const [poolSel, setPoolSel] = useState('')
  const [showRank, setShowRank] = useState(true)
  const [q, setQ] = useState('')
  const base = s.cands.filter((c) => !c.deleted && (!jobId || c.jobId === jobId))
  const active = base.filter((c) => c.status === 'active')
  const rows = active.filter((c) => (!owner || c.evaluators.includes(owner)) && (!stage || c.stage === stage) && (!q.trim() || (c.name + (c.email ?? '')).toLowerCase().includes(q.trim().toLowerCase())) && (!jobTitle || jobOf(s, c.jobId)?.title === jobTitle) && (focus === null || CHECKS[focus].test(s, c)))
  const rankMap = jobId && showRank ? rankByJob(s, jobId) : {}
  const selC = active.filter((c) => sel.includes(c.id))
  const cmpMsg = selC.length < 2 ? '비교하려면 지원자를 2명 이상 선택해 주세요.' : selC.length > 4 ? '한 번에 최대 4명까지 비교할 수 있어요.' : '서로 다른 공고의 지원자는 비교할 수 없어요. 같은 공고 지원자만 선택해 주세요.'
  useEffect(() => { setSel([]) }, [jobId])
  const canCompare = selC.length >= 2 && selC.length <= 4 && new Set(selC.map((c) => c.jobId)).size === 1
  const counts = CHECKS.map((ch) => active.filter((c) => ch.test(s, c)).length)
  const ids = (v: string[]) => v.length ? v : sel
  const run = (c: Cand, a: Act) => {
    if (a.run === 'eval') { setOne([c.id]); setModal('eval') }
    else if (a.run === 'move') { setOne([c.id]); setModal('move') }
    else if (a.run === 'iv') setIvFor(c.id)
    else if (a.run === 'detail') go('지원자', { id: c.id })
    else if (a.run === 'invite') { setOne([c.id]); setModal('mail') }
    else go('지원자', { id: c.id, v: 'offer' })
  }
  const toggleSel = (id: string) => setSel((all) => all.includes(id) ? all.filter((x) => x !== id) : [...all, id])
  const exportCsv = () => { download('지원자.csv', ['이름,공고,단계,평균점수,지원일', ...(sel.length ? rows.filter((c) => sel.includes(c.id)) : rows).map((c) => `${c.name},${jobOf(s, c.jobId)?.title},${c.stage},${candScore(c) ?? ''},${c.appliedAt}`)].join('\n')); toast('엑셀(CSV)로 내려받았어요.') }
  const ended = base.filter((c) => c.status === 'ended' && (endFilter === '전체' || c.result === endFilter))
  const pool = base.filter((c) => c.status === 'pool')
  const curPool = pool.find((c) => c.id === poolSel) ?? pool[0]
  const sugJob = curPool ? (s.jobs.find((j) => j.open && familyOf(j.title) === familyOf(jobOf(s, curPool.jobId)?.title ?? '')) ?? s.jobs.find((j) => j.open)) : undefined
  const scopeTitle = jobId ? jobOf(s, jobId)?.title : '전체 공고'
  return (
    <main className="main-content recruitment-page advanced-pipeline">
      <button type="button" className="back-link" onClick={() => go('지원자')}><ArrowLeft size={16} /> 공고 목록</button>
      <Header title={scopeTitle ?? '지원자'} description="이 공고에 지원한 사람과 전형 단계별 현황을 한곳에서 관리하세요." action={<Button variant="primary" onClick={() => setModal('add')}><Plus size={15} /> 지원자 추가</Button>} />
      <div className="pipeline-topbar">
        <div className="pipeline-tabs"><div className="segmented">{['전형 진행 중', '전형 종료', '인재풀'].map((item) => <button type="button" className={tab === item ? 'active' : ''} onClick={() => { setTab(item); setSel([]) }} key={item}>{item}</button>)}</div></div>

        {tab === '전형 진행 중' && <div className="view-toggle"><button type="button" className={view === '목록' ? 'active' : ''} onClick={() => setView('목록')}>목록</button><button type="button" className={view === '보드' ? 'active' : ''} onClick={() => setView('보드')}>보드</button></div>}
      </div>
      {tab === '전형 진행 중' ? <div className="pipeline-layout">
        <div className="pipeline-main">
          <div className="card" style={{ padding: 12, marginBottom: 10, display: 'flex', gap: 8, alignItems: 'stretch', flexWrap: 'wrap' }}>
            {STAGES.map((st, i) => { const n = active.filter((c) => c.stage === st).length; return <button type="button" key={st} onClick={() => setStage(stage === st ? '' : st)} style={{ flex: 1, minWidth: 96, textAlign: 'left', padding: '8px 12px', borderRadius: 10, background: stage === st ? 'var(--primary-soft)' : 'var(--surface-2, #f6f7f9)', border: stage === st ? '1px solid var(--primary)' : '1px solid transparent' }}><small style={{ color: 'var(--text-muted)' }}>{i + 1}. {st}</small><br /><strong style={{ fontSize: 18 }}>{n}</strong><small>명</small></button> })}
          </div>
          <div className="chip-toolbar" style={{ marginBottom: 8 }}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름·이메일 검색" aria-label="지원자 검색" style={{ height: 34, padding: '0 12px', borderRadius: 8, border: '1px solid var(--border)', minWidth: 200 }} /><label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}><input type="checkbox" aria-label="전체 선택" checked={rows.length > 0 && rows.every((c) => sel.includes(c.id))} onChange={(e) => setSel(e.target.checked ? rows.map((c) => c.id) : [])} /> 전체 선택 ({rows.length}명)</label></div>
          <div className="chip-toolbar"><FilterMenu label="담당자" value={owner} onChange={setOwner} options={[...new Set(active.flatMap((c) => c.evaluators))]} /><FilterMenu label="전형 단계" value={stage} onChange={setStage} options={STAGES} />{(owner || stage || jobTitle || focus !== null) && <button type="button" className="add-filter" onClick={() => { setOwner(''); setStage(''); setJobTitle(''); setFocus(null) }}><X size={13} /> 필터 초기화</button>}<span>총 {rows.length}명</span>{jobId && <button type="button" className="add-filter" onClick={() => setShowRank(!showRank)}><Sparkles size={13} /> 추천 순서 {showRank ? '끄기' : '보기'}</button>}</div>
          {view === '목록' ? <div className="full-stage-list">{rows.length === 0 && <div className="card"><Empty title="조건에 맞는 지원자가 없어요" /></div>}{STAGES.map((st) => {
            const items = rows.filter((c) => c.stage === st); if (!items.length) return null
            const isOpen = open.includes(st)
            return <section className="pipeline-group card" key={st}><button type="button" className="group-head" onClick={() => setOpen((all) => all.includes(st) ? all.filter((x) => x !== st) : [...all, st])}>{isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}<strong>{st}</strong><Badge tone={st.includes('인터뷰') ? 'indigo' : 'neutral'}>{items.length}명</Badge><span>{st === '최종 합격' ? '합격 안내를 보내 주세요' : '다음 액션을 확인해 주세요'}</span></button>
              {isOpen && <div className="advanced-candidate-table"><div className="advanced-candidate-head"><span className={`fake-checkbox ${items.every((c) => sel.includes(c.id)) ? 'checked' : ''}`} role="checkbox" aria-label={`${st} 전체 선택`} aria-checked={items.every((c) => sel.includes(c.id))} onClick={() => setSel((all) => items.every((c) => all.includes(c.id)) ? all.filter((x) => !items.some((c) => c.id === x)) : [...new Set([...all, ...items.map((c) => c.id)])])}>{items.every((c) => sel.includes(c.id)) && <Check size={12} />}</span><span>지원자</span><span>지원 공고</span><span>평균 점수</span><span>평가</span><span>평가자</span><span>일정 / 메모</span><span>다음 액션</span></div>
                {items.map((c) => { const iv = nextInterview(s, c); const a = nextAction(s, c); return (
                  <div role="button" tabIndex={0} className="advanced-candidate-row" onClick={() => go('지원자', { id: c.id })} key={c.id}>
                    <span className={`fake-checkbox ${sel.includes(c.id) ? 'checked' : ''}`} role="checkbox" aria-checked={sel.includes(c.id)} onClick={(e) => { e.stopPropagation(); toggleSel(c.id) }}>{sel.includes(c.id) && <Check size={12} />}</span>
                    <span className="candidate-person"><Avatar name={c.name} tone={toneOf(c.name)} /><strong style={{ whiteSpace: 'nowrap' }}>{c.name}</strong>{rankMap[c.id] && <Badge tone="indigo">추천 {rankMap[c.id]}</Badge>}{c.source && <Badge tone="neutral">{c.source === '자사 홈페이지 채용' ? '자사' : c.source === '채용 사이트' ? '사이트' : '직접'}</Badge>}{c.late && <Badge tone="warning">마감 후</Badge>}</span>
                    <span>{jobOf(s, c.jobId)?.title}</span>
                    <Score value={candScore(c)} />
                    <span>{c.evalDone}/{c.evaluators.length}</span>
                    <span className="avatar-stack small">{c.evaluators.length ? c.evaluators.slice(0, 2).map((n) => <Avatar key={n} name={n} tone={toneOf(n)} />) : <Badge tone="warning">미지정</Badge>}</span>
                    <span className="schedule-memo"><span>{iv?.date === TODAY && <Badge tone="warning">오늘</Badge>}{iv ? `${md(iv.date)} ${iv.time}` : '-'}</span><small><MessageSquareText size={12} /> {c.memo}</small></span>
                    <span className="row-actions" onClick={(e) => e.stopPropagation()}>{st === '최종 합격' ? <><Button variant="primary" onClick={() => run(c, a)}>합격 안내 메일</Button><Button variant="ghost" onClick={() => { setOne([c.id]); setModal('end') }}>전형 종료하기</Button></> : <Button variant="secondary" onClick={() => run(c, a)}>{a.label}</Button>}</span>
                  </div>) })}
              </div>}
            </section>
          })}</div> : (
            <div className="kanban-scroll"><div className="kanban-board" style={{ gridTemplateColumns: `repeat(${STAGES.length}, 210px)`, minWidth: STAGES.length * 220 }}>{STAGES.map((st) => <section className="kanban-column" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const id = e.dataTransfer.getData('text/plain'); const c = candOf(s, id); if (c && c.stage !== st) setDrag({ id, to: st }) }} key={st}>
              <div className="kanban-head"><strong>{st}</strong><Badge>{rows.filter((c) => c.stage === st).length}</Badge></div>
              {rows.filter((c) => c.stage === st).map((c) => { const iv = nextInterview(s, c); return <article draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)} onClick={() => go('지원자', { id: c.id })} className="kanban-card card" key={c.id}><div><Avatar name={c.name} tone={toneOf(c.name)} /><strong>{c.name}</strong><GripVertical size={15} /></div><span>{jobOf(s, c.jobId)?.title}</span><div><Score value={candScore(c)} /><span><MessageSquareText size={12} /> {c.memo}</span></div>{iv && <small><CalendarDays size={12} /> {md(iv.date)} {iv.time}</small>}</article> })}
            </section>)}</div></div>
          )}
        </div>
        <aside className="pipeline-checklist card"><div className="checklist-head"><strong>확인할 일</strong><span>오늘 기준 · {jobId ? '선택 공고' : '전체 공고'}</span></div>{CHECKS.map((ch, i) => <button type="button" className={focus === i ? 'active' : ''} key={ch.label} onClick={() => { setView('목록'); setFocus(focus === i ? null : i) }}><span>{ch.label}</span><strong>{counts[i]}</strong><ChevronRight size={15} /></button>)}</aside>
      </div> : tab === '전형 종료' ? (
        <section className="ended-candidates card"><div className="ended-toolbar"><div>{['전체', '합격', '불합격', '지원 철회'].map((item) => <button type="button" className={endFilter === item ? 'active' : ''} onClick={() => setEndFilter(item)} key={item}>{item}</button>)}</div><span>총 {ended.length}명</span></div>
          <div className="ended-head"><span>지원자</span><span>지원 공고</span><span>결과</span><span>종료 사유</span><span>종료일</span><span /></div>
          {ended.length === 0 && <Empty title="해당하는 지원자가 없어요" />}
          {ended.map((c) => <div className="ended-row" style={{ cursor: 'pointer' }} onClick={() => go('지원자', { id: c.id })} key={c.id}><span className="candidate-person"><Avatar name={c.name} tone={toneOf(c.name)} /><strong>{c.name}</strong>{c.source && <Badge tone="neutral">{c.source === '자사 홈페이지 채용' ? '자사' : c.source === '채용 사이트' ? '사이트' : '직접'}</Badge>}{c.late && <Badge tone="warning">마감 후</Badge>}</span><span>{jobOf(s, c.jobId)?.title}</span><Badge tone={c.result === '합격' ? 'indigo' : c.result === '불합격' ? 'danger' : 'neutral'}>{c.result}</Badge><span>{c.endReason}</span><span>{ymd(c.endDate ?? '')}</span>
            <span style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>{c.converted ? <Button variant="secondary" onClick={() => go('지원자', { id: c.id })}>상세 보기</Button> : <><Button variant="secondary" onClick={() => { set((d) => restoreCand(d, c.id)); toast('전형을 다시 진행해요.') }}>복구</Button><Button variant="secondary" onClick={() => { set((d) => addToPool(d, c.id, [familyLabel(jobOf(s, c.jobId)?.title ?? '')], addDays(TODAY, 90), c.endReason ?? '')); toast('인재풀로 보냈어요.') }}>인재풀로 보내기</Button></>}</span></div>)}
        </section>
      ) : (
        <div className="talent-layout"><div className="talent-list card"><div className="talent-head"><span>후보자</span><span>태그</span><span>이전 지원 공고</span><span>재연락 예정일</span><span>메모</span></div>
          {pool.length === 0 && <Empty title="인재풀이 비어 있어요" text="전형 종료 시 ‘인재풀에 보관’을 선택하면 여기에 모여요." />}
          {pool.map((c) => <button type="button" className="talent-row" style={curPool?.id === c.id ? { background: 'var(--primary-soft)' } : undefined} onClick={() => setPoolSel(c.id)} onDoubleClick={() => go('지원자', { id: c.id })} key={c.id}><span className="candidate-person"><Avatar name={c.name} tone={toneOf(c.name)} /><strong>{c.name}</strong>{c.source && <Badge tone="neutral">{c.source === '자사 홈페이지 채용' ? '자사' : c.source === '채용 사이트' ? '사이트' : '직접'}</Badge>}{c.late && <Badge tone="warning">마감 후</Badge>}</span><span className="talent-tags">{c.poolTags.map((t) => <Badge key={t}>{t}</Badge>)}</span><span>{jobOf(s, c.jobId)?.title}</span><span><CalendarDays size={13} />{ymd(c.recontact)}</span><span><MessageSquareText size={13} />{c.memo}</span></button>)}
        </div>
          {curPool && sugJob && <aside className="talent-ai card"><div className="ai-symbol"><Sparkles size={18} /></div><Badge tone="ai">AI 제안</Badge><strong>진행 중 공고와 맞는 후보</strong><span>{curPool.name} · {sugJob.title}</span><div>{(curPool.evidence.filter((e) => e.picked).map((e) => e.tag).slice(0, 2).length ? curPool.evidence.filter((e) => e.picked).map((e) => e.tag).slice(0, 2) : sugJob.skills.slice(0, 2)).map((t) => <Badge tone="indigo" key={t}>{t}</Badge>)}</div><p>이전 평가에서 확인된 역량이 현재 공고의 핵심 역량 {Math.max(1, curPool.evidence.filter((e) => e.picked && sugJob.skills.some((k) => e.tag.includes(k.slice(0, 2)))).length || 3)}개와 일치해요. 재연락 전에 평가자가 직접 확인해 주세요. {curPool.poolNote && `메모: ${curPool.poolNote}`}</p>
            <Button variant="primary" onClick={() => { set((d) => { const c = candOf(d, curPool.id)!; restoreCand(d, c.id); c.jobId = sugJob.id; c.stage = '지원 접수'; c.evals = []; c.evalDone = 0; addActivity(c, '재연락', `${sugJob.title} 공고에 인재풀에서 추가했어요.`) }); toast(`${curPool.name}님을 ${sugJob.title} 공고에 추가했어요.`); setTab('전형 진행 중') }}>이 공고에 추가</Button></aside>}
        </div>
      )}
      {sel.length > 0 && tab === '전형 진행 중' && <div className="bulk-bar recruitment-bulk"><span><strong>{sel.length}명</strong> 선택됨</span><div><Button variant="ghost" onClick={() => { setOne([]); setModal('eval') }}>평가자 지정</Button><Button variant="ghost" onClick={() => { setOne([]); setModal('move') }}>전형 단계 변경</Button><Button variant="primary" onClick={() => canCompare ? go('지원자 비교', { ids: selC.map((c) => c.id).join(',') }) : toast(cmpMsg)}><Sparkles size={14} /> 비교하기</Button><Button variant="secondary" onClick={() => { setOne([]); setModal('mail') }}><Mail size={14} /> 메일 보내기</Button><Button variant="ghost" onClick={() => { setOne([]); setModal('end') }}>전형 종료</Button><Button variant="secondary" onClick={exportCsv}><Download size={14} /> 엑셀 다운로드</Button></div></div>}
      {drag && (() => { const c = candOf(s, drag.id)!; return <div className="confirm-overlay"><div className="confirm-modal card"><div className="confirm-alert"><Mail size={22} /></div><strong>전형 단계를 변경할까요?</strong><p>{c.name}님을 ‘{drag.to}’ 단계로 이동하고 안내 메일을 보낼 수 있어요.</p><div className="stage-change-summary"><span>{c.stage}</span><ArrowRight size={16} /><strong>{drag.to}</strong></div><label className="confirm-check" onClick={() => setMail(!mail)} style={{ cursor: 'pointer' }}><span className={`fake-checkbox ${mail ? 'checked' : ''}`}>{mail && <Check size={12} />}</span>단계 변경 안내 메일 보내기</label><div><Button variant="secondary" onClick={() => setDrag(null)}>취소</Button><Button variant="primary" onClick={() => { set((d) => { moveCand(d, drag.id, drag.to); if (mail) addActivity(candOf(d, drag.id)!, '메일', `${drag.to} 단계 안내 메일을 보냈어요.`) }); toast(`${c.name}님을 ${drag.to} 단계로 옮겼어요.`); setDrag(null) }}>{mail ? '변경하고 메일 보내기' : '변경'}</Button></div></div></div> })()}
      {modal === 'add' && <AddCandModal jobId={jobId} onClose={() => setModal(null)} />}
      {modal === 'mail' && <QuickMailModal ids={ids(one)} onClose={() => setModal(null)} onSent={() => setSel([])} />}
      {modal === 'eval' && <EvaluatorModal ids={ids(one)} onClose={() => { setModal(null); setSel([]); setOne([]) }} />}
      {modal === 'move' && <MoveModal ids={ids(one)} onClose={() => { setModal(null); setSel([]); setOne([]) }} />}
      {modal === 'end' && <EndModal ids={ids(one)} onClose={() => { setModal(null); setSel([]); setOne([]) }} />}
      {ivFor && <InterviewModal candId={ivFor} onClose={() => setIvFor(null)} />}
    </main>
  )
}
const familyLabel = (t: string) => ({ be: '백엔드', fe: '프론트엔드', de: '디자인', sa: '세일즈', da: '데이터' } as Record<string, string>)[familyOf(t)] ?? '기타'

/* ───────── 이력서 뷰어 ───────── */
function PdfViewer({ c, job, large, kind = '이력서', hl = '' }: { c: Cand; job: Job; large?: boolean; kind?: FileKind; hl?: string }) {
  const { toast } = useApp()
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => { if (hl) setTimeout(() => root.current?.querySelector('.hl-active')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60) }, [hl, kind])
  const cls = (t: string, base = '') => (hl && t.startsWith(hl.slice(0, 12)) ? 'highlight-line hl-active' : base)
  const [page, setPage] = useState(1)
  const lines = resumeLines(job.title)
  const fileName = c.files?.find((f) => f.kind === kind)?.name ?? c.resumeFile
  return (
    <section className="pdf-viewer card" ref={root}><div className="pdf-toolbar"><strong>{fileName}</strong><span>{page} / 2</span>
      {large ? <Button variant="ghost" onClick={() => toast('이력서를 내려받았어요. (데모)')}><Download size={14} /></Button> : <><button type="button" aria-label="이전" onClick={() => setPage(Math.max(1, page - 1))}><ChevronLeft size={16} /></button><button type="button" aria-label="다음" onClick={() => setPage(Math.min(2, page + 1))}><ChevronRight size={16} /></button></>}</div>
      <div className={`pdf-page ${large ? 'large' : ''}`}><div className="resume-name">{c.name}</div><span>{job.title}</span><i />
        {kind === '포트폴리오' ? <><strong>프로젝트 1 · 핵심 화면 개편</strong><p className={cls(lines[1], hl ? '' : 'highlight-line')}>{lines[1]}</p><strong>프로젝트 2</strong><p className={cls(lines[2])}>{lines[2]}</p><strong>사용 도구</strong><p>{job.skills.join(' · ')}</p></> : kind === '자기소개서' ? <><strong>지원 동기</strong><p>{c.answers[0]?.a ?? '제품과 팀의 성장에 기여하고 싶어 지원했습니다.'}</p><strong>입사 후 하고 싶은 일</strong><p>{job.duties[0]}</p></> : page === 1 ? <><strong>경력 요약</strong><p className={cls(lines[0])}>{lines[0]}</p><strong>주요 경험</strong><p className={cls(lines[1], hl ? '' : 'highlight-line')}>{lines[1]}</p><p className={cls(lines[2])}>{lines[2]}</p><strong>기술</strong><p>{job.skills.join(' · ')}</p></> : <><strong>프로젝트</strong><p>{lines[3] ?? lines[2]}</p><strong>학력 · 자격</strong><p>컴퓨터공학 학사 · 관련 자격증 2건</p></>}
      </div>
    </section>
  )
}

/* ───────── 지원자 상세 (3단) ───────── */

const calStamp = (i: Interview, add = 0) => { const [h, m] = i.time.split(':').map(Number); const mins = h * 60 + m + add; return `${i.date.replaceAll('-', '')}T${String(Math.floor(mins / 60)).padStart(2, '0')}${String(mins % 60).padStart(2, '0')}00` }
const calOpen = (i: Interview, name: string) => {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: `[면접] ${name} · ${i.round ?? i.stage}`, dates: `${calStamp(i)}/${calStamp(i, i.dur)}`, details: `면접관: ${i.interviewers.join(', ')}`, location: i.location ?? '' })
  window.open(`https://calendar.google.com/calendar/render?${q.toString()}`, '_blank', 'noopener')
}
const calIcs = (i: Interview, name: string) => download(`interview-${name}.ics`, ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//flow//KO', 'BEGIN:VEVENT', `UID:${i.id}@flow`, `DTSTAMP:${calStamp(i)}`, `DTSTART:${calStamp(i)}`, `DTEND:${calStamp(i, i.dur)}`, `SUMMARY:[면접] ${name} · ${i.round ?? i.stage}`, `LOCATION:${i.location ?? ''}`, `DESCRIPTION:면접관 ${i.interviewers.join(', ')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'))

function QuestionKit({ c, onSchedule }: { c: Cand; onSchedule: () => void }) {
  const { s } = useApp()
  const job = jobOf(s, c.jobId)
  const { picks, toggle, move, clear, copy } = usePicks(c)
  const meta = job ? qMetaOf(s, c, job) : {}
  const types = picks.reduce<Record<string, number>>((acc, q) => { const t = meta[q]?.type ?? '경험'; acc[t] = (acc[t] ?? 0) + 1; return acc }, {})
  const tags = [...new Set(picks.map((q) => meta[q]?.tag).filter(Boolean))]
  return <>
    <section className="card" style={{ padding: 14, position: 'sticky', top: 76, maxHeight: 'calc(100vh - 96px)', overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><strong>면접 질문 템플릿</strong><Badge tone="ai">{picks.length}개</Badge>{picks.length > 0 && <Badge>약 {picks.length * Q_MIN}분</Badge>}</div>
      <small style={{ color: 'var(--text-muted)' }}>왼쪽에서 템플릿에 추가한 질문이 여기에 모여요. 순서를 바꿔 면접 질문지로 쓰세요.</small>
      {picks.length === 0 ? <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '10px 0 0' }}>아직 템플릿에 추가한 질문이 없어요.</p> : <>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 10 }}>{Object.entries(types).map(([k, n]) => <Badge key={k}>{k} {n}</Badge>)}</div>
        {tags.length > 0 && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>확인 역량 · {tags.join(', ')}</div>}
        <div style={{ display: 'grid', gap: 6, marginTop: 10 }}>{picks.map((q, i) => <div key={q} style={{ display: 'flex', gap: 6, fontSize: 12, alignItems: 'flex-start', padding: '7px 8px', border: '1px solid var(--border)', borderRadius: 8 }}>
          <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{i + 1}</span>
          <span style={{ flex: 1, lineHeight: 1.45 }}>{q}<br /><small style={{ color: 'var(--text-muted)' }}>{meta[q] ? `${meta[q].tag} · ${meta[q].type}` : '직접 추가'} · {Q_MIN}분</small></span>
          <span style={{ display: 'grid', gap: 2 }}><button type="button" aria-label="위로" disabled={i === 0} onClick={() => move(i, -1)} style={{ background: 'transparent', color: 'var(--text-muted)', lineHeight: 1 }}>▲</button><button type="button" aria-label="아래로" disabled={i === picks.length - 1} onClick={() => move(i, 1)} style={{ background: 'transparent', color: 'var(--text-muted)', lineHeight: 1 }}>▼</button></span>
          <button type="button" aria-label="질문 빼기" onClick={() => toggle(q)} style={{ background: 'transparent', color: 'var(--text-muted)' }}><X size={13} /></button></div>)}</div></>}
      <div style={{ display: 'flex', gap: 6, marginTop: 12, flexWrap: 'wrap' }}><Button variant="secondary" disabled={!picks.length} onClick={copy}><Copy size={13} /> 질문지 복사</Button><Button variant="ghost" disabled={!picks.length} onClick={clear}>비우기</Button></div>
      <div style={{ marginTop: 8 }}><Button variant="primary" onClick={onSchedule}><CalendarDays size={13} /> 면접 일정 만들기</Button></div>
    </section>
    <section className="card" style={{ padding: 14, fontSize: 12 }}>
      <strong>지원 정보</strong>
      <div style={{ marginTop: 6, display: 'grid', gap: 3, color: 'var(--text-muted)' }}><span>지원일 · {c.appliedAt}</span><span>이메일 · {c.email}</span>{c.source && <span>접수 경로 · {c.source}</span>}<span>평가자 · {c.evaluators.length ? c.evaluators.join(', ') : '미지정'}</span></div>
    </section>
  </>
}

export function CandidateDetail({ id }: { id: string }) {
  const { s, set, toast, go, can, user, route } = useApp()
  const c = candOf(s, id)
  const [tab, setTab] = useState('AI 서류 요약')
  const [docKind, setDocKind] = useState<FileKind>('이력서')
  const [hl, setHl] = useState('')
  const [modal, setModal] = useState<null | 'iv' | 'eval' | 'move' | 'end' | 'pool' | 'evform' | 'evid'>(null)
  const [memo, setMemo] = useState('')
  const [qs, setQs] = useState<string[]>([])
  const [ev, setEv] = useState({ tag: '', text: '', source: '' })
  const [pool, setPool] = useState({ tags: ['백엔드'], recontact: addDays(TODAY, 90), note: '' })
  const [mailTpl, setMailTpl] = useState(s.mailTpls[0]?.id ?? '')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [guided, setGuided] = useState(c?.guided ?? '')
  const tpl = s.mailTpls.find((t) => t.id === mailTpl)
  const job = c ? jobOf(s, c.jobId) : undefined
  const fill = (t: string) => c && job ? t.replaceAll('#후보자', c.name).replaceAll('#회사', 'flow').replaceAll('#채용공고', job.title).replaceAll('#전형단계', c.stage) : t
  useEffect(() => { if (tpl) { setSubject(fill(tpl.subject)); setBody(fill(tpl.body)) } }, [mailTpl, id]) // eslint-disable-line
  useEffect(() => { setGuided(c?.guided ?? ''); setDocKind('이력서') }, [id]) // eslint-disable-line
  if (!c || !job) return <main className="main-content"><Empty title="지원자를 찾을 수 없어요" action={<Button onClick={() => go('지원자')}>목록으로</Button>} /></main>
  if (route.params.v === 'eval') return <EvaluatorWorkspace c={c} job={job} onBack={() => go('지원자', { id: c.id })} />
  if (route.params.v === 'offer') return <OfferFlow c={c} job={job} onBack={() => go('지원자')} />
  const stageEvals = c.evals.filter((e) => e.stage === c.stage)
  const ivs = s.interviews.filter((i) => i.candId === c.id).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const stageAvg = job.stages.map((st) => { const es = c.evals.filter((e) => e.stage === st); return [st, es.length ? Math.round((es.reduce((a, e) => a + e.score, 0) / es.length) * 10) / 10 : null] as [string, number | null] }).filter(([st, v]) => v !== null || st === c.stage).slice(0, 5)
  const dist = [5, 4, 3, 2, 1].map((n) => { const all = c.evals.flatMap((e) => e.rubric); return [`${n}점`, all.length ? Math.round((all.filter((r) => r.score === n).length / all.length) * 100) : 0] as [string, number] })
  const upd = (eid: string, fn: (e: Cand['evidence'][number]) => void) => set((d) => { const e = candOf(d, c.id)!.evidence.find((x) => x.id === eid); if (e) fn(e) })
  const picked = c.evidence.filter((e) => e.picked)
  const allConfirmed = picked.length > 0 && c.evidence.every((e) => e.confirmed === e.picked)
  const active = c.status === 'active'
  const showOffer = c.stage === '처우 협의' || c.stage === '최종 합격' || s.offers.some((o) => o.candId === c.id)
  const status = active ? '전형 진행 중' : c.status === 'pool' ? '인재풀' : c.result ?? ''
  const tabs = ['AI 서류 요약', '평가', '면접', '메모', '메일']
  return (
    <main className="main-content candidate-detail-three">
      <div className="detail-page-head"><button type="button" className="back-link" onClick={() => go('지원자')}><ArrowLeft size={16} /> 지원자 목록</button>
        <div><Avatar name={c.name} tone={toneOf(c.name)} /><span><strong>{c.name}</strong><small>{job.title} · {c.stage}</small></span><Badge tone={active ? 'indigo' : 'neutral'}>{status}</Badge></div>
        {active && <>
          <Button variant="secondary" onClick={() => go('지원자', { id: c.id, v: 'eval' })}><UserCheck size={14} /> 평가자 화면</Button>
          {showOffer && <Button variant="secondary" onClick={() => go('지원자', { id: c.id, v: 'offer' })}>오퍼 관리</Button>}
          <Button variant="primary" disabled={c.stage === '최종 합격'} onClick={() => setModal('move')}>다음 단계로</Button>
          <span><MoreMenu items={[{ label: '평가자 지정', onClick: () => setModal('eval') }, { label: '면접 일정 만들기', onClick: () => setModal('iv') }, { label: '인재풀에 보관', onClick: () => setModal('pool') }, { label: '불합격·철회 처리', danger: true, onClick: () => setModal('end') }]} /></span></>}
        {!active && !c.converted && <Button variant="primary" onClick={() => { set((d) => restoreCand(d, c.id)); toast('전형을 다시 진행해요.') }}>전형 재개</Button>}
        {c.converted && <Button variant="primary" onClick={() => go('지원자', { id: c.id })}>상세 보기</Button>}
      </div>
      <div className="three-column-layout">
        <aside className="document-column">{c.source && <section className="card" style={{ padding: '10px 12px', marginBottom: 8, fontSize: 12, display: 'grid', gap: 4 }}><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}><strong>{c.source}</strong>에서 가져옴<Badge tone={c.consent ? 'indigo' : 'danger'}>{c.consent ? '개인정보 동의 확인' : '동의 미확인'}</Badge>{c.late && <Badge tone="warning">마감 후 접수</Badge>}</div><span style={{ color: 'var(--text-muted)' }}>원본 서류는 외부에서 받은 그대로 보관돼요.</span></section>}
          <div className="doc-tabs">{(['이력서', '포트폴리오', '자기소개서'] as FileKind[]).map((k) => { const has = !c.files || c.files.some((f) => f.kind === k); return <button type="button" key={k} disabled={!has} className={docKind === k ? 'active' : ''} onClick={() => { setDocKind(k); setHl('') }}>{k}{has ? '' : ' 없음'}</button> })}</div><PdfViewer c={c} job={job} kind={docKind} hl={hl} />
          <section className="application-answers card"><strong>지원서 문항 답변</strong>{c.answers.length === 0 && <p>작성된 답변이 없어요.</p>}{c.answers.map((a) => <div key={a.q}><span>{a.q}</span><p>{a.a}</p></div>)}<a href={c.portfolio} target="_blank" rel="noreferrer"><ExternalLink size={13} /> 포트폴리오 링크</a></section></aside>
        <section className="candidate-center card"><div className="center-tabs">{tabs.map((item) => <button type="button" className={tab === item ? 'active' : ''} onClick={() => setTab(item)} key={item}>{item}{item === 'AI 서류 요약' && <Sparkles size={11} />}</button>)}</div>
          <div className="center-content">
            {tab === '평가' && <><div className="detail-card-title"><div><strong>평가자별 평가</strong><span>{c.evaluators.length ? `${c.evaluators.length}명 중 ${stageEvals.length}명이 평가를 완료했어요.` : '평가자를 먼저 지정해 주세요.'}</span></div>{c.evaluators.length > 0 && <Badge tone="warning">{stageEvals.length}/{c.evaluators.length} 완료</Badge>}{active && <Button variant="secondary" onClick={() => setModal('evform')}>평가 작성</Button>}</div>
              {c.evals.length === 0 && <Empty title="제출된 평가가 없어요" />}
              {c.evals.map((e) => <article className="compact-evaluation" key={e.id}><div><Avatar name={e.evaluator} tone="blue" /><span><strong>{e.evaluator}</strong><small>{e.role} · {e.stage} 평가 제출 완료</small></span><Badge tone={e.verdict === '추천' ? 'indigo' : e.verdict === '보류' ? 'warning' : 'danger'}>{e.verdict}</Badge><strong>{e.score} / 5</strong></div><p>{e.comment}</p>{e.rubric.map((r) => <div className="evaluation-line" key={r.label}><strong>{r.label}</strong><span className="mini-score">{r.score}</span><span>{r.note}</span></div>)}</article>)}</>}
            {tab === 'AI 서류 요약' && <AiSummary c={c} job={job} onDoc={(k, line) => { setDocKind(k as FileKind); setHl(line ?? '') }} />}
            {tab === '면접' && <div className="candidate-activity"><div className="detail-card-title"><div><strong>면접 일정</strong><span>{ivs.length}건</span></div>{active && <Button variant="secondary" onClick={() => setModal('iv')}><Plus size={14} /> 일정 추가</Button>}</div>
              {ivs.length === 0 && <Empty title="예정된 면접이 없어요" />}
              {ivs.map((i) => <div key={i.id}><span className="activity-dot" /><small>{mdw(i.date)} {i.time} · {i.dur}분</small><strong>{i.round ?? i.stage}{i.done && ' (완료)'}</strong><p>{i.interviewers.join(', ')} · {i.location}</p>{!i.done && <><Button variant="secondary" onClick={() => calOpen(i, c.name)}><CalendarDays size={13} /> 구글 캘린더에 추가</Button> <Button variant="ghost" onClick={() => calIcs(i, c.name)}>.ics 받기</Button> <Button variant="ghost" onClick={() => { set((d) => resendIvMail(d, i.id)); toast('안내 메일을 다시 보냈어요.') }}>메일 다시 보내기</Button> </>}{!i.done && <Button variant="secondary" onClick={() => { set((d) => { d.interviews.find((x) => x.id === i.id)!.done = true; addActivity(candOf(d, c.id)!, '면접', `${i.stage} 면접을 완료 처리했어요.`) }); toast('완료 처리했어요. 평가를 작성해 주세요.') }}>완료 처리</Button>}</div>)}</div>}
            {tab === '메모' && <div className="candidate-activity">
              <div className="mail-compose-row"><span>메모</span><input value={memo} placeholder="함께 채용을 진행하는 담당자에게 공유할 메모를 남겨요" onChange={(e) => setMemo(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && memo.trim()) { set((d) => { const cc = candOf(d, c.id)!; addActivity(cc, '메모', `${user}: ${memo.trim()}`); cc.memo += 1 }); setMemo(''); toast('메모를 남겼어요.') } }} /><Button variant="secondary" disabled={!memo.trim()} onClick={() => { set((d) => { const cc = candOf(d, c.id)!; addActivity(cc, '메모', `${user}: ${memo.trim()}`); cc.memo += 1 }); setMemo(''); toast('메모를 남겼어요.') }}>남기기</Button></div>
              {c.activity.filter((a) => a.type === '메모').map((a, i) => <div key={i}><span className="activity-dot" /><small>{a.at}</small><strong>{a.type}</strong><p>{a.text}</p></div>)}</div>}
            {tab === '메일' && <div className="candidate-mail"><div className="mail-compose-row"><span>받는 사람</span><strong>{c.name} &lt;{c.email}&gt;</strong></div><div className="mail-compose-row"><span>템플릿</span><Select value={mailTpl} onChange={setMailTpl} options={s.mailTpls.map((t) => ({ value: t.id, label: t.name }))} /></div><div className="mail-compose-row"><span>제목</span><input value={subject} onChange={(e) => setSubject(e.target.value)} /></div><textarea value={body} onChange={(e) => setBody(e.target.value)} />
              <div><Button variant="secondary" onClick={() => go('메일', { cand: c.id })}>메일 화면에서 열기</Button><Button variant="primary" disabled={!subject.trim() || !body.trim()} onClick={() => { set((d) => { addActivity(candOf(d, c.id)!, '메일', `메일 발송: ${subject}`); d.feed.unshift({ id: uid('f'), text: `${c.name}님에게 메일을 보냈어요: ${subject}`, at: nowStamp(), to: '메일' }) }); toast(`${c.name}님에게 메일을 보냈어요.`) }}><Send size={14} /> 메일 보내기</Button></div></div>}
          </div></section>
        <aside className="candidate-right"><QuestionKit c={c} onSchedule={() => setModal('iv')} /></aside>
      </div>
      {modal === 'iv' && <InterviewModal candId={c.id} onClose={() => setModal(null)} />}
      {modal === 'eval' && <EvaluatorModal ids={[c.id]} onClose={() => setModal(null)} />}
      {modal === 'move' && <MoveModal ids={[c.id]} onClose={() => setModal(null)} />}
      {modal === 'end' && <EndModal ids={[c.id]} onClose={() => setModal(null)} />}
      {modal === 'evform' && <EvalForm cand={c} onDone={() => setModal(null)} />}
      {modal === 'pool' && <Modal title="인재풀에 보관" onClose={() => setModal(null)} actions={<><Button onClick={() => setModal(null)}>취소</Button><Button variant="primary" onClick={() => { set((d) => addToPool(d, c.id, pool.tags, pool.recontact, pool.note)); toast('인재풀에 보관했어요.'); setModal(null) }}>보관</Button></>}>
        <Field label="태그"><TagInput values={pool.tags} onChange={(tags) => setPool({ ...pool, tags })} placeholder="태그 입력 후 Enter" /></Field><Field label="재연락 예정일"><input type="date" value={pool.recontact} onChange={(e) => setPool({ ...pool, recontact: e.target.value })} /></Field><Field label="메모"><textarea value={pool.note} onChange={(e) => setPool({ ...pool, note: e.target.value })} /></Field></Modal>}
      {modal === 'evid' && <Modal title="역량 근거 추가" onClose={() => setModal(null)} actions={<><Button onClick={() => setModal(null)}>취소</Button><Button variant="primary" disabled={!ev.tag || !ev.text} onClick={() => { set((d) => candOf(d, c.id)!.evidence.push({ id: uid('e'), tag: ev.tag, text: ev.text, source: ev.source || `${c.stage} · ${user}`, confirmed: false, picked: true })); toast('근거를 추가했어요.'); setModal(null) }}>추가</Button></>}>
        <Field label="역량"><input value={ev.tag} onChange={(e) => setEv({ ...ev, tag: e.target.value })} placeholder="예: 문제 구조화" /></Field><Field label="관찰 내용"><textarea value={ev.text} onChange={(e) => setEv({ ...ev, text: e.target.value })} /></Field><Field label="출처"><input value={ev.source} onChange={(e) => setEv({ ...ev, source: e.target.value })} placeholder="예: 최종 면접 · 정하늘" /></Field></Modal>}
    </main>
  )
}

/* ───────── 평가자 화면 ───────── */
function EvaluatorWorkspace({ c, job, onBack }: { c: Cand; job: Job; onBack: () => void }) {
  const { s, set, toast, user } = useApp()
  const labels = rubricLabels(job.title)
  const me = c.evaluators.includes(user) ? user : c.evaluators[0] ?? user
  const mine = c.evals.find((e) => e.evaluator === me && e.stage === c.stage)
  const [scores, setScores] = useState<number[]>(mine ? mine.rubric.map((r) => r.score) : labels.map(() => 0))
  const [notes, setNotes] = useState<string[]>(mine ? mine.rubric.map((r) => r.note) : labels.map(() => ''))
  const [overall, setOverall] = useState(mine?.comment ?? '')
  const [verdict, setVerdict] = useState<'추천' | '보류' | '비추천'>(mine?.verdict ?? '추천')
  const submitted = !!mine
  const ready = scores.every((x) => x > 0) && overall.trim().length >= 5
  const others = c.evals.filter((e) => e.stage === c.stage && e.evaluator !== me)
  return (
    <main className="main-content evaluator-workspace"><div className="evaluator-page-head"><button type="button" className="back-link" onClick={onBack}><ArrowLeft size={16} /> 지원자 상세</button><div><strong>{c.name} · {c.stage} 평가</strong><span>{job.title} · 평가자 {me}</span></div><Badge tone={submitted ? 'indigo' : 'warning'}>{submitted ? '제출 완료' : '작성 중'}</Badge></div>
      <div className="evaluator-split"><PdfViewer c={c} job={job} large />
        <section className="evaluator-form card">
          {!submitted ? <div className="privacy-score-lock"><CircleAlert size={17} /><span><strong>다른 평가자의 점수는 숨겨져 있어요</strong>본인의 평가를 제출한 후 확인할 수 있습니다.</span></div>
            : <div className="privacy-score-lock" style={{ background: 'var(--primary-soft)' }}><CheckCircle2 size={17} /><span><strong>다른 평가자의 평가</strong>{others.length ? others.map((e) => `${e.evaluator} ${e.score}점(${e.verdict})`).join(' · ') : '아직 제출한 다른 평가자가 없어요.'}</span></div>}
          {labels.map((l, i) => <div className="score-question" key={l}><div><strong>{l}</strong><span>{job.skills[i] ? `${job.skills[i]} 관점에서 근거를 확인하세요.` : '구체적 사례를 근거로 평가하세요.'}</span></div><div className="score-buttons">{[1, 2, 3, 4, 5].map((n) => <button type="button" disabled={submitted} className={scores[i] === n ? 'selected' : ''} onClick={() => setScores(scores.map((v, k) => k === i ? n : v))} key={n}>{n}</button>)}</div><textarea disabled={submitted} value={notes[i]} placeholder="점수의 근거를 작성해 주세요." onChange={(e) => setNotes(notes.map((v, k) => k === i ? e.target.value : v))} /></div>)}
          <label className="overall-comment"><span>종합 의견</span><textarea disabled={submitted} value={overall} onChange={(e) => setOverall(e.target.value)} placeholder="지원자의 강점과 추가로 확인할 점을 작성해 주세요." /></label>
          <div className="verdict-select"><span>추천 여부</span><div>{(['추천', '보류', '비추천'] as const).map((item) => <button type="button" disabled={submitted} className={verdict === item ? 'selected' : ''} onClick={() => setVerdict(item)} key={item}>{item}</button>)}</div></div>
          <div className="evaluator-submit">{submitted ? <span className="saved"><CheckCircle2 size={16} /> 평가가 제출됐어요. 다른 평가를 확인할 수 있어요.</span> : <><Button variant="secondary" onClick={() => toast('임시 저장했어요.')}>임시 저장</Button><Button variant="primary" disabled={!ready} onClick={() => { const avg = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10; set((d) => submitEval(d, c.id, { evaluator: me, role: '평가자', verdict, score: avg, comment: overall, stage: c.stage, rubric: labels.map((l, i) => ({ label: l, score: scores[i], note: notes[i] })) })); toast('평가를 제출했어요.') }}>평가 제출하기</Button></>}</div>
        </section></div><span hidden>{s.role}</span></main>
  )
}

/* ───────── 오퍼 ───────── */
function OfferFlow({ c, job, onBack }: { c: Cand; job: Job; onBack: () => void }) {
  const { s, set, toast, go, can } = useApp()
  const offer = s.offers.find((o) => o.candId === c.id)
  const [tab, setTab] = useState(offer && offer.status !== '작성' ? '오퍼 상태' : '오퍼 작성')
  const [invite, setInvite] = useState(false)
  const [letterOpen, setLetterOpen] = useState(false)
  const [consented, setConsented] = useState(true)
  const [f, setF] = useState({ salary: String(offer?.salary ?? 68000000), startDate: offer?.startDate ?? addDays(TODAY, 21), level: offer?.level ?? 'Senior', probation: offer?.probation ?? '3개월 적용', letter: offer?.letter ?? `#후보자님께,\n\nflow의 ${job.title} 포지션을 제안드리게 되어 기쁩니다.\n\n연봉: #연봉\n입사 예정일: #입사일\n직급: #직급` })
  const [startDate, setStartDate] = useState(offer?.startDate ?? f.startDate)
  const mf = (t: string) => t.replaceAll('#후보자', c.name).replaceAll('#연봉', fmtWon(+f.salary)).replaceAll('#입사일', ymd(f.startDate)).replaceAll('#직급', f.level)
  const patch = (fn: (o: Offer) => void) => set((d) => { const o = d.offers.find((x) => x.candId === c.id); if (o) { fn(o); addActivity(candOf(d, c.id)!, '오퍼', `오퍼 상태: ${o.status}`) } })
  const save = (status: Offer['status']) => { set((d) => { const i = d.offers.findIndex((x) => x.candId === c.id); const o: Offer = { id: i >= 0 ? d.offers[i].id : uid('of'), candId: c.id, ...f, salary: +f.salary, approvals: { team: '대기', hr: '대기' }, status }; if (i >= 0) d.offers[i] = o; else d.offers.push(o); addActivity(candOf(d, c.id)!, '오퍼', `오퍼 ${status}`) }); }
  const flow = ['발송됨', '열람', '수락', '거절', '만료']
  const st = offer?.status ?? '작성'
  const reached = (name: string) => name === '수락' ? st === '수락' : name === '열람' ? ['열람', '수락'].includes(st) : name === '발송됨' ? ['발송됨', '열람', '수락', '거절', '만료'].includes(st) : st === name
  const approved = offer && offer.approvals.team === '승인' && offer.approvals.hr === '승인'
  return (
    <main className="main-content recruitment-page offer-page"><button type="button" className="back-link" onClick={onBack}><ArrowLeft size={16} /> 지원자 파이프라인</button>
      <Header title="오퍼 관리" description={`${c.name} · ${job.title} — 처우 협의부터 합격 안내까지 이어서 진행하세요.`} />
      <div className="offer-tabs">{['오퍼 작성', '오퍼 상태'].map((item) => <button type="button" className={tab === item ? 'active' : ''} onClick={() => setTab(item)} key={item}>{item}</button>)}</div>
      {c.converted && <div className="conversion-success"><CheckCircle2 size={18} /><span><strong>{c.name}님을 구성원으로 초대했어요.</strong>온보딩 › 입사자에 ‘입사 전’ 상태로 추가되고 업무 배정이 생성됐어요.</span><Button variant="secondary" onClick={() => go('입사자', { id: c.converted! })}>입사자 보기</Button></div>}
      {tab === '오퍼 작성' ? <div className="offer-layout"><section className="card offer-form"><div className="wizard-section-title"><strong>오퍼 기본 정보</strong><span>내부 승인 후 후보자에게 발송됩니다.</span></div>
        <div className="form-grid"><label><span>연봉</span><div className="input-suffix"><input value={(+f.salary || 0).toLocaleString()} onChange={(e) => setF({ ...f, salary: e.target.value.replace(/\D/g, '') })} /><span>원</span></div></label><label><span>입사 예정일</span><div className="input-with-icon"><CalendarDays size={14} /><input type="date" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></div></label><label><span>직급</span><Select value={f.level} onChange={(v) => setF({ ...f, level: v })} options={['Junior', 'Middle', 'Senior', 'Lead']} /></label><label><span>수습 여부</span><Select value={f.probation} onChange={(v) => setF({ ...f, probation: v })} options={['3개월 적용', '해당 없음']} /></label></div>
        <div className="offer-editor"><div className="format-toolbar"><button type="button" onClick={() => document.execCommand('bold')}><Bold size={15} /></button><button type="button" onClick={() => document.execCommand('italic')}><Italic size={15} /></button><button type="button" onClick={() => document.execCommand('insertUnorderedList')}><List size={15} /></button><i />{['#후보자', '#연봉', '#입사일', '#직급'].map((item) => <button type="button" className="variable-chip" key={item} onClick={() => setF({ ...f, letter: f.letter + ' ' + item })}>{item}</button>)}</div>
          <textarea style={{ width: '100%', minHeight: 170, border: 0, outline: 0, padding: 16, font: 'inherit', lineHeight: 1.7, resize: 'vertical' }} value={f.letter} onChange={(e) => setF({ ...f, letter: e.target.value })} /></div>
        <div className="offer-actions"><Button variant="secondary" onClick={() => setLetterOpen(true)}>미리보기</Button>{offer && offer.status !== '작성' ? <Button variant="secondary" onClick={() => { save('작성'); toast('오퍼를 저장했어요. 승인을 다시 받아야 해요.') }}>수정 저장</Button> : <Button variant="secondary" onClick={() => { save('작성'); toast('임시 저장했어요.') }}>임시 저장</Button>}<Button variant="primary" disabled={!+f.salary || !f.startDate} onClick={() => { save('승인 대기'); toast('팀장·HR에게 승인을 요청했어요.'); setStartDate(f.startDate); setTab('오퍼 상태') }}><Send size={14} /> 승인 요청하기</Button></div></section>
        <aside className="approval-panel card"><strong>내부 승인 단계</strong>
          <div className={`approval-step ${offer?.approvals.team === '승인' ? 'done' : 'current'}`}><span>{offer?.approvals.team === '승인' ? <Check size={13} /> : 1}</span><div><strong>팀장 승인</strong><small>{TEAM_LEAD[job.team] ?? '팀장'} · {offer?.approvals.team === '승인' ? '승인 완료' : '확인 대기'}</small></div></div><i />
          <div className={`approval-step ${offer?.approvals.hr === '승인' ? 'done' : offer?.approvals.team === '승인' ? 'current' : ''}`}><span>{offer?.approvals.hr === '승인' ? <Check size={13} /> : 2}</span><div><strong>HR 최종 승인</strong><small>김하린 · {offer?.approvals.hr === '승인' ? '승인 완료' : '확인 대기'}</small></div></div>
          <div className="approval-note"><CircleAlert size={14} /> 모든 승인이 완료되어야 후보자에게 발송할 수 있어요.</div></aside></div>
        : <div className="offer-status-layout"><section className="card offer-status-card">
          {!offer ? <Empty title="아직 작성된 오퍼가 없어요" action={<Button variant="primary" onClick={() => setTab('오퍼 작성')}>오퍼 작성하기</Button>} /> : <>
            <div className="offer-candidate"><Avatar name={c.name} tone={toneOf(c.name)} /><div><strong>{c.name} · {job.title}</strong><span>{offer.sentAt ? `오퍼 발송 ${offer.sentAt}` : `${fmtWon(offer.salary)} · ${offer.level} · 입사 ${mdw(offer.startDate)}`}</span></div><Badge tone={st === '거절' ? 'danger' : 'indigo'}>{st}</Badge></div>
            {['작성', '승인 대기', '승인 완료'].includes(st) ? <div className="approval-panel" style={{ border: 0, padding: '8px 0' }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}><span>승인 현황: 팀장 <Badge tone={offer.approvals.team === '승인' ? 'indigo' : 'neutral'}>{offer.approvals.team}</Badge> · HR <Badge tone={offer.approvals.hr === '승인' ? 'indigo' : 'neutral'}>{offer.approvals.hr}</Badge></span></div>
              <div className="offer-status-actions" style={{ marginTop: 14 }}>
                {st === '작성' && <Button variant="primary" onClick={() => { patch((o) => { o.status = '승인 대기' }); toast('팀장·HR에게 승인을 요청했어요.') }}>승인 요청</Button>}
                {st === '승인 대기' && <><Button variant="secondary" disabled={offer.approvals.team === '승인'} onClick={() => { patch((o) => { o.approvals.team = '승인'; if (o.approvals.hr === '승인') o.status = '승인 완료' }); toast('팀장 승인을 처리했어요.') }}>팀장 승인 (시뮬레이션)</Button><Button variant="secondary" disabled={offer.approvals.hr === '승인'} onClick={() => { patch((o) => { o.approvals.hr = '승인'; if (o.approvals.team === '승인') o.status = '승인 완료' }); toast('HR 승인을 처리했어요.') }}>HR 승인 (시뮬레이션)</Button></>}
                {approved && <Button variant="primary" onClick={() => { patch((o) => { o.status = '발송됨'; o.sentAt = nowStamp() }); toast('후보자에게 오퍼를 발송했어요.') }}><Mail size={14} /> 오퍼 발송</Button>}</div></div>
              : <>
                <div className="offer-status-flow">{flow.map((item, index) => <button type="button" className={`${st === item ? 'active' : ''} ${reached(item) ? 'passed' : ''}`} disabled={!(st === '발송됨' && item === '열람') && !(['발송됨', '열람'].includes(st) && (item === '수락' || item === '거절'))} onClick={() => { if (item === '거절') { patch((o) => { o.status = '거절' }); set((d) => endCand(d, c.id, '지원 철회', '오퍼 거절')); toast('후보자가 오퍼를 거절했어요.') } else patch((o) => { o.status = item as Offer['status']; if (item === '수락') o.acceptedAt = nowStamp() }) }} key={item}><span>{reached(item) ? <Check size={13} /> : index + 1}</span><strong>{item}</strong>{index < 4 && <i />}</button>)}</div>
                <div className="offer-event"><CheckCircle2 size={17} /><span><strong>{st === '수락' ? '후보자가 오퍼를 수락했어요' : st === '거절' ? '후보자가 오퍼를 거절했어요' : st === '열람' ? '후보자가 오퍼를 열람했어요' : '오퍼를 발송했어요'}</strong>{st === '수락' ? `${offer.acceptedAt ?? ''} · 동의 기록 저장됨` : st === '발송됨' || st === '열람' ? '후보자 응답 시뮬레이션: 위 단계를 눌러 상태를 바꿔 보세요.' : ''}</span></div></>}
            <div className="offer-status-actions"><Button variant="secondary" onClick={() => setLetterOpen(true)}>오퍼 레터 보기</Button>{st === '수락' && !c.converted && <Button variant="primary" disabled={!can('AI 제안 확정')} onClick={() => go('메일', { cand: c.id })}><Mail size={14} /> 합격 안내 메일 쓰기</Button>}{c.converted && <Button variant="primary" onClick={() => go('입사자', { id: c.converted! })}>입사자 보기</Button>}</div></>}
        </section></div>}
      {letterOpen && <Modal title="오퍼 레터" subtitle={`${c.name} · ${job.title}`} onClose={() => setLetterOpen(false)} actions={<Button variant="primary" onClick={() => setLetterOpen(false)}>닫기</Button>}><div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>{mf(offer && tab === '오퍼 상태' ? offer.letter.replaceAll('#연봉', fmtWon(offer.salary)).replaceAll('#입사일', ymd(offer.startDate)).replaceAll('#직급', offer.level).replaceAll('#후보자', c.name) : f.letter)}</div></Modal>}
      {invite && offer && <div className="confirm-overlay"><div className="invite-modal card"><div className="schedule-modal-head"><div><strong>구성원 초대하기</strong><span>{c.name}님의 채용 정보를 온보딩으로 이어갑니다.</span></div><button type="button" aria-label="닫기" onClick={() => setInvite(false)}><X size={18} /></button></div>
        <div className="form-grid"><label><span>입사일</span><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></label><label><span>소속 팀</span><input value={job.team} readOnly /></label><label><span>담당 팀장</span><input value={TEAM_LEAD[job.team] ?? '김하린'} readOnly /></label><label><span>온보딩 템플릿</span><input value={/디자이너/.test(job.title) ? '디자이너 기본' : /백엔드|Product/.test(job.title) ? '엔지니어 기본' : '기본'} readOnly /></label></div>
        <div className="consent-status"><span><UserCheck size={16} /><strong>후보자 동의 상태</strong></span><button type="button" aria-label="동의 상태" className={`toggle ${consented ? 'on' : ''}`} onClick={() => setConsented(!consented)}><span /></button><Badge tone={consented ? 'indigo' : 'warning'}>{consented ? '동의 완료' : '동의 대기'}</Badge></div>
        <div className={`transfer-list ${!consented ? 'disabled' : ''}`}><strong>채용 정보 이관</strong>{[['확정된 역량 근거', `${c.evidence.filter((e) => e.confirmed).length}건`], ['채용 때 안내한 업무', `${job.duties.length}건`], ['면접 코멘트 요약', `평가 ${c.evals.length}건`]].map((item) => <label key={item[0]}><span className={`fake-checkbox ${consented ? 'checked' : ''}`}>{consented && <Check size={11} />}</span><span><strong>{item[0]}</strong><small>{item[1]}</small></span></label>)}{!consented && <p><CircleAlert size={13} /> 후보자 동의 후 이관 항목을 선택할 수 있어요.</p>}</div>
        <div className="invite-actions"><Button variant="secondary" onClick={() => setInvite(false)}>취소</Button><Button variant="primary" className={!consented ? 'disabled-button' : ''} disabled={!consented || !startDate} onClick={() => { let jid: string | null = null; set((d) => { jid = convertToJoiner(d, c.id, startDate, job.title) }); setInvite(false); toast('구성원으로 초대했어요. 온보딩이 자동 생성됐어요.'); if (jid) go('입사자', { id: jid }) }}>초대하고 온보딩 시작</Button></div></div></div>}
    </main>
  )
}

const overlaps = (s: State, who: string[], date: string, time: string, dur: number, ignore?: string) => {
  const m = (t: string) => { const [h, mm] = t.split(':').map(Number); return h * 60 + mm }
  return who.some((n) => s.interviews.some((i) => i.id !== ignore && !i.done && i.date === date && i.interviewers.includes(n) && m(i.time) < m(time) + dur && m(i.time) + i.dur > m(time)))
}
function suggestSlots(s: State, who: string[], dur = 60) { return freeSlots(s, who, dur, undefined, 3) }

function ScheduleModal({ candId, onClose }: { candId?: string; onClose: () => void }) {
  const { s, set, toast } = useApp()
  const pend = s.cands.filter((c) => c.status === 'active' && isIv(c.stage))
  const [cid, setCid] = useState(candId ?? pend[0]?.id ?? '')
  const [slot, setSlot] = useState(0)
  const [manual, setManual] = useState(false)
  const c = candOf(s, cid)
  const who = c?.evaluators.length ? c.evaluators.slice(0, 3) : ['이준호', '정하늘']
  const slots = suggestSlots(s, who)
  if (manual) return <InterviewModal candId={cid} onClose={onClose} />
  return <div className="confirm-overlay"><div className="schedule-modal card"><div className="schedule-modal-head"><div><strong>면접 일정 만들기</strong><span>{c ? `${c.name} · ${c.stage}` : '후보자를 선택하세요'}</span></div><button type="button" aria-label="닫기" onClick={onClose}><X size={18} /></button></div>
    <div style={{ padding: '0 0 10px' }}><Select value={cid} onChange={(v) => { setCid(v); setSlot(0) }} placeholder="후보자 선택" options={pend.map((p) => ({ value: p.id, label: `${p.name} · ${p.stage}` }))} /></div>
    <div className="auto-schedule-bar"><Sparkles size={17} /><span><Badge tone="ai">AI 제안</Badge><strong>일정 자동 추천</strong><small>참석자 {who.length}명 · 60분 · {who.join(', ')} 모두 참석 가능</small></span></div>
    <div className="modal-slots">{slots.map((sl, index) => <button type="button" className={slot === index ? 'selected' : ''} onClick={() => setSlot(index)} key={sl.date + sl.time}><span className="radio-dot" /><CalendarDays size={16} /><strong>{mdw(sl.date)} · {sl.time}</strong><Badge>{index === 0 ? '가장 빠른 일정' : '모두 가능'}</Badge></button>)}</div>
    <button type="button" className="candidate-link-option" onClick={() => setManual(true)}><CalendarDays size={16} /><span><strong>직접 입력하기</strong><small>날짜·시간·면접관을 직접 지정해요.</small></span><ChevronRight size={15} /></button>
    <div className="schedule-modal-actions"><Button variant="secondary" onClick={onClose}>취소</Button><Button variant="primary" disabled={!c || !slots[slot]} onClick={() => { const sl = slots[slot]; set((d) => addInterview(d, { candId: cid, stage: c!.stage, round: c!.stage === '면접' ? '1차 면접' : undefined, date: sl.date, time: sl.time, dur: 60, interviewers: who, location: 'Google Meet' })); toast('면접 일정을 확정했어요. 후보자에게 안내 메일이 발송돼요.'); onClose() }}>선택한 시간 확정</Button></div></div></div>
}

const EVT_TONE = (stage: string) => stage === '서류 평가' ? 'screening' : /코딩/.test(stage) ? 'tech' : /1차/.test(stage) ? 'tech' : /2차/.test(stage) ? 'peer' : 'culture'
export function InterviewSchedule() {
  const { s, set, toast, go } = useApp()
  const [start, setStart] = useState(weekStart(TODAY))
  const [modal, setModal] = useState(false)
  const [who, setWho] = useState('')
  const [sel, setSel] = useState<string | null>(null)
  const [remind, setRemind] = useState(true)
  const [edit, setEdit] = useState<Interview | null>(null)
  const days = [0, 1, 2, 3, 4].map((i) => addDays(start, i))
  const week = s.interviews.filter((i) => i.date >= days[0] && i.date <= days[4] && (!who || i.interviewers.includes(who)))
  const upcoming = s.interviews.filter((i) => !i.done && i.date >= TODAY).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const cur = s.interviews.find((i) => i.id === sel) ?? week.find((i) => !i.done) ?? upcoming[0]
  const cc = cur ? candOf(s, cur.candId) : undefined
  const cj = cc ? jobOf(s, cc.jobId) : undefined
  const unsub = s.cands.filter((x) => x.status === 'active' && x.evaluators.length && x.evalDone < x.evaluators.length && s.interviews.some((i) => i.candId === x.id && i.stage === x.stage && i.done)).length
  const hours = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']
  const pos = (i: Interview) => { const [h, m] = i.time.split(':').map(Number); return { top: ((h - 9) + m / 60) * 57.8, height: Math.max(44, (i.dur / 60) * 57.8 - 4) } }
  return (
    <main className="main-content recruitment-page interview-advanced"><Header title="면접 일정" description="면접관 일정과 평가 준비 상태를 주간 단위로 관리하세요." action={<div className="interview-head-actions"><Button variant="primary" onClick={() => setModal(true)}><Plus size={14} /> 일정 만들기</Button></div>} />
      <div className="interview-filterbar card"><button type="button" aria-label="이전 주" onClick={() => setStart(addDays(start, -7))}><ChevronLeft size={15} /></button><strong>{start.slice(0, 4)}년 {+start.slice(5, 7)}월 {+start.slice(8)}일–{+days[4].slice(8)}일</strong><button type="button" aria-label="다음 주" onClick={() => setStart(addDays(start, 7))}><ChevronRight size={15} /></button><button type="button" onClick={() => setStart(weekStart(TODAY))} style={{ fontSize: 12 }}>이번 주</button><span />
        <FilterMenu label="면접관" value={who} onChange={setWho} options={['이준호', '정하늘', '한민재', '박다은', '김하린']} /></div>
      <div className="interview-layout" style={{ gridTemplateColumns: '1fr' }}><section className="week-calendar card"><div className="week-head"><span>시간</span>{days.map((day) => <strong className={day === TODAY ? 'today' : ''} key={day}>{md(day)} {dow(day)}{day === TODAY && <Badge>오늘</Badge>}</strong>)}</div>
        <div className="week-body"><div className="time-axis">{hours.map((t) => <span key={t}>{t}</span>)}</div>{days.map((day) => <div className="day-column" key={day}>{week.filter((i) => i.date === day).map((i) => { const p = pos(i); return <button type="button" key={i.id} className={`interview-event ${EVT_TONE(i.round ?? i.stage)}`} style={{ top: p.top, height: p.height, opacity: i.done ? .55 : 1,  }} onClick={() => go('지원자', { id: i.candId })}><strong>{candOf(s, i.candId)?.name} · {i.stage.replace(' 인터뷰', '').replace('온라인 ', '')}</strong><span>{i.time} · {i.dur}분</span><small>면접관 {i.interviewers.length}명</small></button> })}</div>)}</div>
        <div className="calendar-legend"><span className="screening">서류 평가</span><span className="tech">코딩·1차 면접</span><span className="peer">2차 면접</span><span className="culture">최종 면접</span></div></section>
</div>
      <section className="evaluation-reminders card"><div><Clock3 size={17} /><span><strong>면접 후 평가 요청</strong>종료 10분 후 평가자에게 자동 알림을 보내요.</span><button type="button" aria-label="자동 알림" className={`toggle ${remind ? 'on' : ''}`} onClick={() => { setRemind(!remind); toast(remind ? '자동 알림을 껐어요.' : '자동 알림을 켰어요.') }}><span /></button></div>
        <div><CircleAlert size={17} /><span><strong>미제출 리마인드</strong>24시간 내 미제출 시 다시 알려요.</span><Badge tone="warning">미제출 {unsub}건</Badge><Button variant="secondary" disabled={!unsub} onClick={() => { set((d) => d.feed.unshift({ id: uid('f'), text: `평가 미제출 ${unsub}건에 리마인드 알림을 보냈어요.`, at: nowStamp(), to: '지원자' })); toast('미제출 평가자에게 알림을 보냈어요.') }}>지금 알림</Button></div></section>
      {modal && <ScheduleModal onClose={() => setModal(false)} />}
      {edit && <InterviewModal existing={edit} onClose={() => setEdit(null)} />}
    </main>
  )
}
