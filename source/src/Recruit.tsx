import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Bold, BriefcaseBusiness, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronRight, CircleAlert, FileText, GripVertical, Italic, Link2, List, MoreHorizontal, Paperclip, Plus, Send, Sparkles, Star, Trash2, Underline, X } from 'lucide-react'
import { Avatar, Badge, Button, Checkbox, Confirm, Empty, FilterMenu, Modal, Field, Segmented, Select } from './ui'
import { diffDays, PRESETS, STAGES, internPeriod, TODAY, aiJd, addActivity, addDays, addJobHist, candOf, jobOf, mdw, nowStamp, syncJob, uid, useApp, ymd, type EvalTemplate, type Job, type JobStatus, type MailTpl, type Preset } from './store'

function PageTitle({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return <div className="recruit-heading"><div><div className="greeting">{title}</div><div className="page-subtitle">{description}</div></div>{action}</div>
}

/* ───────── 공고 (요청 → 승인 → 공고 등록 → 외부 게시 정보 → 접수 → 마감) ───────── */
const wizardSteps = ['채용 요청', '공고 등록', '전형 설정', '외부 게시 정보']
const allSkills = ['API 설계', '협업', '문제 해결', '시스템 설계', '코드 품질', '커뮤니케이션', '사용자 경험', '데이터 분석', '고객 이해']
const GROUPS = ['엔지니어링', '디자인', '세일즈', '데이터', '피플']
const CHANNELS = ['자사 홈페이지 채용', '채용 사이트', '사내 추천', '대학 채용 게시판']
const STATUS_TONE: Record<string, string> = { '승인 대기': 'warning', '공고 준비': 'neutral', '접수 중': 'indigo', '접수 마감': 'neutral', 종료: 'neutral' }

function ReasonModal({ title, subtitle, label, confirmLabel, danger, onClose, onConfirm }: { title: string; subtitle?: string; label: string; confirmLabel: string; danger?: boolean; onClose: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState('')
  return (
    <Modal title={title} subtitle={subtitle} onClose={onClose} actions={<><Button variant="secondary" onClick={onClose}>취소</Button><Button variant={danger ? 'danger' : 'primary'} disabled={reason.trim().length < 2} onClick={() => { onConfirm(reason.trim()); onClose() }}>{confirmLabel}</Button></>}>
      <Field label={label} required><textarea value={reason} placeholder="예: 내부 일정 변경으로 접수를 앞당겨 마감합니다." onChange={(e) => setReason(e.target.value)} /></Field>
      <div className="ai-principle"><CircleAlert size={14} /> 사유는 공고 이력에 남아 누가 언제 바꿨는지 확인할 수 있어요.</div>
    </Modal>
  )
}

export function JobWizard({ job, onClose, startStep = 0 }: { job?: Job; onClose: () => void; startStep?: number }) {
  const { s, set, toast, user } = useApp()
  const isNew = !job
  const [step, setStep] = useState(startStep)
  const [extracting, setExtracting] = useState(false)
  const [f, setF] = useState<Job>(job ? structuredClone(job) : { id: uid('j'), title: '', team: '플랫폼팀', group: '엔지니어링', type: '정규직', owner: user, location: '서울 · 하이브리드', deadline: addDays(TODAY, 38), public: false, favorite: false, open: true, duties: [], skills: [], intro: '', stages: [...STAGES], status: '승인 대기', preset: '경력형', period: '', need: '', months: 2, internStart: addDays(TODAY, 50), headcount: 1, reason: '', requestedBy: user, approvedBy: '', posting: '', postingConfirmed: false, channels: [], link: '', startAt: TODAY, history: [] })
  const [dutyText, setDutyText] = useState('')
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [seen, setSeen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const unlocked = !isNew && f.status !== '승인 대기'
  const toggleSkill = (k: string) => setF((x) => ({ ...x, skills: x.skills.includes(k) ? x.skills.filter((i) => i !== k) : [...x.skills, k] }))
  const dropStage = (target: number) => {
    if (dragIndex === null || dragIndex === target) return
    setF((x) => { const a = [...x.stages]; const [m] = a.splice(dragIndex, 1); a.splice(target, 0, m); return { ...x, stages: a } }); setDragIndex(null)
  }
  const reqOk = f.title.trim().length >= 2 && f.reason.trim().length >= 2 && f.headcount >= 1 && f.need.trim().length >= 2 && (f.type !== '인턴' || (f.months >= 1 && !!f.internStart))
  const postOk = !!f.posting && f.duties.length >= 1 && f.skills.length >= 1 && f.postingConfirmed
  const publishChecks = [postOk, f.channels.length >= 1, /^https?:\/\//.test(f.link), !!f.startAt && !!f.deadline && f.deadline >= f.startAt, seen]
  const write = (next: Job, text: string) => set((d) => { const x = structuredClone(next); syncJob(x); if (text) addJobHist(x, text, user); d.jobs = d.jobs.filter((j) => j.id !== x.id); d.jobs.unshift(x); if (text) d.feed.unshift({ id: uid('f'), text: `공고 “${x.title}”: ${text}`, at: nowStamp(), to: '공고' }) })
  const submitRequest = () => { write({ ...f, status: '승인 대기' }, '채용 요청을 제출했어요.'); toast('채용 요청을 제출했어요. 승인 후 공고를 등록할 수 있어요.'); onClose() }
  const startExtract = (name: string) => {
    setF((x) => ({ ...x, posting: name, postingConfirmed: false })); setExtracting(true)
    setTimeout(() => { const a = aiJd(f.title || '직무', f.team); setF((x) => ({ ...x, intro: a.intro, duties: a.duties, skills: a.skills })); setExtracting(false); toast('공고 파일에서 직무 내용을 추출했어요. 직접 확인하고 확정해 주세요.') }, 1100)
  }
  const saveDraft = () => { write(f, ''); toast('임시 저장했어요.'); onClose() }
  const finish = () => { const nextStatus = f.status === '접수 마감' || f.status === '종료' ? f.status : '접수 중'; write({ ...f, status: nextStatus }, nextStatus === '접수 중' && f.status !== '접수 중' ? '외부 채널 게시를 확인하고 접수를 시작했어요.' : '공고 정보를 수정했어요.'); toast(nextStatus === '접수 중' ? '접수를 시작했어요. 지원서는 연동에서 가져와요.' : '저장했어요.'); onClose() }
  const preset = PRESETS[f.preset]
  return (
    <main className="main-content recruitment-page job-wizard-page">
      <button type="button" className="back-link" onClick={onClose}><ArrowLeft size={16} /> 공고 목록</button>
      <PageTitle title={isNew ? '채용 요청하기' : '공고 관리'} description="채용 요청 → 승인 → 공고 등록 → 외부 게시 정보 순서로 진행해요. 공고 게시는 외부 채널에서 하고, 여기에는 기록만 남겨요." />
      <div className="wizard-stepper card">{wizardSteps.map((item, index) => { const locked = index > 0 && !unlocked; return <button type="button" disabled={locked} style={locked ? { opacity: .5 } : undefined} className={`${step === index ? 'active' : ''} ${step > index ? 'done' : ''}`} onClick={() => setStep(index)} key={item}><span>{step > index ? <Check size={14} /> : index + 1}</span><strong>{item}</strong>{index < wizardSteps.length - 1 && <i />}</button> })}</div>
      <section className="wizard-content card">
        {step === 0 && <div className="wizard-form">
          <div className="wizard-section-title"><strong>채용 요청</strong><span>{unlocked ? `승인 완료 · ${f.approvedBy} · 요청 내용은 아직 수정할 수 있어요.` : '필요한 포지션과 이유를 적어 요청하면 승인 담당자가 확인해요.'}</span></div>
          <div className="form-grid">
            <label className="span-two"><span>포지션명 <em>*</em></span><input value={f.title} placeholder="예: 프로덕트 디자이너 인턴" onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
            <label><span>직군 <em>*</em></span><Select value={f.group} onChange={(v) => setF({ ...f, group: v })} options={GROUPS} /></label>
            <label><span>고용 형태 <em>*</em></span><Select value={f.type} onChange={(v) => setF({ ...f, type: v, preset: v === '인턴' ? '인턴형' : f.preset === '인턴형' ? '경력형' : f.preset })} options={['정규직', '계약직', '인턴']} /></label>
            {f.type === '인턴' && <><label><span>인턴 기간 <em>*</em></span><Select value={String(f.months)} onChange={(v) => setF({ ...f, months: +v })} options={Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `${i + 1}개월` }))} /></label><label><span>인턴 시작일 <em>*</em></span><div className="input-with-icon"><CalendarDays size={15} /><input type="date" value={f.internStart} onChange={(e) => setF({ ...f, internStart: e.target.value })} /></div></label><div className="span-two" style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: -4 }}>종료일은 자동으로 계산돼요 · <strong style={{ color: 'var(--text)' }}>{internPeriod(f) || '시작일을 입력해 주세요'}</strong></div></>}
            <label><span>채용 인원 <em>*</em></span><input type="number" min={1} value={f.headcount} onChange={(e) => setF({ ...f, headcount: Math.max(1, +e.target.value || 1) })} /></label>
            <label><span>근무지</span><input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></label>
            <label><span>담당자</span><Select value={f.owner} onChange={(v) => setF({ ...f, owner: v })} options={['김하린', '박다은', '한민재', '이준호']} /></label>
            <label><span>요청 팀</span><Select value={f.team} onChange={(v) => setF({ ...f, team: v })} options={['플랫폼팀', '그로스팀', '영업1팀', '피플팀']} /></label>
            <label className="span-two"><span>필요한 업무·분야 <em>*</em></span><input value={f.need} placeholder="예: 결제 시스템 API 개발, 그로스팀 화면 디자인" onChange={(e) => setF({ ...f, need: e.target.value })} /></label>
            <label className="span-two"><span>요청 사유 <em>*</em></span><textarea value={f.reason} placeholder="예: 결제 시스템 확장으로 백엔드 인력이 필요해요." onChange={(e) => setF({ ...f, reason: e.target.value })} /></label>
          </div>
          <div className="job-duty-section" style={{ marginTop: 18 }}><div><strong>평가 기준 프리셋</strong><span>{preset.desc} 공고를 등록하면 비교 매트릭스의 기준이 돼요.</span></div>
            <div style={{ display: 'flex', gap: 8, margin: '10px 0' }}>{(Object.keys(PRESETS) as Preset[]).map((p) => <button type="button" key={p} className={`add-stage ${f.preset === p ? 'selected' : ''}`} style={f.preset === p ? { borderColor: 'var(--primary)', color: 'var(--primary)', fontWeight: 700 } : undefined} onClick={() => setF({ ...f, preset: p })}>{p}</button>)}</div>
            <div style={{ display: 'grid', gap: 8 }}>{preset.weights.map(([l, w]) => <div key={l} style={{ display: 'grid', gridTemplateColumns: '120px 1fr 40px', alignItems: 'center', gap: 10, fontSize: 12 }}><span>{l}</span><div style={{ height: 8, background: 'var(--primary-soft)', borderRadius: 4 }}><div style={{ width: `${w}%`, height: '100%', background: 'var(--primary)', borderRadius: 4 }} /></div><strong>{w}%</strong></div>)}</div></div>
          {!unlocked && <div className="comparison-notice" style={{ marginTop: 16 }}><CircleAlert size={15} /><span><strong>승인 후 이어서 진행해요</strong>요청을 제출하면 ‘승인 대기’가 되고, 승인 권한이 있는 담당자가 승인하면 공고 등록 단계가 열려요.</span></div>}
        </div>}
        {step === 1 && <div className="wizard-form">
          <div className="wizard-section-title split"><div><strong>공고 등록</strong><span>공고 이미지나 PDF를 올리면 직무 내용을 뽑아 줘요. 직접 확인하고 확정해 주세요.</span></div>
            <div style={{ display: 'flex', gap: 8 }}><input ref={fileRef} type="file" accept="image/*,.pdf" hidden onChange={(e) => { const file = e.target.files?.[0]; if (file) startExtract(file.name); e.target.value = '' }} /><Button variant="secondary" onClick={() => fileRef.current?.click()}><Paperclip size={14} /> 파일 올리기</Button><Button variant="primary" onClick={() => startExtract(`${f.title || '공고'}_공고.png`)}><Sparkles size={14} /> 샘플 공고로 채우기</Button></div></div>
          {!f.posting ? <div style={{ border: '1.5px dashed var(--border)', borderRadius: 12, padding: '56px 20px', textAlign: 'center', color: 'var(--text-muted)' }}><Paperclip size={22} /><div style={{ marginTop: 8, fontWeight: 700, color: 'var(--text)' }}>공고 이미지 또는 PDF를 올려 주세요</div><div style={{ marginTop: 4, fontSize: 12 }}>이미 외부에 올린 공고 파일을 그대로 쓰면 돼요.</div></div> : <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,.8fr) minmax(0,1.2fr)', gap: 18 }}>
            <div className="card" style={{ padding: 14 }}><div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}><FileText size={15} /><strong style={{ fontSize: 13, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.posting}</strong><button type="button" className="x-chip" onClick={() => fileRef.current?.click()}>교체</button></div>
              <div style={{ background: 'var(--primary-soft)', borderRadius: 10, padding: 18, minHeight: 280, display: 'grid', alignContent: 'start', gap: 8 }}><Badge>{f.group.toUpperCase()}</Badge><strong style={{ fontSize: 16 }}>{f.title || '포지션명'}</strong><span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{f.team} · {f.type}{internPeriod(f) ? ` · ${internPeriod(f)}` : ''} · {f.location}</span><div style={{ height: 6, borderRadius: 3, background: 'white', opacity: .8 }} /><div style={{ height: 6, width: '82%', borderRadius: 3, background: 'white', opacity: .8 }} /><div style={{ height: 6, width: '64%', borderRadius: 3, background: 'white', opacity: .8 }} /><div style={{ marginTop: 6, fontSize: 11, color: 'var(--text-muted)' }}>외부 채널에 올린 공고 이미지(시연용 미리보기)</div></div></div>
            <div>{extracting ? <div className="card" style={{ padding: 40, textAlign: 'center' }}><Sparkles size={20} /><div style={{ marginTop: 8, fontWeight: 700 }}>공고에서 직무 내용을 읽는 중이에요…</div><div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>직무 소개 · 주요 업무 · 필요 역량을 찾고 있어요.</div></div> : <>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}><Badge tone="ai"><Sparkles size={11} /> AI 추출</Badge><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>잘못 읽은 부분은 직접 고쳐 주세요.</span></div>
              <label className="span-two" style={{ display: 'grid', gap: 6, marginBottom: 12 }}><strong style={{ fontSize: 13 }}>팀·직무 소개</strong><textarea value={f.intro} onChange={(e) => setF({ ...f, intro: e.target.value, postingConfirmed: false })} /></label>
              <div className="job-duty-section"><div><strong>입사 후 맡게 될 업무 <em>*</em></strong><span>이 내용은 입사 후 첫 업무와 비교하는 기준이 돼요.</span></div>
                {f.duties.map((item, index) => <div className="duty-row" key={item + index}><GripVertical size={15} /><span>{item}</span><button type="button" aria-label="삭제" onClick={() => setF({ ...f, duties: f.duties.filter((_, i) => i !== index), postingConfirmed: false })}><X size={14} /></button><Badge>{index + 1}</Badge></div>)}
                <div className="duty-row" style={{ background: 'white' }}><input style={{ flex: 1, border: 0, outline: 0, font: 'inherit' }} placeholder="업무를 입력하고 Enter" value={dutyText} onChange={(e) => setDutyText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && dutyText.trim()) { setF({ ...f, duties: [...f.duties, dutyText.trim()], postingConfirmed: false }); setDutyText('') } }} /></div></div>
              <div className="capability-select"><div><strong>평가할 역량 <em>*</em></strong><span>서류 분석과 면접 평가의 기준이 돼요.</span></div><div>{allSkills.map((k) => <button type="button" className={f.skills.includes(k) ? 'selected' : ''} onClick={() => { toggleSkill(k); setF((x) => ({ ...x, postingConfirmed: false })) }} key={k}>{f.skills.includes(k) && <Check size={13} />}{k}</button>)}</div></div>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 14, fontSize: 13 }}><Checkbox checked={f.postingConfirmed} onChange={(v) => setF({ ...f, postingConfirmed: v })} /> 추출한 내용을 확인했고, 이 내용을 평가 기준으로 확정해요.</label></>}</div>
          </div>}
        </div>}
        {step === 2 && <div className="wizard-form">
          <div className="wizard-section-title"><strong>전형 설정</strong><span>카드를 끌어 순서를 바꾸고 단계별 평가 방식을 정하세요.</span></div>
          <div className="stage-builder">{f.stages.map((stage, index) => <article draggable onDragStart={() => setDragIndex(index)} onDragOver={(e) => e.preventDefault()} onDrop={() => dropStage(index)} className="stage-builder-card" key={stage}><GripVertical size={17} /><span className="stage-index">{index + 1}</span><strong>{stage}</strong>
            <label><span>면접 템플릿</span><Select value={s.templates.find((t) => stage.includes('인터뷰') ? t.name.includes(f.title) : false)?.id ?? ''} onChange={() => toast('면접 템플릿을 연결했어요.')} placeholder="템플릿 없음" options={s.templates.map((t) => ({ value: t.id, label: t.name }))} /></label>
            <label><span>평가자</span><button type="button">{stage.includes('인터뷰') ? <><Avatar name="이준호" tone="blue" /> 이준호 외 1명</> : '담당자 지정'} <ChevronDown size={13} /></button></label>
            <button type="button" className="more-button" aria-label="단계 삭제" onClick={() => setF({ ...f, stages: f.stages.filter((x) => x !== stage) })}><Trash2 size={16} /></button></article>)}</div>
          <div className="x-pill-btns" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{STAGES.filter((x) => !f.stages.includes(x)).map((x) => <button type="button" className="add-stage" key={x} onClick={() => setF({ ...f, stages: [...f.stages, x] })}><Plus size={15} /> {x}</button>)}</div>
        </div>}
        {step === 3 && <div className="wizard-form publish-step">
          <div className="wizard-section-title"><strong>외부 게시 정보</strong><span>flow는 공고를 대신 게시하지 않아요. 외부 채널에 게시한 뒤 그 정보를 기록하면 지원서를 연동으로 받아요.</span></div>
          <div className="publish-grid">
            <div className="publish-settings">
              <div className="share-link"><label>게시한 채널</label><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{CHANNELS.map((c) => <button type="button" key={c} className="add-stage" style={f.channels.includes(c) ? { borderColor: 'var(--primary)', color: 'var(--primary)', fontWeight: 700 } : undefined} onClick={() => setF({ ...f, channels: f.channels.includes(c) ? f.channels.filter((x) => x !== c) : [...f.channels, c] })}>{f.channels.includes(c) && <Check size={13} />} {c}</button>)}</div></div>
              <div className="share-link"><label>공고 링크</label><div><Link2 size={15} /><input style={{ flex: 1, border: 0, outline: 0, font: 'inherit', background: 'transparent' }} placeholder="https://" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} /></div></div>
              <div className="form-grid"><label><span>접수 시작일</span><div className="input-with-icon"><CalendarDays size={15} /><input type="date" value={f.startAt} onChange={(e) => setF({ ...f, startAt: e.target.value })} /></div></label><label><span>접수 마감일</span><div className="input-with-icon"><CalendarDays size={15} /><input type="date" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} /></div></label></div>
              <div className="comparison-notice"><CircleAlert size={15} /><span><strong>마감은 자동으로 처리돼요</strong>마감일이 지나면 ‘접수 마감’이 되고, 이후 들어온 지원서는 ‘마감 후 접수’로 표시돼요.</span></div>
            </div>
            <div className="publish-settings"><div className="publish-checklist"><strong>접수 시작 전 확인</strong>{[[publishChecks[0], '공고 등록 · 추출 내용 확정'], [publishChecks[1], `게시 채널 ${f.channels.length}개`], [publishChecks[2], '공고 링크 입력'], [publishChecks[3], '접수 기간 설정']].map(([ok, label]) => <span key={label as string} style={{ color: ok ? undefined : 'var(--danger)' }}><CheckCircle2 size={15} />{label as string}</span>)}</div>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, marginTop: 12 }}><Checkbox checked={seen} onChange={setSeen} /> 외부 채널에 공고가 게시된 것을 직접 확인했어요.</label>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10 }}>공고 파일 · {f.posting || '없음'}</div></div>
          </div>
        </div>}
        <div className="wizard-actions"><Button variant="ghost" onClick={saveDraft} disabled={!f.title.trim() || isNew}>임시 저장 후 나가기</Button><div>{step > 0 && <Button variant="secondary" onClick={() => setStep(step - 1)}>이전</Button>}
          {step === 0 && isNew ? <Button variant="primary" disabled={!reqOk} onClick={submitRequest}>요청 제출</Button>
            : step < 3 ? <Button variant="primary" disabled={(step === 0 && (!reqOk || !unlocked)) || (step === 1 && !postOk) || (step === 0 && !unlocked)} onClick={() => { if (step === 0 && unlocked) write(f, ''); setStep(step + 1) }}>다음 단계 <ArrowRight size={14} /></Button>
              : <Button variant="primary" disabled={f.status === '접수 중' ? !publishChecks.slice(0, 4).every(Boolean) : !publishChecks.every(Boolean)} onClick={finish}>{f.status === '접수 중' ? '변경 저장' : '접수 시작'}</Button>}</div></div>
      </section>
    </main>
  )
}

