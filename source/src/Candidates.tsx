import { useMemo, useState } from 'react'
import { CalendarPlus, Check, ChevronRight, Copy, FileText, LayoutGrid, List, Mail, MessageSquare, Plus, Sparkles, Trash2, UserPlus, Video, X } from 'lucide-react'
import { Badge, Button, Checkbox, Confirm, Empty, Field, MoreMenu, Modal, Select, TagInput, fmtWon } from './ui'
import { Chip, Crumb, Head, Meter, Notice, Page, Panel, Person, SearchBox, Stat, Tabs, stageTone } from './kit'
import { STAGES, TODAY, addActivity, addDays, addRec, aiQuestions, candOf, candScore, diffDays, dow, jobOf, md, mdw, nextInterview, nowStamp, rubricLabels, resumeLines, uid, useApp, weekStart, ymd, type Cand, type Interview, type Offer, type State } from './store'
import { addInterview, addToPool, convertToJoiner, endCand, moveCand, nextStage, restoreCand, submitEval } from './actions'

export const INTERVIEWERS = ['이준호', '정하늘', '한민재', '박다은', '김하린', '서지원', '강도윤']
const INTERVIEW_STAGES = ['서류 평가', '온라인 코딩 테스트', '테크 인터뷰', '피어 인터뷰', '컬처핏', '처우 협의']