const TRACK: JobStatus[] = ['승인 대기', '공고 준비', '접수 중', '접수 마감', '종료']
const JOB_STAGE_LABELS: [string, string][] = [['접수', '지원 접수'], ['서류 평가', '서류 평가'], ['면접', '면접'], ['처우 협의', '처우 협의'], ['최종 합격', '최종 합격']]

export function JobsPage() {
  const { s, set, toast, go, route, can, user } = useApp()
  const [tab, setTab] = useState('전체')
  const [wiz, setWiz] = useState<null | { job?: Job; step: number }>(null)
  const [del, setDel] = useState<Job | null>(null)
  const [owner, setOwner] = useState('')
  const [group, setGroup] = useState('')
  const [type, setType] = useState('')
  const [menu, setMenu] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [reason, setReason] = useState<null | { job: Job; kind: '조기 마감' | '재오픈' | '반려' | '종료' }>(null)
  const [hist, setHist] = useState<Job | null>(null)
  useEffect(() => { if (route.params.new) { setWiz({ step: 0 }); go('공고') } }, [route.params.new, go])
  useEffect(() => { const h = () => setMenu(null); document.addEventListener('click', h); return () => document.removeEventListener('click', h) }, [])
  useEffect(() => { if (s.jobs.some((j) => j.status === '접수 중' && j.deadline < TODAY)) set((d) => { d.jobs.forEach((j) => { if (j.status === '접수 중' && j.deadline < TODAY) { j.status = '접수 마감'; syncJob(j); addJobHist(j, '마감일이 지나 접수를 자동으로 마감했어요.', '시스템') } }) }) }, [s.jobs, set])
  if (wiz) return <JobWizard job={wiz.job} startStep={wiz.step} onClose={() => setWiz(null)} />
  const rows = s.jobs.filter((j) => (tab === '전체' || (tab === '접수 중' ? j.status === '접수 중' : tab === '준비·승인' ? j.status === '승인 대기' || j.status === '공고 준비' : j.status === '접수 마감' || j.status === '종료')) && (!q.trim() || (j.title + j.team).toLowerCase().includes(q.trim().toLowerCase())) && (!owner || j.owner === owner) && (!group || j.group === group) && (!type || j.type === type))
  const countsOf = (j: Job) => { const cs = s.cands.filter((c) => c.jobId === j.id && !c.deleted); return [...JOB_STAGE_LABELS.map(([l, st]) => ({ label: l, value: cs.filter((c) => c.status === 'active' && c.stage === st).length })), { label: '탈락', value: cs.filter((c) => c.status !== 'active' && c.result !== '합격').length }] }
  const mutate = (id: string, fn: (j: Job) => void, text: string) => set((d) => { const j = jobOf(d, id)!; fn(j); syncJob(j); addJobHist(j, text, user); d.feed.unshift({ id: uid('f'), text: `공고 “${j.title}”: ${text}`, at: nowStamp(), to: '공고' }) })
  const actionOf = (job: Job) => {
    if (job.status === '승인 대기') return can('채용 요청 승인') ? <><Button variant="primary" onClick={() => { mutate(job.id, (j) => { j.status = '공고 준비'; j.approvedBy = user }, '채용 요청을 승인했어요.'); toast('승인했어요. 이제 공고를 등록할 수 있어요.') }}>승인</Button><Button variant="secondary" onClick={() => setReason({ job, kind: '반려' })}>반려</Button></> : <Badge tone="warning">승인 담당자 확인 중</Badge>
    if (job.status === '공고 준비') return <Button variant="primary" onClick={() => setWiz({ job, step: 1 })}>공고 등록하기</Button>
    if (job.status === '접수 중') return can('공고 마감·재오픈') ? <Button variant="secondary" onClick={() => setReason({ job, kind: '조기 마감' })}>조기 마감</Button> : null
    if (job.status === '접수 마감') return can('공고 마감·재오픈') ? <><Button variant="secondary" onClick={() => setReason({ job, kind: '재오픈' })}>재오픈</Button><Button variant="ghost" onClick={() => setReason({ job, kind: '종료' })}>채용 종료</Button></> : null
    return can('공고 마감·재오픈') ? <Button variant="secondary" onClick={() => setReason({ job, kind: '재오픈' })}>재오픈</Button> : null
  }
  return (
    <main className="main-content recruitment-page">
      <PageTitle title="채용 공고" description="전체 공고를 한눈에 보고, 누르면 그 공고의 지원자 현황으로 들어가요." action={<Button variant="primary" onClick={() => setWiz({ step: 0 })}><Plus size={16} /> 채용 요청하기</Button>} />
      <div className="recruit-toolbar">
        <Segmented values={['전체', '접수 중', '준비·승인', '마감·종료']} selected={tab} onChange={setTab} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="공고·팀 검색" aria-label="공고 검색" style={{ height: 36, padding: '0 12px', borderRadius: 8, border: '1px solid var(--border)', minWidth: 180 }} />
        <div className="toolbar-filters"><FilterMenu label="담당자" value={owner} onChange={setOwner} options={[...new Set(s.jobs.map((j) => j.owner))]} /><FilterMenu label="직군" value={group} onChange={setGroup} options={[...new Set(s.jobs.map((j) => j.group))]} /><FilterMenu label="고용 형태" value={type} onChange={setType} options={['정규직', '계약직', '인턴']} /></div>
        <div className="job-counts"><span>접수 중 <strong>{s.jobs.filter((j) => j.status === '접수 중').length}</strong></span><i /><span>승인 대기 <strong>{s.jobs.filter((j) => j.status === '승인 대기').length}</strong></span></div>
      </div>
      <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '32px minmax(220px, 2.4fr) 92px 84px 90px 110px minmax(150px, 1.2fr) 36px', gap: 10, padding: '10px 16px', fontSize: 12, color: 'var(--text-muted)', background: 'var(--surface-2, #f6f7f9)' }}><span /><span>공고</span><span>상태</span><span>지원자</span><span>담당자</span><span>마감</span><span /><span /></div>
        {rows.length === 0 && <Empty title="조건에 맞는 공고가 없어요" />}
        {rows.map((job) => { const cs = s.cands.filter((c) => c.jobId === job.id && !c.deleted); const act = cs.filter((c) => c.status === 'active').length; const fresh = cs.filter((c) => c.status === 'active' && c.stage === '지원 접수').length; const dd = diffDays(job.deadline, TODAY); return (
          <div key={job.id} style={{ display: 'grid', gridTemplateColumns: '32px minmax(220px, 2.4fr) 92px 84px 90px 110px minmax(150px, 1.2fr) 36px', gap: 10, padding: '11px 16px', alignItems: 'center', borderTop: '1px solid var(--border)', opacity: job.status === '종료' ? .6 : 1, fontSize: 13 }}>
            <button type="button" aria-label="즐겨찾기" className={`star-button ${job.favorite ? 'selected' : ''}`} onClick={() => set((d) => { jobOf(d, job.id)!.favorite = !job.favorite })}><Star size={16} fill="currentColor" /></button>
            <button type="button" onClick={() => job.status === '접수 중' || job.status === '접수 마감' || job.status === '종료' ? go('지원자', { job: job.id }) : setWiz({ job, step: job.status === '공고 준비' ? 1 : 0 })} style={{ textAlign: 'left', background: 'transparent', minWidth: 0 }}><strong style={{ fontSize: 14 }}>{job.title}</strong>{job.type === '인턴' && <> <Badge tone="indigo">인턴</Badge></>}<br /><small style={{ color: 'var(--text-muted)' }}>{job.team} · {job.type}{internPeriod(job) ? ` · ${internPeriod(job)}` : ''} · {job.headcount}명</small></button>
            <span><Badge tone={STATUS_TONE[job.status]}>{job.status}</Badge></span>
            <span><strong>{act}</strong>명{fresh > 0 && <small style={{ color: 'var(--primary)' }}> · 새 {fresh}</small>}</span>
            <span>{job.owner}</span>
            <span style={{ color: job.status === '접수 중' && dd <= 3 ? 'var(--warning)' : 'var(--text-muted)' }}>{job.status === '접수 중' ? `${ymd(job.deadline).slice(5)} (D${dd >= 0 ? '-' : '+'}${Math.abs(dd)})` : job.status === '승인 대기' || job.status === '공고 준비' ? '-' : ymd(job.deadline).slice(5)}</span>
            <span style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>{actionOf(job)}</span>
            <div className="tf-menu-wrap" onClick={(e) => e.stopPropagation()}><button type="button" className="more-button" aria-label="더보기" onClick={() => setMenu(menu === job.id ? null : job.id)}><MoreHorizontal size={18} /></button>
              {menu === job.id && <div className="tf-menu">{[['공고 관리', () => setWiz({ job, step: 0 })], ['변경 이력', () => setHist(job)], ['복제', () => { set((d) => { const x = structuredClone(job); x.id = uid('j'); x.title = job.title + ' (복사)'; x.status = '승인 대기'; x.favorite = false; x.approvedBy = ''; x.postingConfirmed = false; x.channels = []; x.link = ''; x.history = [{ at: nowStamp(), text: '기존 공고를 복제해 채용 요청을 만들었어요.', by: user }]; syncJob(x); d.jobs.unshift(x) }); toast('복제해 채용 요청으로 만들었어요.') }], ['삭제', () => setDel(job)]].map(([l, fn]) => <button type="button" key={l as string} className={l === '삭제' ? 'danger' : ''} onClick={() => { setMenu(null); (fn as () => void)() }}>{l as string}</button>)}</div>}</div>
          </div>) })}
      </section>
      {del && <Confirm tone="danger" title="공고를 삭제할까요?" text="삭제해도 지원자 기록은 유지돼요." confirmLabel="삭제" onClose={() => setDel(null)} onConfirm={() => { set((d) => { d.jobs = d.jobs.filter((j) => j.id !== del.id) }); toast('공고를 삭제했어요.') }} />}
      {reason && <ReasonModal danger={reason.kind !== '재오픈'} title={reason.kind === '조기 마감' ? '접수를 조기 마감할까요?' : reason.kind === '재오픈' ? '접수를 다시 열까요?' : reason.kind === '반려' ? '채용 요청을 반려할까요?' : '채용을 종료할까요?'} subtitle={`${reason.job.title}${reason.kind === '재오픈' ? ' · 외부 채널의 접수 기간도 함께 늘려야 해요' : ''}`} label={reason.kind === '반려' ? '반려 사유' : '사유'} confirmLabel={reason.kind} onClose={() => setReason(null)}
        onConfirm={(r) => { const k = reason.kind; mutate(reason.job.id, (j) => { if (k === '조기 마감') j.status = '접수 마감'; else if (k === '재오픈') j.status = '접수 중'; else if (k === '반려') j.status = '종료'; else j.status = '종료' }, `${k === '반려' ? '채용 요청을 반려했어요' : k === '종료' ? '채용을 종료했어요' : k === '재오픈' ? '접수를 다시 열었어요' : '접수를 조기 마감했어요'}. 사유: ${r}`); toast(`${k} 처리했어요.`) }} />}
      {hist && <Modal title="변경 이력" subtitle={hist.title} onClose={() => setHist(null)} actions={<Button variant="primary" onClick={() => setHist(null)}>닫기</Button>}>{hist.history.length === 0 ? <Empty title="이력이 없어요" /> : hist.history.map((h, i) => <div key={i} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}><div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{h.at} · {h.by}</div><div>{h.text}</div></div>)}</Modal>}
    </main>
  )
}