/* ───────── 공용 모달 ───────── */
export function InterviewModal({ onClose, candId, existing }: { onClose: () => void; candId?: string; existing?: Interview }) {
  const { s, set, toast } = useApp()
  const cands = s.cands.filter((c) => c.status === 'active' && c.stage !== '지원 접수')
  const [cid, setCid] = useState(existing?.candId ?? candId ?? cands[0]?.id ?? '')
  const cand = candOf(s, cid)
  const [stage, setStage] = useState(existing?.stage ?? (cand && INTERVIEW_STAGES.includes(cand.stage) ? cand.stage : '테크 인터뷰'))
  const [date, setDate] = useState(existing?.date ?? addDays(TODAY, 1))
  const [time, setTime] = useState(existing?.time ?? '14:00')
  const [dur, setDur] = useState(String(existing?.dur ?? 60))
  const [who, setWho] = useState<string[]>(existing?.interviewers ?? (cand?.evaluators.slice(0, 2) ?? ['이준호']))
  const [loc, setLoc] = useState(existing?.location ?? 'Google Meet')
  const endMin = (t: string, d: number) => { const [h, m] = t.split(':').map(Number); return h * 60 + m + d }
  const conflicts = who.filter((n) => s.interviews.some((i) => i.id !== existing?.id && !i.done && i.date === date && i.interviewers.includes(n) && endMin(i.time, 0) < endMin(time, +dur) && endMin(i.time, i.dur) > endMin(time, 0)))
  const valid = cid && date && time && who.length > 0
  return (
    <Modal title={existing ? '면접 일정 수정' : '면접 일정 만들기'} subtitle="후보자에게 확정 메일이 발송돼요" onClose={onClose}
      actions={<><Button onClick={onClose}>취소</Button><Button variant="primary" disabled={!valid} onClick={() => {
        set((d) => { if (existing) { const i = d.interviews.find((x) => x.id === existing.id)!; Object.assign(i, { stage, date, time, dur: +dur, interviewers: who, location: loc }) } else addInterview(d, { candId: cid, stage, date, time, dur: +dur, interviewers: who, location: loc }) })
        toast(existing ? '일정을 수정했어요.' : '면접 일정을 만들었어요.'); onClose()
      }}>{existing ? '저장' : '일정 확정'}</Button></>}>
      <div className="grid-two">
        <Field label="후보자" required><Select value={cid} onChange={setCid} options={cands.map((c) => ({ value: c.id, label: `${c.name} · ${jobOf(s, c.jobId)?.title}` }))} /></Field>
        <Field label="전형 단계"><Select value={stage} onChange={setStage} options={INTERVIEW_STAGES} /></Field>
        <Field label="날짜" required><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="시작 시간" required><input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
        <Field label="진행 시간"><Select value={dur} onChange={setDur} options={[{ value: '30', label: '30분' }, { value: '60', label: '60분' }, { value: '90', label: '90분' }]} /></Field>
        <Field label="장소/링크"><input value={loc} onChange={(e) => setLoc(e.target.value)} /></Field>
      </div>
      <Field label="면접관">
        <div className="x-pill-btns">{INTERVIEWERS.map((n) => <Chip key={n} on={who.includes(n)} onClick={() => setWho(who.includes(n) ? who.filter((x) => x !== n) : [...who, n])}>{n}</Chip>)}</div>
      </Field>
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
  return (
    <Modal title="전형 단계 이동" subtitle={ids.length > 1 ? `${ids.length}명` : `${first.name} · 현재 ${first.stage}`} onClose={onClose}
      actions={<><Button onClick={onClose}>취소</Button><Button variant="primary" onClick={() => { set((d) => ids.forEach((id) => moveCand(d, id, to, user))); toast(`${to} 단계로 이동했어요.`); onClose() }}>이동</Button></>}>
      <Field label="이동할 단계"><Select value={to} onChange={setTo} options={stages} /></Field>
      {rule && <Notice tone="ok">자동 메일 규칙이 적용돼요: 이동 후 {rule.delay ? `${rule.delay}시간 뒤` : '즉시'} “{s.mailTpls.find((t) => t.id === rule.tpl)?.name}” 메일이 발송됩니다.</Notice>}
    </Modal>
  )
}

function EndModal({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const { set, toast } = useApp()
  const [res, setRes] = useState<'불합격' | '지원 철회'>('불합격')
  const [reason, setReason] = useState('직무 역량 기준 미충족')
  const [pool, setPool] = useState(true)
  return (
    <Modal title="전형 종료" subtitle={`${ids.length}명 · 되돌릴 수 있어요`} onClose={onClose}
      actions={<><Button onClick={onClose}>취소</Button><Button variant="danger" onClick={() => { set((d) => ids.forEach((id) => endCand(d, id, res, reason, pool && res === '불합격'))); toast('전형을 종료했어요.'); onClose() }}>종료 처리</Button></>}>
      <Field label="결과"><Select value={res} onChange={(v) => setRes(v as '불합격')} options={['불합격', '지원 철회']} /></Field>
      <Field label="사유"><Select value={reason} onChange={setReason} options={['직무 역량 기준 미충족', '컬처핏 불일치', '처우 협의 불발', '타사 오퍼 수락', '개인 사정', '기타']} /></Field>
      {res === '불합격' && <div className="tf-check-row"><Checkbox checked={pool} onChange={setPool} /> 인재풀에 보관하고 이후 재연락해요</div>}
    </Modal>
  )
}

/* ───────── 지원자 목록 ───────── */
export function CandidatesList() {
  const { s, set, toast, route, go } = useApp()
  const [tab, setTab] = useState<'active' | 'ended' | 'pool'>('active')
  const [view, setView] = useState<'list' | 'board'>('list')
  const [q, setQ] = useState('')
  const [stage, setStage] = useState('전체')
  const [sel, setSel] = useState<string[]>([])
  const [modal, setModal] = useState<'eval' | 'move' | 'end' | null>(null)
  const [dragOver, setDragOver] = useState('')
  const jobId = route.params.job ?? ''
  const setJob = (v: string) => go('지원자', v ? { job: v } : {})
  const base = s.cands.filter((c) => !c.deleted && (!jobId || c.jobId === jobId))
  const rows = base.filter((c) => c.status === tab && (stage === '전체' || c.stage === stage) && (!q || c.name.includes(q) || (jobOf(s, c.jobId)?.title ?? '').includes(q)))
  const count = (st: string) => base.filter((c) => c.status === st).length
  const toggle = (id: string) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id])
  const stageCounts = useMemo(() => Object.fromEntries(STAGES.map((st) => [st, base.filter((c) => c.status === 'active' && c.stage === st).length])), [base])
  const exportCsv = () => {
    import('./store').then(({ download }) => download('지원자.csv', ['이름,공고,단계,평균점수,지원일', ...rows.map((c) => `${c.name},${jobOf(s, c.jobId)?.title},${c.stage},${candScore(c) ?? ''},${c.appliedAt}`)].join('\n')))
    toast('CSV를 내려받았어요.')
  }
  return (
    <Page>
      <Head title="지원자" sub="공고별 지원자를 단계별로 관리하고 평가·면접·오퍼까지 이어가요."
        actions={<><Button onClick={exportCsv}>CSV 내보내기</Button><Button variant="primary" onClick={() => go('공고', { new: '1' })}><Plus size={15} />공고 만들기</Button></>} />
      <Tabs value={tab} onChange={(v) => { setTab(v as 'active'); setSel([]); setStage('전체') }} tabs={[{ id: 'active', label: '진행 중', count: count('active') }, { id: 'ended', label: '종료', count: count('ended') }, { id: 'pool', label: '인재풀', count: count('pool') }]} />
      <div className="x-toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="이름·공고 검색" />
        <Select value={jobId} onChange={setJob} placeholder="전체 공고" options={s.jobs.map((j) => ({ value: j.id, label: j.title }))} />
        {tab === 'active' && <div className="segmented"><button type="button" className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}><List size={14} /> 목록</button><button type="button" className={view === 'board' ? 'active' : ''} onClick={() => setView('board')}><LayoutGrid size={14} /> 보드</button></div>}
        <span className="x-muted x-small" style={{ marginLeft: 'auto' }}>총 {rows.length}명</span>
      </div>
      {tab === 'active' && view === 'list' && <div className="x-toolbar">{['전체', ...STAGES].map((st) => <Chip key={st} on={stage === st} onClick={() => setStage(st)}>{st}{st !== '전체' && <span style={{ opacity: .6 }}>{stageCounts[st]}</span>}</Chip>)}</div>}

      {tab === 'active' && view === 'board' ? (
        <div className="x-board">
          {STAGES.map((st) => {
            const items = rows.filter((c) => c.stage === st)
            return (
              <div key={st} className={`x-col ${dragOver === st ? 'over' : ''}`} onDragOver={(e) => { e.preventDefault(); setDragOver(st) }} onDragLeave={() => setDragOver('')}
                onDrop={(e) => { e.preventDefault(); setDragOver(''); const id = e.dataTransfer.getData('text/plain'); const c = candOf(s, id); if (c && c.stage !== st) { set((d) => moveCand(d, id, st)); toast(`${c.name}님을 ${st} 단계로 옮겼어요.`) } }}>
                <h4>{st}<span>{items.length}</span></h4>
                {items.map((c) => (
                  <div key={c.id} className="x-kcard" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)} onClick={() => go('지원자', { id: c.id })}>
                    <strong>{c.name}</strong><span>{jobOf(s, c.jobId)?.title}</span>
                    <div className="x-row between" style={{ marginTop: 8 }}>{candScore(c) ? <span className="x-score">{candScore(c)}</span> : <span className="x-muted x-small">평가 전</span>}<span className="x-muted x-small">평가 {c.evalDone}/{c.evaluators.length}</span></div>
                  </div>
                ))}
                {!items.length && <div className="x-muted x-small" style={{ padding: 10 }}>비어 있어요</div>}
              </div>
            )
          })}
        </div>
      ) : (
        <Panel flush>
          {rows.length === 0 ? <Empty title="조건에 맞는 지원자가 없어요" text="필터를 조정해 보세요." /> : (
            <table className="x-table">
              <thead><tr><th style={{ width: 36 }}><Checkbox checked={sel.length === rows.length && rows.length > 0} onChange={(v) => setSel(v ? rows.map((r) => r.id) : [])} /></th><th>이름</th><th>공고</th><th>{tab === 'active' ? '전형 단계' : tab === 'ended' ? '결과' : '태그'}</th><th>평균 점수</th><th>{tab === 'active' ? '평가 현황' : tab === 'ended' ? '종료일' : '재연락 예정'}</th><th>{tab === 'active' ? '다음 면접' : '사유'}</th><th /></tr></thead>
              <tbody>
                {rows.map((c) => { const iv = nextInterview(s, c); return (
                  <tr key={c.id} className={`click ${sel.includes(c.id) ? 'sel' : ''}`} onClick={() => go('지원자', { id: c.id })}>
                    <td onClick={(e) => e.stopPropagation()}><Checkbox checked={sel.includes(c.id)} onChange={() => toggle(c.id)} /></td>
                    <td><Person name={c.name} sub={c.email} /></td>
                    <td>{jobOf(s, c.jobId)?.title}</td>
                    <td>{tab === 'active' ? <Badge tone={stageTone(c.stage)}>{c.stage}</Badge> : tab === 'ended' ? <Badge tone={stageTone(c.result ?? '')}>{c.result}</Badge> : <span className="x-row wrap" style={{ gap: 4 }}>{c.poolTags.map((t) => <Badge key={t}>{t}</Badge>)}</span>}</td>
                    <td>{candScore(c) ? <span className="x-score">{candScore(c)}</span> : <span className="x-muted">—</span>}</td>
                    <td>{tab === 'active' ? (c.evaluators.length ? <div style={{ width: 90 }}><Meter value={(c.evalDone / c.evaluators.length) * 100} /><span className="x-muted x-small">{c.evalDone}/{c.evaluators.length}</span></div> : <Badge tone="warning">평가자 미지정</Badge>) : tab === 'ended' ? ymd(c.endDate ?? '') : ymd(c.recontact || '-')}</td>
                    <td>{tab === 'active' ? (iv ? `${mdw(iv.date)} ${iv.time}` : <span className="x-muted">—</span>) : <span className="x-sub">{tab === 'ended' ? c.endReason : c.poolNote}</span>}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      {tab === 'active' && <MoreMenu items={[{ label: '단계 이동', onClick: () => { setSel([c.id]); setModal('move') } }, { label: '평가자 지정', onClick: () => { setSel([c.id]); setModal('eval') } }, { label: '종료 처리', danger: true, onClick: () => { setSel([c.id]); setModal('end') } }]} />}
                      {tab === 'ended' && !c.converted && <Button onClick={() => { set((d) => restoreCand(d, c.id)); toast('전형을 다시 진행해요.') }}>복구</Button>}
                      {tab === 'pool' && <Button onClick={() => { set((d) => { restoreCand(d, c.id); addActivity(candOf(d, c.id)!, '재연락', '인재풀에서 전형을 재개했어요.') }); toast(`${c.name}님 전형을 재개했어요.`) }}>전형 재개</Button>}
                    </td>
                  </tr>
                ) })}
              </tbody>
            </table>
          )}
        </Panel>
      )}
      {sel.length > 0 && tab === 'active' && (
        <div className="bulk-bar"><span><strong>{sel.length}명</strong> 선택됨</span><div><Button variant="ghost" onClick={() => setSel([])}>선택 해제</Button><Button onClick={() => setModal('eval')}>평가자 지정</Button><Button onClick={() => setModal('move')}>단계 이동</Button><Button variant="danger" onClick={() => setModal('end')}>종료 처리</Button></div></div>
      )}
      {modal === 'eval' && <EvaluatorModal ids={sel} onClose={() => { setModal(null); setSel([]) }} />}
      {modal === 'move' && <MoveModal ids={sel} onClose={() => { setModal(null); setSel([]) }} />}
      {modal === 'end' && <EndModal ids={sel} onClose={() => { setModal(null); setSel([]) }} />}
    </Page>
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
          <input type="range" min={1} max={5} step={1} value={scores[i]} style={{ accentColor: '#00C40A', padding: 0 }} onChange={(e) => setScores(scores.map((v, k) => k === i ? +e.target.value : v))} /></div>
      ))}
      <Field label="종합 의견"><div className="x-pill-btns">{(['추천', '보류', '비추천'] as const).map((v) => <Chip key={v} on={verdict === v} onClick={() => setVerdict(v)}>{v}</Chip>)}</div></Field>
      <Field label="코멘트 (필수)"><textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="근거가 되는 관찰 내용을 구체적으로 적어 주세요." /></Field>
      <p className="hint">평균 {avg}점 · 코멘트는 역량 근거로 연결돼요.</p>
    </Modal>
  )
}