/* ───────── 면접 템플릿 ───────── */
export function TemplatesPage() {
  const { s, set, toast } = useApp()
  const [sel, setSel] = useState(s.templates[0]?.id ?? '')
  const cur = s.templates.find((t) => t.id === sel)
  const [draft, setDraft] = useState<EvalTemplate | null>(cur ? structuredClone(cur) : null)
  useEffect(() => { setDraft(cur ? structuredClone(cur) : null) }, [sel]) // eslint-disable-line
  const dirty = !!draft && !!cur && JSON.stringify(draft) !== JSON.stringify(cur)
  const [del, setDel] = useState(false)
  return (
    <main className="main-content recruitment-page">
      <PageTitle title="면접 템플릿" description="포지션별 평가 항목과 면접 질문을 만들어 두면 지원자 상세에서 바로 활용할 수 있어요." action={<Button variant="primary" disabled={!dirty} onClick={() => { set((d) => { d.templates[d.templates.findIndex((t) => t.id === draft!.id)] = draft! }); toast('변경사항을 저장했어요.') }}>변경사항 저장</Button>} />
      <div className="editor-layout">
        <aside className="template-list card">
          <div className="template-list-head"><strong>직무 템플릿</strong><button type="button" aria-label="새 템플릿" onClick={() => { const t: EvalTemplate = { id: uid('t'), name: '새 템플릿', used: false, items: [{ id: uid('i'), name: '평가 항목', desc: '' }] }; set((d) => { d.templates.push(t) }); setSel(t.id) }}><Plus size={16} /></button></div>
          {s.templates.map((t) => <button type="button" key={t.id} className={sel === t.id ? 'selected' : ''} onClick={() => setSel(t.id)}><BriefcaseBusiness size={16} /><span><strong>{t.name}</strong><small>항목 {t.items.length}개{t.used ? ' · 사용 중' : ''}</small></span><ChevronRight size={15} /></button>)}
        </aside>
        {draft && cur ? <section className="template-editor card">
          <div className="template-title"><div><Badge tone="indigo">직무 평가</Badge><input value={draft.name} style={{ border: 0, outline: 0, font: 'inherit', fontWeight: 700, fontSize: 16, display: 'block', width: '100%' }} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /><span>항목별 면접 질문을 적어 두면 지원자 상세에서 바로 쓸 수 있어요.</span></div>
            <div style={{ display: 'flex', gap: 8 }}><Button variant="secondary" onClick={() => { const t = { ...structuredClone(cur), id: uid('t'), name: cur.name + ' (복사)', used: false }; set((d) => { d.templates.push(t) }); setSel(t.id); toast('복제했어요.') }}>복제</Button><Button variant="secondary" onClick={() => setDel(true)}>삭제</Button><Button variant="secondary" onClick={() => setDraft({ ...draft, items: [...draft.items, { id: uid('i'), name: '', desc: '' }] })}><Plus size={15} /> 평가 항목</Button></div></div>
          <div className="evaluation-items">{draft.items.map((item, index) => <div className="evaluation-item" key={item.id}><GripVertical size={17} /><div className="evaluation-copy"><input value={item.name} placeholder="항목 이름" onChange={(e) => setDraft({ ...draft, items: draft.items.map((x) => x.id === item.id ? { ...x, name: e.target.value } : x) })} /><textarea value={item.desc} placeholder="평가 가이드" onChange={(e) => setDraft({ ...draft, items: draft.items.map((x) => x.id === item.id ? { ...x, desc: e.target.value } : x) })} />
            <div style={{ marginTop: 8, display: 'grid', gap: 6 }}><small style={{ color: 'var(--text-muted)' }}>면접 질문 {(item.questions ?? []).length}개 · 지원자 상세에서 바로 활용돼요</small>
              {(item.questions ?? []).map((q, qi) => <div key={qi} style={{ display: 'flex', gap: 6 }}><input style={{ flex: 1 }} value={q} onChange={(e) => setDraft({ ...draft, items: draft.items.map((x) => x.id === item.id ? { ...x, questions: (x.questions ?? []).map((y, k) => k === qi ? e.target.value : y) } : x) })} /><button type="button" aria-label="질문 삭제" className="trash-button" onClick={() => setDraft({ ...draft, items: draft.items.map((x) => x.id === item.id ? { ...x, questions: (x.questions ?? []).filter((_, k) => k !== qi) } : x) })}><Trash2 size={14} /></button></div>)}
              <div><Button variant="ghost" onClick={() => setDraft({ ...draft, items: draft.items.map((x) => x.id === item.id ? { ...x, questions: [...(x.questions ?? []), ''] } : x) })}><Plus size={13} /> 면접 질문 추가</Button></div></div></div><div className="scale-preview"><small>평가 척도</small><div>{[1, 2, 3, 4, 5].map((n) => <span key={n}>{n}</span>)}</div></div><button type="button" aria-label="항목 삭제" className="trash-button" disabled={draft.items.length <= 1} onClick={() => setDraft({ ...draft, items: draft.items.filter((_, i) => i !== index) })}><Trash2 size={16} /></button></div>)}</div>
        </section> : <section className="template-editor card"><Empty title="템플릿을 선택하세요" /></section>}
      </div>
      {del && cur && <Confirm tone="danger" title="템플릿을 삭제할까요?" text={cur.used ? '사용 중인 템플릿이에요. 삭제하면 해당 공고의 평가 항목이 비어요.' : '삭제하면 되돌릴 수 없어요.'} confirmLabel="삭제" onClose={() => setDel(false)} onConfirm={() => { set((d) => { d.templates = d.templates.filter((t) => t.id !== cur.id) }); setSel(s.templates.find((t) => t.id !== cur.id)?.id ?? ''); toast('삭제했어요.') }} />}
    </main>
  )
}

/* ───────── 메일 ───────── */
const VARS = ['#후보자', '#채용공고', '#회사', '#전형단계']
export function MailPage() {
  const { s, set, toast, route, go } = useApp()
  const [view, setView] = useState('작성')
  const cands = s.cands.filter((c) => !c.deleted)
  const bulkIds = (route.params.cand ?? 'c-kimseoyun').split(',').filter(Boolean)
  const [cid, setCid] = useState(bulkIds[0])
  const cand = candOf(s, cid) ?? cands[0]
  const [tplId, setTplId] = useState(s.mailTpls[0]?.id ?? '')
  const tpl = s.mailTpls.find((t) => t.id === tplId)
  const [subject, setSubject] = useState(tpl?.subject ?? '')
  const [body, setBody] = useState(tpl?.body ?? '')
  const [preview, setPreview] = useState(false)
  const [menu, setMenu] = useState(false)
  const [saving, setSaving] = useState('')
  const editRef = useRef<HTMLDivElement>(null)
  const job = cand ? jobOf(s, cand.jobId) : undefined
  const bulk = bulkIds.length > 1 ? bulkIds.map((id) => candOf(s, id)).filter((c): c is NonNullable<typeof c> => !!c) : []
  const fillFor = (c: typeof cand, t: string) => t.replaceAll('#후보자', c?.name ?? '').replaceAll('#회사', 'flow').replaceAll('#채용공고', (c ? jobOf(s, c.jobId)?.title : '') ?? '').replaceAll('#전형단계', c?.stage ?? '')
  const fill = (t: string) => fillFor(cand, t)
  const toHtml = (t: string) => t.split('\n').map((l) => `<p>${l.replace(/#(후보자|회사|채용공고|전형단계)/g, '<span class="variable-inline">#$1</span>') || '<br>'}</p>`).join('')
  const load = (t: MailTpl) => { setTplId(t.id); setSubject(t.subject); setBody(t.body); if (editRef.current) editRef.current.innerHTML = toHtml(t.body); setMenu(false) }
  useEffect(() => { if (editRef.current) editRef.current.innerHTML = toHtml(body) }, []) // eslint-disable-line
  const addVar = (v: string) => { editRef.current?.focus(); document.execCommand('insertText', false, v); setBody(editRef.current?.innerText ?? '') }
  const sent = s.feed.filter((f) => f.to === '메일')
  return (
    <main className="main-content recruitment-page narrow-page">
      <PageTitle title="메일 작성" description="변수를 활용해 지원자에게 보낼 메일을 빠르게 완성하세요." action={<div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Segmented values={['작성', '자동 발송 규칙', '발송 내역']} selected={view} onChange={setView} />
        {view === '작성' && <div className="tf-menu-wrap"><Button variant="secondary" onClick={() => setMenu(!menu)}>템플릿 불러오기</Button>{menu && <div className="tf-menu">{s.mailTpls.map((t) => <button type="button" key={t.id} onClick={() => load(t)}>{t.name}</button>)}</div>}</div>}</div>} />
      {view === '작성' && <section className="mail-editor card">
        <div className="mail-fields"><label><span>받는 사람</span><div>{bulk.length > 1 ? <>{bulk.map((c) => <span className="recipient-chip" key={c.id} style={{ marginRight: 4 }}>{c.name}</span>)}<small style={{ color: 'var(--text-muted)' }}>{bulk.length}명 · 변수(#후보자 등)는 사람마다 채워져요</small></> : null}{bulk.length > 1 ? null : <span className="recipient-chip" style={{ position: 'relative' }}>{cand?.name} &lt;{cand?.email}&gt; <ChevronDown size={13} /><select value={cid} onChange={(e) => setCid(e.target.value)} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}>{cands.map((c) => <option key={c.id} value={c.id}>{c.name} · {jobOf(s, c.jobId)?.title}</option>)}</select></span>}</div></label><label><span>제목</span><input value={subject} onChange={(e) => setSubject(e.target.value)} /></label></div>
        <div className="variable-row"><span>변수 삽입</span>{VARS.map((item) => <button type="button" key={item} onClick={() => addVar(item)}>{item}</button>)}</div>
        <div className="format-toolbar"><button type="button" aria-label="굵게" onClick={() => document.execCommand('bold')}><Bold size={16} /></button><button type="button" aria-label="기울임" onClick={() => document.execCommand('italic')}><Italic size={16} /></button><button type="button" aria-label="밑줄" onClick={() => document.execCommand('underline')}><Underline size={16} /></button><i /><button type="button" aria-label="목록" onClick={() => document.execCommand('insertUnorderedList')}><List size={16} /></button><button type="button" aria-label="링크" onClick={() => toast('링크 삽입은 데모에서 지원하지 않아요.')}><Link2 size={16} /></button><button type="button" aria-label="첨부" onClick={() => toast('첨부 파일을 선택하는 화면은 데모에서 생략했어요.')}><Paperclip size={16} /></button></div>
        <div className="mail-content" ref={editRef} contentEditable suppressContentEditableWarning onInput={(e) => { setBody(e.currentTarget.innerText); setSaving('자동 저장됨 · 방금 전') }} />
        <div className="mail-foot"><span>{saving || '자동 저장됨 · 방금 전'}</span><div><Button variant="secondary" onClick={() => setPreview(true)}>미리보기</Button><Button variant="secondary" onClick={() => { set((d) => { const i = d.mailTpls.findIndex((t) => t.id === tplId); const nt = { id: i >= 0 ? tplId : uid('m'), name: tpl?.name ?? '새 템플릿', subject, body }; if (i >= 0) d.mailTpls[i] = nt; else d.mailTpls.push(nt) }); toast('템플릿으로 저장했어요.') }}>템플릿 저장</Button><Button variant="primary" disabled={!subject.trim() || !body.trim() || !cand} onClick={() => { const targets = bulk.length ? bulk : [cand!]; set((d) => { targets.forEach((tc) => { const c = candOf(d, tc.id)!; addActivity(c, '메일', `메일 발송: ${fillFor(tc, subject)}`); d.feed.unshift({ id: uid('f'), text: `${c.name}님에게 메일을 보냈어요: ${fillFor(tc, subject)}`, at: nowStamp(), to: '메일' }) }) }); toast(targets.length > 1 ? `${targets.length}명에게 메일을 보냈어요.` : `${cand?.name}님에게 메일을 보냈어요.`) }}><Send size={15} /> {bulk.length > 1 ? `${bulk.length}명에게 보내기` : '메일 보내기'}</Button></div></div>
      </section>}
      {view === '자동 발송 규칙' && <section className="mail-editor card" style={{ padding: 20 }}><div className="wizard-section-title split"><div><strong>자동 발송 규칙</strong><span>전형 단계를 옮길 때 조건에 맞으면 메일이 자동으로 예약돼요.</span></div><Button variant="secondary" onClick={() => set((d) => { d.mailRules.push({ id: uid('r'), from: '서류 평가', to: '면접', tpl: d.mailTpls[0]?.id ?? '', delay: 0, on: true }) })}><Plus size={14} /> 규칙 추가</Button></div>
        <div className="form-grid" style={{ gridTemplateColumns: '1.1fr 1.1fr 1.3fr 80px 60px 40px', alignItems: 'center', gap: 10 }}>{s.mailRules.map((r) => <div key={r.id} style={{ display: 'contents' }}><Select value={r.from} onChange={(v) => set((d) => { d.mailRules.find((x) => x.id === r.id)!.from = v })} options={STAGES} /><Select value={r.to} onChange={(v) => set((d) => { d.mailRules.find((x) => x.id === r.id)!.to = v })} options={[...STAGES, '불합격']} /><Select value={r.tpl} onChange={(v) => set((d) => { d.mailRules.find((x) => x.id === r.id)!.tpl = v })} options={s.mailTpls.map((t) => ({ value: t.id, label: t.name }))} /><input type="number" min={0} title="지연(시간)" value={r.delay} onChange={(e) => set((d) => { d.mailRules.find((x) => x.id === r.id)!.delay = +e.target.value })} /><button type="button" aria-label="사용" className={`toggle ${r.on ? 'on' : ''}`} onClick={() => set((d) => { const x = d.mailRules.find((y) => y.id === r.id)!; x.on = !x.on })}><span /></button><button type="button" className="trash-button" aria-label="삭제" onClick={() => set((d) => { d.mailRules = d.mailRules.filter((x) => x.id !== r.id) })}><Trash2 size={16} /></button></div>)}</div>
        <p className="page-subtitle" style={{ marginTop: 14 }}>입력란: 시작 단계 → 이동 단계 · 메일 템플릿 · 지연(시간) · 사용</p></section>}
      {view === '발송 내역' && <section className="mail-editor card" style={{ padding: 20 }}>{sent.length === 0 ? <Empty title="아직 발송된 메일이 없어요" /> : sent.map((f) => <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}><span>{f.text}</span><span style={{ color: 'var(--text-muted)' }}>{f.at}</span></div>)}</section>}
      {preview && <Modal title="미리보기" subtitle={`${cand?.name} · ${cand?.email}`} onClose={() => setPreview(false)} actions={<Button variant="primary" onClick={() => setPreview(false)}>닫기</Button>}><div style={{ fontWeight: 700 }}>{fill(subject)}</div><div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{fill(body)}</div></Modal>}
      <span hidden>{go.length}</span>
    </main>
  )
}