function OfferPanel({ cand }: { cand: Cand }) {
  const { s, set, toast, go, can } = useApp()
  const job = jobOf(s, cand.jobId)!
  const offer = s.offers.find((o) => o.candId === cand.id)
  const [f, setF] = useState({ salary: '68000000', startDate: addDays(TODAY, 21), level: 'Senior', probation: '3개월 적용', letter: `${cand.name}님, ${job.title} 포지션에 함께하게 되어 기쁩니다.` })
  const [edit, setEdit] = useState(false)
  const stageOf = offer?.status
  const setStatus = (st: Offer['status'], extra: Partial<Offer> = {}) => set((d) => { const o = d.offers.find((x) => x.candId === cand.id)!; o.status = st; Object.assign(o, extra); addActivity(candOf(d, cand.id)!, '오퍼', `오퍼 상태: ${st}`) })
  if (!offer || edit) return (
    <Panel title={offer ? '오퍼 수정' : '오퍼 만들기'} sub="처우 협의가 끝나면 오퍼를 작성하세요">
      <div className="grid-two" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="연봉(원)"><input className="x-input" value={f.salary} onChange={(e) => setF({ ...f, salary: e.target.value.replace(/\D/g, '') })} /></Field>
        <Field label="입사일"><input className="x-input" type="date" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></Field>
        <Field label="직급"><Select value={f.level} onChange={(v) => setF({ ...f, level: v })} options={['Junior', 'Middle', 'Senior', 'Lead']} /></Field>
        <Field label="수습"><Select value={f.probation} onChange={(v) => setF({ ...f, probation: v })} options={['3개월 적용', '해당 없음']} /></Field>
      </div>
      <Field label="오퍼 레터"><textarea className="x-textarea" value={f.letter} onChange={(e) => setF({ ...f, letter: e.target.value })} /></Field>
      <div className="x-row" style={{ marginTop: 12, justifyContent: 'flex-end' }}>
        {edit && <Button onClick={() => setEdit(false)}>취소</Button>}
        <Button variant="primary" disabled={!f.salary || !f.startDate} onClick={() => {
          set((d) => { if (offer) { Object.assign(d.offers.find((o) => o.candId === cand.id)!, { ...f, salary: +f.salary, status: '작성', approvals: { team: '대기', hr: '대기' } }) } else d.offers.push({ id: uid('of'), candId: cand.id, ...f, salary: +f.salary, approvals: { team: '대기', hr: '대기' }, status: '작성' }); addActivity(candOf(d, cand.id)!, '오퍼', '오퍼를 작성했어요.') })
          toast('오퍼를 저장했어요.'); setEdit(false)
        }}>저장</Button>
      </div>
    </Panel>
  )
  const steps = ['작성', '승인 대기', '승인 완료', '발송됨', '열람', '수락']
  const idx = Math.max(0, steps.indexOf(offer.status))
  return (
    <Panel title="오퍼" sub={`${job.title} · 입사 예정 ${mdw(offer.startDate)}`} actions={(offer.status === '작성' || offer.status === '승인 대기') && <Button onClick={() => { setF({ salary: String(offer.salary), startDate: offer.startDate, level: offer.level, probation: offer.probation, letter: offer.letter }); setEdit(true) }}>수정</Button>}>
      <div className="x-steps">{steps.map((st, i) => <div key={st} className={i < idx ? 'done' : i === idx ? 'on' : ''}>{st}</div>)}</div>
      <dl className="x-kv"><dt>연봉</dt><dd>{fmtWon(offer.salary)}</dd><dt>직급</dt><dd>{offer.level}</dd><dt>수습</dt><dd>{offer.probation}</dd><dt>승인</dt><dd>팀장 <Badge tone={offer.approvals.team === '승인' ? 'indigo' : 'neutral'}>{offer.approvals.team}</Badge> · HR <Badge tone={offer.approvals.hr === '승인' ? 'indigo' : 'neutral'}>{offer.approvals.hr}</Badge></dd></dl>
      <div className="x-row wrap" style={{ marginTop: 16 }}>
        {offer.status === '작성' && <Button variant="primary" onClick={() => { setStatus('승인 대기'); toast('팀장·HR에게 승인을 요청했어요.') }}>승인 요청</Button>}
        {offer.status === '승인 대기' && <>
          <Button disabled={offer.approvals.team === '승인'} onClick={() => { set((d) => { const o = d.offers.find((x) => x.candId === cand.id)!; o.approvals.team = '승인'; if (o.approvals.hr === '승인') o.status = '승인 완료' }); toast('팀장 승인을 처리했어요.') }}>팀장 승인</Button>
          <Button disabled={offer.approvals.hr === '승인'} onClick={() => { set((d) => { const o = d.offers.find((x) => x.candId === cand.id)!; o.approvals.hr = '승인'; if (o.approvals.team === '승인') o.status = '승인 완료' }); toast('HR 승인을 처리했어요.') }}>HR 승인</Button></>}
        {offer.status === '승인 완료' && <Button variant="primary" onClick={() => { setStatus('발송됨', { sentAt: nowStamp() }); toast('후보자에게 오퍼를 발송했어요.') }}><Mail size={15} />오퍼 발송</Button>}
        {(offer.status === '발송됨' || offer.status === '열람') && <>
          <span className="x-muted x-small">후보자 응답 시뮬레이션:</span>
          {offer.status === '발송됨' && <Button onClick={() => setStatus('열람')}>열람함</Button>}
          <Button variant="primary" onClick={() => { setStatus('수락', { acceptedAt: nowStamp() }); toast('후보자가 오퍼를 수락했어요.') }}>수락</Button>
          <Button variant="danger" onClick={() => { setStatus('거절'); set((d) => endCand(d, cand.id, '지원 철회', '오퍼 거절')); toast('후보자가 오퍼를 거절했어요.') }}>거절</Button></>}
        {offer.status === '수락' && !cand.converted && (
          <Button variant="primary" disabled={!can('AI 제안 확정')} onClick={() => { let jid: string | null = null; set((d) => { jid = convertToJoiner(d, cand.id, offer.startDate, job.title) }); toast('구성원으로 초대했어요. 온보딩이 자동 생성됐어요.'); if (jid) go('입사자', { id: jid }) }}><UserPlus size={15} />구성원으로 초대</Button>)}
        {cand.converted && <Button onClick={() => go('입사자', { id: cand.converted! })}>입사자 보기 <ChevronRight size={14} /></Button>}
      </div>
      {offer.status === '수락' && !cand.converted && <Notice tone="ok"><div style={{ marginTop: 0 }}>초대하면 확정된 역량 근거 {cand.evidence.filter((e) => e.confirmed).length}개가 구성원 프로필로 옮겨지고, 직무 업무를 바탕으로 첫 업무 제안이 만들어져요.</div></Notice>}
    </Panel>
  )
}

export function CandidateDetail({ id }: { id: string }) {
  const { s, set, toast, go, can, user } = useApp()
  const c = candOf(s, id)
  const [tab, setTab] = useState('근거')
  const [modal, setModal] = useState<'iv' | 'eval' | 'move' | 'end' | 'pool' | 'evform' | 'evid' | 'mail' | null>(null)
  const [memo, setMemo] = useState('')
  const [ev, setEv] = useState({ tag: '', text: '', source: '' })
  const [pool, setPool] = useState({ tags: ['백엔드'], recontact: addDays(TODAY, 90), note: '' })
  const [mailTpl, setMailTpl] = useState(s.mailTpls[0]?.id ?? '')
  const [q, setQ] = useState<string[] | null>(null)
  const [conf, setConf] = useState<null | string>(null)
  if (!c) return <Page><Empty title="지원자를 찾을 수 없어요" action={<Button onClick={() => go('지원자')}>목록으로</Button>} /></Page>
  const job = jobOf(s, c.jobId)!
  const evals = c.evals
  const stageEvals = evals.filter((e) => e.stage === c.stage)
  const ivs = s.interviews.filter((i) => i.candId === c.id).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const showOffer = c.stage === '처우 협의' || c.stage === '최종 합격' || s.offers.some((o) => o.candId === c.id)
  const tabs = ['근거', '평가', '면접', ...(showOffer ? ['오퍼'] : []), '활동']
  const updEvid = (eid: string, fn: (e: Cand['evidence'][number]) => void) => set((d) => { const e = candOf(d, c.id)!.evidence.find((x) => x.id === eid); if (e) fn(e) })
  return (
    <Page>
      <Crumb items={[{ label: '지원자', onClick: () => go('지원자') }, { label: c.name }]} />
      <section className="x-panel" style={{ padding: 20, marginBottom: 16 }}>
        <div className="x-row between wrap">
          <div className="x-row" style={{ gap: 14 }}>
            <Person name={c.name} sub={`${job.title} · ${c.email}`} />
            <Badge tone={stageTone(c.status === 'active' ? c.stage : c.result ?? '')}>{c.status === 'active' ? c.stage : c.status === 'pool' ? '인재풀' : c.result}</Badge>
            {candScore(c) && <span className="x-score">{candScore(c)}</span>}
          </div>
          <div className="x-row wrap">
            {c.status === 'active' && <>
              <Button onClick={() => setModal('iv')}><CalendarPlus size={15} />면접 일정</Button>
              <Button onClick={() => setModal('evform')}>평가 작성</Button>
              <Button onClick={() => setModal('mail')}><Mail size={15} />메일</Button>
              <Button variant="primary" onClick={() => setModal('move')}>다음 단계로 <ChevronRight size={14} /></Button>
              <MoreMenu items={[{ label: '평가자 지정', onClick: () => setModal('eval') }, { label: '인재풀에 보관', onClick: () => setModal('pool') }, { label: '불합격·철회 처리', danger: true, onClick: () => setModal('end') }]} />
            </>}
            {c.status !== 'active' && !c.converted && <Button variant="primary" onClick={() => { set((d) => restoreCand(d, c.id)); toast('전형을 다시 진행해요.') }}>전형 재개</Button>}
            {c.converted && <Button variant="primary" onClick={() => go('입사자', { id: c.converted! })}>입사자 보기</Button>}
          </div>
        </div>
        <div className="x-steps" style={{ marginTop: 18, marginBottom: 0, overflowX: 'auto' }}>
          {job.stages.map((st, i) => { const cur = job.stages.indexOf(c.stage); return <div key={st} className={c.status === 'active' ? i < cur ? 'done' : i === cur ? 'on' : '' : i <= cur ? 'done' : ''} style={{ whiteSpace: 'nowrap', cursor: c.status === 'active' ? 'pointer' : 'default' }} onClick={() => { if (c.status === 'active' && st !== c.stage) setConf(st) }}>{st}</div> })}
        </div>
      </section>
      <div className="x-split">
        <div className="x-stack">
          <Tabs tabs={tabs} value={tab} onChange={setTab} />
          {tab === '근거' && (
            !can('채용 근거 보기') ? <Notice tone="warn">현재 역할({s.role})은 채용 근거를 볼 수 있는 권한이 없어요. 설정 → 권한에서 변경할 수 있어요.</Notice> : <>
              <Panel title="역량 근거" sub="확정한 근거만 입사 후 구성원 프로필과 첫 업무 추천으로 이어져요" actions={<Button onClick={() => { setEv({ tag: '', text: '', source: '' }); setModal('evid') }}><Plus size={14} />근거 추가</Button>}>
                {c.evidence.length === 0 ? <Empty title="아직 근거가 없어요" text="평가를 제출하면 근거가 만들어져요." /> : (
                  <ul className="x-list">{c.evidence.map((e) => (
                    <li key={e.id}><div className="x-row between wrap"><div className="x-grow"><div className="x-row" style={{ gap: 8 }}><Badge tone={e.picked ? 'indigo' : 'warning'}>{e.tag}</Badge><span className="x-muted x-small">{e.source}</span>{e.confirmed && <Badge tone="ai">확정됨</Badge>}</div><div className="x-quote">{e.text}</div></div>
                      <div className="x-row">
                        <Button disabled={!can('AI 제안 확정') || !e.picked} onClick={() => { updEvid(e.id, (x) => { x.confirmed = !x.confirmed }); toast(e.confirmed ? '확정을 취소했어요.' : '근거를 확정했어요.') }}>{e.confirmed ? '확정 취소' : '확정'}</Button>
                        <MoreMenu items={[{ label: e.picked ? '근거에서 제외' : '근거에 포함', onClick: () => updEvid(e.id, (x) => { x.picked = !x.picked; if (!x.picked) x.confirmed = false }) }, { label: '삭제', danger: true, onClick: () => set((d) => { const cc = candOf(d, c.id)!; cc.evidence = cc.evidence.filter((x) => x.id !== e.id) }) }]} /></div></div></li>
                  ))}</ul>)}
              </Panel>
              <Panel title="이력서·지원서">
                <div className="x-row between" style={{ marginBottom: 10 }}><span className="x-row"><FileText size={16} /> {c.resumeFile}</span><Button onClick={() => toast('이력서를 새 창에서 열어요. (데모)')}>열기</Button></div>
                <ul style={{ margin: '0 0 12px', paddingLeft: 18, lineHeight: 1.8 }}>{resumeLines(job.title).map((l) => <li key={l}>{l}</li>)}</ul>
                {c.answers.map((a) => <div key={a.q} style={{ marginBottom: 10 }}><div className="x-strong x-small">{a.q}</div><p className="x-sub" style={{ margin: '4px 0 0', lineHeight: 1.6 }}>{a.a}</p></div>)}
                <a className="x-small" style={{ color: 'var(--info)' }} href={c.portfolio} target="_blank" rel="noreferrer">포트폴리오 링크 ↗</a>
              </Panel>
              <Panel title="AI 면접 질문 추천" actions={<Button onClick={() => setQ(aiQuestions(c, job))}><Sparkles size={14} />{q ? '다시 생성' : '질문 만들기'}</Button>}>
                {q ? <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 2 }}>{q.map((x) => <li key={x}>{x}</li>)}</ol> : <p className="x-muted" style={{ margin: 0 }}>확인되지 않은 역량을 중심으로 질문을 제안해요.</p>}
              </Panel></>
          )}
          {tab === '평가' && (
            <Panel title="평가" sub={`${c.stage} 단계 ${stageEvals.length}/${c.evaluators.length} 제출`} actions={c.status === 'active' && <Button variant="primary" onClick={() => setModal('evform')}>평가 작성</Button>}>
              {evals.length === 0 ? <Empty title="제출된 평가가 없어요" /> : <ul className="x-list">{evals.map((e) => (
                <li key={e.id}><div className="x-row between"><Person name={e.evaluator} sub={`${e.stage} · ${ymd(e.at)}`} /><div className="x-row"><Badge tone={e.verdict === '추천' ? 'indigo' : e.verdict === '보류' ? 'warning' : 'danger'}>{e.verdict}</Badge><span className="x-score">{e.score}</span></div></div>
                  <p className="x-sub" style={{ margin: '8px 0', lineHeight: 1.6 }}>{e.comment}</p>
                  <div className="x-row wrap">{e.rubric.map((r) => <Badge key={r.label}>{r.label} {r.score}</Badge>)}</div></li>))}</ul>}
            </Panel>
          )}
          {tab === '면접' && (
            <Panel title="면접 일정" actions={c.status === 'active' && <Button variant="primary" onClick={() => setModal('iv')}><Plus size={14} />일정 추가</Button>}>
              {ivs.length === 0 ? <Empty title="예정된 면접이 없어요" /> : <ul className="x-list">{ivs.map((i) => (
                <li key={i.id} className="x-row between"><div><strong className="x-strong">{i.stage}</strong><div className="x-muted x-small">{mdw(i.date)} {i.time} · {i.dur}분 · {i.interviewers.join(', ')} · {i.location}</div></div>
                  <div className="x-row">{i.done ? <Badge>완료</Badge> : <><Button onClick={() => { set((d) => { d.interviews.find((x) => x.id === i.id)!.done = true; addActivity(candOf(d, c.id)!, '면접', `${i.stage} 면접을 완료 처리했어요.`) }); toast('면접을 완료 처리했어요.') }}>완료</Button><Button variant="ghost" onClick={() => { set((d) => { d.interviews = d.interviews.filter((x) => x.id !== i.id) }); toast('일정을 취소했어요.') }}>취소</Button></>}</div></li>))}</ul>}
            </Panel>
          )}
          {tab === '오퍼' && <OfferPanel cand={c} />}
          {tab === '활동' && (
            <Panel title="활동·메모">
              <div className="x-row" style={{ marginBottom: 16 }}><input className="x-input" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="팀원에게 공유할 메모를 남겨요" onKeyDown={(e) => { if (e.key === 'Enter' && memo.trim()) { set((d) => { const cc = candOf(d, c.id)!; addActivity(cc, '메모', `${user}: ${memo.trim()}`); cc.memo += 1 }); setMemo('') } }} />
                <Button variant="primary" disabled={!memo.trim()} onClick={() => { set((d) => { const cc = candOf(d, c.id)!; addActivity(cc, '메모', `${user}: ${memo.trim()}`); cc.memo += 1 }); setMemo(''); toast('메모를 남겼어요.') }}>남기기</Button></div>
              <div className="x-tl">{c.activity.map((a, i) => <div key={i}><strong>{a.text}</strong><small>{a.at} · {a.type}</small></div>)}</div>
            </Panel>
          )}
        </div>
        <div className="x-stack">
          <Panel title="요약">
            <dl className="x-kv"><dt>공고</dt><dd>{job.title}</dd><dt>팀</dt><dd>{job.team}</dd><dt>지원일</dt><dd>{ymd(c.appliedAt)}</dd><dt>평가자</dt><dd>{c.evaluators.length ? c.evaluators.join(', ') : <Badge tone="warning">미지정</Badge>}</dd><dt>다음 면접</dt><dd>{(() => { const n = nextInterview(s, c); return n ? `${mdw(n.date)} ${n.time}` : '—' })()}</dd><dt>메모</dt><dd>{c.memo}개</dd></dl>
          </Panel>
          {c.status === 'pool' && <Panel title="인재풀 정보"><div className="x-row wrap" style={{ marginBottom: 8 }}>{c.poolTags.map((t) => <Badge key={t}>{t}</Badge>)}</div><p className="x-sub" style={{ margin: 0 }}>{c.poolNote}</p><p className="x-muted x-small">재연락 예정 {ymd(c.recontact)}</p></Panel>}
          {c.status === 'ended' && <Panel title="종료 정보"><dl className="x-kv"><dt>결과</dt><dd>{c.result}</dd><dt>사유</dt><dd>{c.endReason}</dd><dt>종료일</dt><dd>{ymd(c.endDate ?? '')}</dd></dl></Panel>}
        </div>
      </div>

      {modal === 'iv' && <InterviewModal candId={c.id} onClose={() => setModal(null)} />}
      {modal === 'eval' && <EvaluatorModal ids={[c.id]} onClose={() => setModal(null)} />}
      {modal === 'move' && <MoveModal ids={[c.id]} onClose={() => setModal(null)} />}
      {modal === 'end' && <EndModal ids={[c.id]} onClose={() => setModal(null)} />}
      {modal === 'evform' && <EvalForm cand={c} onDone={() => setModal(null)} />}
      {modal === 'pool' && (
        <Modal title="인재풀에 보관" onClose={() => setModal(null)} actions={<><Button onClick={() => setModal(null)}>취소</Button><Button variant="primary" onClick={() => { set((d) => addToPool(d, c.id, pool.tags, pool.recontact, pool.note)); toast('인재풀에 보관했어요.'); setModal(null) }}>보관</Button></>}>
          <Field label="태그"><TagInput values={pool.tags} onChange={(tags) => setPool({ ...pool, tags })} placeholder="태그 입력 후 Enter" /></Field>
          <Field label="재연락 예정일"><input type="date" value={pool.recontact} onChange={(e) => setPool({ ...pool, recontact: e.target.value })} /></Field>
          <Field label="메모"><textarea value={pool.note} onChange={(e) => setPool({ ...pool, note: e.target.value })} /></Field>
        </Modal>)}
      {modal === 'evid' && (
        <Modal title="역량 근거 추가" onClose={() => setModal(null)} actions={<><Button onClick={() => setModal(null)}>취소</Button><Button variant="primary" disabled={!ev.tag || !ev.text} onClick={() => { set((d) => candOf(d, c.id)!.evidence.push({ id: uid('e'), tag: ev.tag, text: ev.text, source: ev.source || `${user} 메모`, confirmed: false, picked: true })); toast('근거를 추가했어요.'); setModal(null) }}>추가</Button></>}>
          <Field label="역량"><input value={ev.tag} onChange={(e) => setEv({ ...ev, tag: e.target.value })} placeholder="예: 문제 구조화" /></Field>
          <Field label="관찰 내용"><textarea value={ev.text} onChange={(e) => setEv({ ...ev, text: e.target.value })} /></Field>
          <Field label="출처"><input value={ev.source} onChange={(e) => setEv({ ...ev, source: e.target.value })} placeholder="예: 최종 면접 · 정하늘" /></Field>
        </Modal>)}
      {modal === 'mail' && (
        <Modal title="메일 보내기" subtitle={c.email} onClose={() => setModal(null)} actions={<><Button onClick={() => setModal(null)}>취소</Button><Button variant="primary" onClick={() => { const t = s.mailTpls.find((x) => x.id === mailTpl); set((d) => { addActivity(candOf(d, c.id)!, '메일', `메일 발송: ${t?.name}`); d.feed.unshift({ id: uid('f'), text: `${c.name}님에게 “${t?.name}” 메일을 보냈어요.`, at: nowStamp(), to: '메일' }) }); toast('메일을 보냈어요.'); setModal(null) }}>발송</Button></>}>
          <Field label="템플릿"><Select value={mailTpl} onChange={setMailTpl} options={s.mailTpls.map((t) => ({ value: t.id, label: t.name }))} /></Field>
          <div className="x-notice"><div style={{ whiteSpace: 'pre-wrap' }}>{(s.mailTpls.find((t) => t.id === mailTpl)?.body ?? '').replaceAll('#후보자', c.name).replaceAll('#회사', 'TALENT FLOW').replaceAll('#채용공고', job.title).replaceAll('#전형단계', c.stage)}</div></div>
        </Modal>)}
      {conf && <Confirm title={`${conf} 단계로 이동할까요?`} text="전형 단계가 바뀌고 자동 메일 규칙이 적용돼요." confirmLabel="이동" onClose={() => setConf(null)} onConfirm={() => { set((d) => moveCand(d, c.id, conf, user)); toast(`${conf} 단계로 이동했어요.`) }} />}
    </Page>
  )
}

/* ───────── 면접 일정 ───────── */
export function InterviewSchedule() {
  const { s, set, toast, go } = useApp()
  const [start, setStart] = useState(weekStart(TODAY))
  const [modal, setModal] = useState<null | 'new' | Interview>(null)
  const [detail, setDetail] = useState<Interview | null>(null)
  const [mine, setMine] = useState(false)
  const days = [0, 1, 2, 3, 4].map((i) => addDays(start, i))
  const hours = Array.from({ length: 9 }, (_, i) => 9 + i)
  const list = s.interviews.filter((i) => !mine || i.interviewers.includes('이준호'))
  const week = list.filter((i) => i.date >= days[0] && i.date <= days[4])
  const pending = s.cands.filter((c) => c.status === 'active' && /인터뷰|컬처핏/.test(c.stage) && !s.interviews.some((i) => i.candId === c.id && i.stage === c.stage))
  return (
    <Page>
      <Head title="면접 일정" sub="면접관의 일정과 겹치지 않게 조율하고, 후보자에게 확정 안내를 보내요." actions={<Button variant="primary" onClick={() => setModal('new')}><Plus size={15} />일정 만들기</Button>} />
      <div className="x-toolbar">
        <Button onClick={() => setStart(addDays(start, -7))}>이전 주</Button><Button onClick={() => setStart(weekStart(TODAY))}>이번 주</Button><Button onClick={() => setStart(addDays(start, 7))}>다음 주</Button>
        <strong className="x-strong">{md(days[0])} – {md(days[4])}</strong>
        <div className="segmented" style={{ marginLeft: 'auto' }}><button type="button" className={!mine ? 'active' : ''} onClick={() => setMine(false)}>전체</button><button type="button" className={mine ? 'active' : ''} onClick={() => setMine(true)}>내 면접 (이준호)</button></div>
      </div>
      <div className="x-split">
        <div className="x-cal">
          <div className="hd" />
          {days.map((d) => <div key={d} className={`hd ${d === TODAY ? 'today' : ''}`}>{dow(d)}<br />{md(d)}</div>)}
          {hours.map((h) => (<>
            <div key={'t' + h} className="tm">{h}:00</div>
            {days.map((d) => <div key={d + h}>{week.filter((i) => i.date === d && +i.time.split(':')[0] === h).map((i) => <button type="button" key={i.id} className={`x-ev ${i.done ? 'done' : ''}`} onClick={() => setDetail(i)}>{i.time} {candOf(s, i.candId)?.name}<br />{i.stage}</button>)}</div>)}
          </>))}
        </div>
        <div className="x-stack">
          <Panel title="일정 조율이 필요해요" sub={`${pending.length}명`}>
            {pending.length === 0 ? <p className="x-muted" style={{ margin: 0 }}>모든 후보자의 일정이 잡혀 있어요.</p> : <ul className="x-list">{pending.map((c) => <li key={c.id} className="x-row between"><Person name={c.name} sub={`${jobOf(s, c.jobId)?.title} · ${c.stage}`} /><Button onClick={() => { setModal('new'); setDetail(null); window.sessionStorage.setItem('ivCand', c.id) }}>일정 만들기</Button></li>)}</ul>}
          </Panel>
          <Panel title="이번 주 면접" sub={`${week.length}건`}>
            <ul className="x-list">{week.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map((i) => <li key={i.id} className="x-row between"><div><strong className="x-strong">{candOf(s, i.candId)?.name} · {i.stage}</strong><div className="x-muted x-small">{mdw(i.date)} {i.time} · {i.interviewers.join(', ')}</div></div>{i.done ? <Badge>완료</Badge> : <Button variant="ghost" onClick={() => setDetail(i)}>상세</Button>}</li>)}</ul>
          </Panel>
        </div>
      </div>
      {modal === 'new' && <InterviewModal candId={window.sessionStorage.getItem('ivCand') ?? undefined} onClose={() => { window.sessionStorage.removeItem('ivCand'); setModal(null) }} />}
      {modal && modal !== 'new' && <InterviewModal existing={modal} onClose={() => setModal(null)} />}
      {detail && (
        <Modal title={`${candOf(s, detail.candId)?.name} · ${detail.stage}`} subtitle={`${mdw(detail.date)} ${detail.time} · ${detail.dur}분`} onClose={() => setDetail(null)}
          actions={<>{!detail.done && <><Button variant="danger" onClick={() => { set((d) => { d.interviews = d.interviews.filter((x) => x.id !== detail.id) }); toast('일정을 취소했어요.'); setDetail(null) }}><Trash2 size={14} />취소</Button><Button onClick={() => { setModal(detail); setDetail(null) }}>일정 변경</Button></>}<Button variant="primary" onClick={() => { go('지원자', { id: detail.candId }); setDetail(null) }}>지원자 보기</Button></>}>
          <dl className="x-kv"><dt>면접관</dt><dd>{detail.interviewers.join(', ')}</dd><dt>장소</dt><dd className="x-row"><Video size={14} />{detail.location}<button type="button" className="x-chip" onClick={() => { navigator.clipboard?.writeText(detail.location); toast('복사했어요.') }}><Copy size={12} />복사</button></dd><dt>상태</dt><dd>{detail.done ? '완료' : '예정'}</dd></dl>
          {!detail.done && <Button onClick={() => { set((d) => { d.interviews.find((x) => x.id === detail.id)!.done = true; addActivity(candOf(d, detail.candId)!, '면접', `${detail.stage} 면접 완료`) }); toast('완료 처리했어요. 평가를 작성해 주세요.'); setDetail(null) }}><Check size={14} />면접 완료 처리</Button>}
        </Modal>)}
    </Page>
  )
}

export const _unused = { X, MessageSquare, diffDays, addRec }
export type { State }
