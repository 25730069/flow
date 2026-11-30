import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Bold, BriefcaseBusiness, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronRight, CircleAlert, Copy, ExternalLink, GripVertical, Globe2, Italic, Link2, List, Monitor, MoreHorizontal, Paperclip, Plus, Send, Sparkles, Star, Trash2, Underline, X } from 'lucide-react'
import { Avatar, Badge, Button, Confirm, Empty, FilterMenu, Modal, Field, Segmented, Select } from './ui'
import { STAGES, TODAY, aiCopies, aiJd, addActivity, addDays, candOf, jobOf, mdw, nowStamp, uid, useApp, ymd, type EvalTemplate, type Job, type MailTpl } from './store'

function PageTitle({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return <div className="recruit-heading"><div><div className="greeting">{title}</div><div className="page-subtitle">{description}</div></div>{action}</div>
}

/* ───────── 공고 ───────── */
const wizardSteps = ['기본 정보', '직무 내용', '전형 설정', '게시']
const allSkills = ['API 설계', '협업', '문제 해결', '시스템 설계', '코드 품질', '커뮤니케이션', '사용자 경험', '데이터 분석', '고객 이해']
const GROUPS = ['엔지니어링', '디자인', '세일즈', '데이터', '피플']

export function JobWizard({ job, onClose }: { job?: Job; onClose: () => void }) {
  const { s, set, toast, user } = useApp()
  const [step, setStep] = useState(0)
  const [aiDraft, setAiDraft] = useState(false)
  const [copied, setCopied] = useState(false)
  const [f, setF] = useState<Job>(job ?? { id: uid('j'), title: '', team: '플랫폼팀', group: '엔지니어링', type: '정규직', owner: user, location: '서울 · 하이브리드', deadline: addDays(TODAY, 38), public: true, favorite: false, open: true, duties: [], skills: [], intro: '', stages: ['지원 접수', '서류 평가', '온라인 코딩 테스트', '테크 인터뷰', '피어 인터뷰', '컬처핏', '처우 협의', '최종 합격'] })
  const [dutyText, setDutyText] = useState('')
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const introRef = useRef<HTMLDivElement>(null)
  const toggleSkill = (k: string) => setF((x) => ({ ...x, skills: x.skills.includes(k) ? x.skills.filter((i) => i !== k) : [...x.skills, k] }))
  const dropStage = (target: number) => {
    if (dragIndex === null || dragIndex === target) return
    setF((x) => { const a = [...x.stages]; const [m] = a.splice(dragIndex, 1); a.splice(target, 0, m); return { ...x, stages: a } }); setDragIndex(null)
  }
  const checks = [f.title.trim().length >= 2 && !!f.deadline, f.duties.length >= 1, f.skills.length >= 1, f.stages.length >= 2]
  const canNext = step === 0 ? checks[0] : step === 1 ? checks[1] : true
  const slug = (f.title || 'job').toLowerCase().replace(/[^a-z0-9가-힣]+/g, '-')
  const save = (pub: boolean) => { set((d) => { d.jobs = d.jobs.filter((j) => j.id !== f.id); d.jobs.unshift({ ...f, intro: introRef.current?.innerText.trim() ? f.intro : f.intro, public: pub }); d.feed.unshift({ id: uid('f'), text: pub ? `공고 “${f.title}”를 게시했어요.` : `공고 “${f.title}”를 임시 저장했어요.`, at: nowStamp(), to: '공고' }) }); toast(pub ? '공고를 게시했어요.' : '임시 저장했어요.'); onClose() }
  return (
    <main className="main-content recruitment-page job-wizard-page">
      <button type="button" className="back-link" onClick={onClose}><ArrowLeft size={16} /> 공고 목록</button>
      <PageTitle title={job ? '공고 수정' : '공고 만들기'} description="지원자가 역할을 명확히 이해하고 평가까지 일관되게 이어지도록 작성하세요." />
      <div className="wizard-stepper card">{wizardSteps.map((item, index) => <button type="button" className={`${step === index ? 'active' : ''} ${step > index ? 'done' : ''}`} onClick={() => setStep(index)} key={item}><span>{step > index ? <Check size={14} /> : index + 1}</span><strong>{item}</strong>{index < wizardSteps.length - 1 && <i />}</button>)}</div>
      <section className="wizard-content card">
        {step === 0 && <div className="wizard-form">
          <div className="wizard-section-title"><strong>기본 정보</strong><span>지원자가 공고 목록에서 가장 먼저 확인하는 정보예요.</span></div>
          <div className="form-grid">
            <label className="span-two"><span>공고명 <em>*</em></span><input value={f.title} placeholder="예: 백엔드 엔지니어" onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
            <label><span>직군 <em>*</em></span><Select value={f.group} onChange={(v) => setF({ ...f, group: v })} options={GROUPS} /></label>
            <label><span>고용 형태 <em>*</em></span><Select value={f.type} onChange={(v) => setF({ ...f, type: v })} options={['정규직', '계약직', '인턴']} /></label>
            <label><span>근무지</span><input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></label>
            <label><span>담당자</span><Select value={f.owner} onChange={(v) => setF({ ...f, owner: v })} options={['김하린', '박다은', '한민재', '이준호']} /></label>
            <label><span>팀</span><Select value={f.team} onChange={(v) => setF({ ...f, team: v })} options={['플랫폼팀', '그로스팀', '영업1팀', '피플팀']} /></label>
            <label><span>마감일</span><div className="input-with-icon"><CalendarDays size={15} /><input type="date" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} /></div></label>
          </div>
        </div>}
        {step === 1 && <div className="wizard-form">
          <div className="wizard-section-title split"><div><strong>직무 내용</strong><span>팀과 직무 정보를 바탕으로 초안을 만들고 직접 확정하세요.</span></div><Button variant="primary" onClick={() => { const a = aiJd(f.title || '직무', f.team); setF({ ...f, intro: a.intro, duties: a.duties, skills: a.skills }); setAiDraft(true); toast('AI 초안을 채웠어요. 직접 확인하고 수정해 주세요.') }}><Sparkles size={14} /> AI 초안 만들기</Button></div>
          <div className="jd-editor">
            <div className="format-toolbar"><button type="button"><Bold size={16} /></button><button type="button"><Italic size={16} /></button><button type="button"><Underline size={16} /></button><i /><button type="button"><List size={16} /></button><button type="button"><Link2 size={16} /></button></div>
            <div className="jd-content" key={f.intro} contentEditable suppressContentEditableWarning ref={introRef} onBlur={(e) => setF({ ...f, intro: e.currentTarget.innerText.replace(/^AI 제안\s*/, '').replace(/^팀 소개\s*/, '').trim() })}>
              {aiDraft && <Badge tone="ai"><Sparkles size={11} /> AI 제안</Badge>}
              <strong>팀 소개</strong><p>{f.intro || `${f.team}에 대한 소개를 입력하세요.`}</p>
              <strong>이런 동료를 찾고 있어요</strong><p>복잡한 문제를 구조화하고 팀과 투명하게 소통하며 제품의 품질을 함께 높일 분을 기다립니다.</p>
            </div>
          </div>
          <div className="job-duty-section"><div><strong>입사 후 맡게 될 업무 <em>*</em></strong><span>3~5개를 입력해 주세요.</span></div>
            {f.duties.map((item, index) => <div className="duty-row" key={item + index}><GripVertical size={15} /><span>{item}</span><button type="button" aria-label="삭제" onClick={() => setF({ ...f, duties: f.duties.filter((_, i) => i !== index) })}><X size={14} /></button><Badge>{index + 1}</Badge></div>)}
            <div className="duty-row" style={{ background: 'white' }}><input style={{ flex: 1, border: 0, outline: 0, font: 'inherit' }} placeholder="업무를 입력하고 Enter" value={dutyText} onChange={(e) => setDutyText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && dutyText.trim()) { setF({ ...f, duties: [...f.duties, dutyText.trim()] }); setDutyText('') } }} /></div>
            <button type="button" className="add-duty" onClick={() => { if (dutyText.trim()) { setF({ ...f, duties: [...f.duties, dutyText.trim()] }); setDutyText('') } }}><Plus size={14} /> 업무 추가</button>
            <div className="comparison-notice"><Link2 size={15} /><span><strong>입사 후 연결</strong>이 내용은 입사 후 첫 업무와 비교하는 기준이 됩니다.</span></div></div>
          <div className="capability-select"><div><strong>평가할 역량</strong><span>서류 요약과 면접 평가 항목의 기준이 됩니다.</span></div><div>{allSkills.map((k) => <button type="button" className={f.skills.includes(k) ? 'selected' : ''} onClick={() => toggleSkill(k)} key={k}>{f.skills.includes(k) && <Check size={13} />}{k}</button>)}</div></div>
        </div>}
        {step === 2 && <div className="wizard-form">
          <div className="wizard-section-title"><strong>전형 설정</strong><span>카드를 끌어 순서를 바꾸고 단계별 평가 방식을 정하세요.</span></div>
          <div className="stage-builder">{f.stages.map((stage, index) => <article draggable onDragStart={() => setDragIndex(index)} onDragOver={(e) => e.preventDefault()} onDrop={() => dropStage(index)} className="stage-builder-card" key={stage}><GripVertical size={17} /><span className="stage-index">{index + 1}</span><strong>{stage}</strong>
            <label><span>평가 템플릿</span><Select value={s.templates.find((t) => stage.includes('인터뷰') ? t.name.includes(f.title) : false)?.id ?? ''} onChange={() => toast('평가 템플릿을 연결했어요.')} placeholder="템플릿 없음" options={s.templates.map((t) => ({ value: t.id, label: t.name }))} /></label>
            <label><span>평가자</span><button type="button">{stage.includes('인터뷰') ? <><Avatar name="이준호" tone="blue" /> 이준호 외 1명</> : '담당자 지정'} <ChevronDown size={13} /></button></label>
            <button type="button" className="more-button" aria-label="단계 삭제" onClick={() => setF({ ...f, stages: f.stages.filter((x) => x !== stage) })}><Trash2 size={16} /></button></article>)}</div>
          <div className="x-pill-btns" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{STAGES.filter((x) => !f.stages.includes(x)).map((x) => <button type="button" className="add-stage" key={x} onClick={() => setF({ ...f, stages: [...f.stages, x] })}><Plus size={15} /> {x}</button>)}</div>
        </div>}
        {step === 3 && <div className="wizard-form publish-step">
          <div className="wizard-section-title"><strong>게시 설정</strong><span>공개 범위와 외부 공유 링크를 확인하세요.</span></div>
          <div className="publish-grid">
            <div className="publish-settings">
              <div className="publish-toggle"><div className="publish-icon"><Monitor size={18} /></div><span><strong>채용 사이트 공개</strong><small>{s.site.url}에 공고를 표시합니다.</small></span><button type="button" className={`toggle ${f.public ? 'on' : ''}`} onClick={() => setF({ ...f, public: !f.public })}><span /></button></div>
              <div className="share-link"><label>외부 채용 플랫폼용 공고 링크</label><div><Link2 size={15} /><span>{s.site.url}/jobs/{slug}</span><Button variant="secondary" onClick={() => { navigator.clipboard?.writeText(`https://${s.site.url}/jobs/${slug}`); setCopied(true) }}>{copied ? <><Check size={14} /> 복사됨</> : <><Copy size={14} /> 링크 복사</>}</Button></div></div>
              <div className="publish-checklist"><strong>게시 전 확인</strong>{[[checks[0], '기본 정보 입력 완료'], [checks[1], `입사 후 맡게 될 업무 ${f.duties.length}개`], [checks[2], `평가할 역량 ${f.skills.length}개`], [checks[3], `전형 단계 ${f.stages.length}개 설정`]].map(([ok, label]) => <span key={label as string} style={{ color: ok ? undefined : 'var(--danger)' }}><CheckCircle2 size={15} />{label as string}</span>)}</div>
            </div>
            <div className="job-preview"><div className="browser-bar"><span /><span /><span /><div>{s.site.url}</div></div><div className="job-preview-body"><Badge>{f.group.toUpperCase()}</Badge><strong>{f.title || '공고명'}</strong><span>{f.team} · {f.type} · {f.location}</span><p>{f.intro}</p><div><strong>입사 후 맡게 될 업무</strong><ul>{f.duties.slice(0, 3).map((d) => <li key={d}>{d}</li>)}</ul></div><button type="button">지원하기</button></div></div>
          </div>
        </div>}
        <div className="wizard-actions"><Button variant="ghost" onClick={() => save(false)} disabled={!f.title.trim()}>임시 저장 후 나가기</Button><div>{step > 0 && <Button variant="secondary" onClick={() => setStep(step - 1)}>이전</Button>}{step < 3 ? <Button variant="primary" disabled={!canNext} onClick={() => setStep(step + 1)}>다음 단계 <ArrowRight size={14} /></Button> : <Button variant="primary" disabled={!checks.every(Boolean)} onClick={() => save(f.public)}>{f.public ? '공고 게시하기' : '비공개로 저장'}</Button>}</div></div>
      </section>
    </main>
  )
}

const JOB_STAGE_LABELS: [string, string][] = [['접수', '지원 접수'], ['서류평가', '서류 평가'], ['테크 인터뷰', '테크 인터뷰'], ['컬처핏', '컬처핏'], ['처우 협의', '처우 협의'], ['최종 합격', '최종 합격']]

export function JobsPage() {
  const { s, set, toast, go, route } = useApp()
  const [tab, setTab] = useState('전체')
  const [wiz, setWiz] = useState<null | 'new' | Job>(null)
  const [del, setDel] = useState<Job | null>(null)
  const [owner, setOwner] = useState('')
  const [group, setGroup] = useState('')
  const [type, setType] = useState('')
  const [menu, setMenu] = useState<string | null>(null)
  useEffect(() => { if (route.params.new) { setWiz('new'); go('공고') } }, [route.params.new, go])
  useEffect(() => { const h = () => setMenu(null); document.addEventListener('click', h); return () => document.removeEventListener('click', h) }, [])
  if (wiz) return <JobWizard job={wiz === 'new' ? undefined : wiz} onClose={() => setWiz(null)} />
  const rows = s.jobs.filter((j) => (tab === '전체' || (tab === '공개') === j.public) && (!owner || j.owner === owner) && (!group || j.group === group) && (!type || j.type === type))
  const countsOf = (j: Job) => { const cs = s.cands.filter((c) => c.jobId === j.id && !c.deleted); return [...JOB_STAGE_LABELS.map(([l, st]) => ({ label: l, value: cs.filter((c) => c.status === 'active' && c.stage === st).length })), { label: '탈락', value: cs.filter((c) => c.status !== 'active' && c.result !== '합격').length }] }
  return (
    <main className="main-content recruitment-page">
      <PageTitle title="채용 공고" description="공고별 지원 현황과 전형 흐름을 관리하세요." action={<Button variant="primary" onClick={() => setWiz('new')}><Plus size={16} /> 공고 만들기</Button>} />
      <div className="recruit-toolbar">
        <Segmented values={['전체', '공개', '비공개']} selected={tab} onChange={setTab} />
        <div className="toolbar-filters"><FilterMenu label="담당자" value={owner} onChange={setOwner} options={[...new Set(s.jobs.map((j) => j.owner))]} /><FilterMenu label="직군" value={group} onChange={setGroup} options={[...new Set(s.jobs.map((j) => j.group))]} /><FilterMenu label="고용 형태" value={type} onChange={setType} options={['정규직', '계약직', '인턴']} /></div>
        <div className="job-counts"><span>진행 <strong>{s.jobs.filter((j) => j.open).length}</strong></span><i /><span>종료 <strong>{s.jobs.filter((j) => !j.open).length}</strong></span></div>
      </div>
      <div className="job-list">
        {rows.length === 0 && <div className="card"><Empty title="조건에 맞는 공고가 없어요" /></div>}
        {rows.map((job) => { const st = countsOf(job); return (
          <article className="job-card card" key={job.id} style={job.open ? undefined : { opacity: .65 }}>
            <div className="job-card-head">
              <button type="button" aria-label="즐겨찾기" className={`star-button ${job.favorite ? 'selected' : ''}`} onClick={() => set((d) => { jobOf(d, job.id)!.favorite = !job.favorite })}><Star size={18} fill="currentColor" /></button>
              <div className="job-title-wrap"><div className="job-title">{job.title}{!job.open && <Badge>마감</Badge>}</div><div className="job-meta">{job.team}<span />{job.type}<span />담당 {job.owner}<span />마감 {ymd(job.deadline)}</div></div>
              <div className="visibility-wrap"><span>{job.public ? '공개' : '비공개'}</span><button type="button" aria-label="공개 전환" className={`toggle ${job.public ? 'on' : ''}`} onClick={() => { set((d) => { jobOf(d, job.id)!.public = !job.public }); toast(job.public ? '비공개로 전환했어요.' : '공고를 공개했어요.') }}><span /></button></div>
              <div className="tf-menu-wrap" onClick={(e) => e.stopPropagation()}><button type="button" className="more-button" aria-label="더보기" onClick={() => setMenu(menu === job.id ? null : job.id)}><MoreHorizontal size={19} /></button>
                {menu === job.id && <div className="tf-menu">{[['수정', () => setWiz(job)], ['복제', () => { set((d) => { d.jobs.unshift({ ...structuredClone(job), id: uid('j'), title: job.title + ' (복사)', public: false, favorite: false }) }); toast('공고를 복제했어요.') }], [job.open ? '마감' : '다시 열기', () => { set((d) => { const x = jobOf(d, job.id)!; x.open = !x.open; if (!x.open) x.public = false }); toast(job.open ? '공고를 마감했어요.' : '공고를 다시 열었어요.') }], ['삭제', () => setDel(job)]].map(([l, fn]) => <button type="button" key={l as string} className={l === '삭제' ? 'danger' : ''} onClick={() => { setMenu(null); (fn as () => void)() }}>{l as string}</button>)}</div>}</div>
            </div>
            <div className="stage-flow">{st.map((stage, index) => <div className="stage-stat" key={stage.label}><span>{stage.label}</span><strong>{stage.value}</strong>{index < st.length - 1 && <ChevronRight size={15} />}</div>)}</div>
            <div className="job-card-foot"><span>지원자 총 <strong>{st.reduce((a, x) => a + x.value, 0)}명</strong></span><button type="button" onClick={() => go('지원자', { job: job.id })}>지원자 보기 <ChevronRight size={14} /></button></div>
          </article>) })}
      </div>
      {del && <Confirm tone="danger" title="공고를 삭제할까요?" text="삭제해도 지원자 기록은 유지돼요." confirmLabel="삭제" onClose={() => setDel(null)} onConfirm={() => { set((d) => { d.jobs = d.jobs.filter((j) => j.id !== del.id) }); toast('공고를 삭제했어요.') }} />}
    </main>
  )
}

/* ───────── 평가 템플릿 ───────── */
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
      <PageTitle title="평가 템플릿" description="직무별 평가 기준을 일관되게 설계하세요." action={<Button variant="primary" disabled={!dirty} onClick={() => { set((d) => { d.templates[d.templates.findIndex((t) => t.id === draft!.id)] = draft! }); toast('변경사항을 저장했어요.') }}>변경사항 저장</Button>} />
      <div className="editor-layout">
        <aside className="template-list card">
          <div className="template-list-head"><strong>직무 템플릿</strong><button type="button" aria-label="새 템플릿" onClick={() => { const t: EvalTemplate = { id: uid('t'), name: '새 템플릿', used: false, items: [{ id: uid('i'), name: '평가 항목', desc: '' }] }; set((d) => { d.templates.push(t) }); setSel(t.id) }}><Plus size={16} /></button></div>
          {s.templates.map((t) => <button type="button" key={t.id} className={sel === t.id ? 'selected' : ''} onClick={() => setSel(t.id)}><BriefcaseBusiness size={16} /><span><strong>{t.name}</strong><small>항목 {t.items.length}개{t.used ? ' · 사용 중' : ''}</small></span><ChevronRight size={15} /></button>)}
        </aside>
        {draft && cur ? <section className="template-editor card">
          <div className="template-title"><div><Badge tone="indigo">직무 평가</Badge><input value={draft.name} style={{ border: 0, outline: 0, font: 'inherit', fontWeight: 700, fontSize: 16, display: 'block', width: '100%' }} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /><span>각 항목은 1–5점 척도로 평가됩니다.</span></div>
            <div style={{ display: 'flex', gap: 8 }}><Button variant="secondary" onClick={() => { const t = { ...structuredClone(cur), id: uid('t'), name: cur.name + ' (복사)', used: false }; set((d) => { d.templates.push(t) }); setSel(t.id); toast('복제했어요.') }}>복제</Button><Button variant="secondary" onClick={() => setDel(true)}>삭제</Button><Button variant="secondary" onClick={() => setDraft({ ...draft, items: [...draft.items, { id: uid('i'), name: '', desc: '' }] })}><Plus size={15} /> 평가 항목</Button></div></div>
          <div className="evaluation-items">{draft.items.map((item, index) => <div className="evaluation-item" key={item.id}><GripVertical size={17} /><div className="evaluation-copy"><input value={item.name} placeholder="항목 이름" onChange={(e) => setDraft({ ...draft, items: draft.items.map((x) => x.id === item.id ? { ...x, name: e.target.value } : x) })} /><textarea value={item.desc} placeholder="평가 가이드" onChange={(e) => setDraft({ ...draft, items: draft.items.map((x) => x.id === item.id ? { ...x, desc: e.target.value } : x) })} /></div><div className="scale-preview"><small>평가 척도</small><div>{[1, 2, 3, 4, 5].map((n) => <span key={n}>{n}</span>)}</div></div><button type="button" aria-label="항목 삭제" className="trash-button" disabled={draft.items.length <= 1} onClick={() => setDraft({ ...draft, items: draft.items.filter((_, i) => i !== index) })}><Trash2 size={16} /></button></div>)}</div>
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
  const [cid, setCid] = useState(route.params.cand ?? 'c-kimseoyun')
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
  const fill = (t: string) => t.replaceAll('#후보자', cand?.name ?? '').replaceAll('#회사', 'TALENT FLOW').replaceAll('#채용공고', job?.title ?? '').replaceAll('#전형단계', cand?.stage ?? '')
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
        <div className="mail-fields"><label><span>받는 사람</span><div><span className="recipient-chip" style={{ position: 'relative' }}>{cand?.name} &lt;{cand?.email}&gt; <ChevronDown size={13} /><select value={cid} onChange={(e) => setCid(e.target.value)} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}>{cands.map((c) => <option key={c.id} value={c.id}>{c.name} · {jobOf(s, c.jobId)?.title}</option>)}</select></span></div></label><label><span>제목</span><input value={subject} onChange={(e) => setSubject(e.target.value)} /></label></div>
        <div className="variable-row"><span>변수 삽입</span>{VARS.map((item) => <button type="button" key={item} onClick={() => addVar(item)}>{item}</button>)}</div>
        <div className="format-toolbar"><button type="button" aria-label="굵게" onClick={() => document.execCommand('bold')}><Bold size={16} /></button><button type="button" aria-label="기울임" onClick={() => document.execCommand('italic')}><Italic size={16} /></button><button type="button" aria-label="밑줄" onClick={() => document.execCommand('underline')}><Underline size={16} /></button><i /><button type="button" aria-label="목록" onClick={() => document.execCommand('insertUnorderedList')}><List size={16} /></button><button type="button" aria-label="링크" onClick={() => toast('링크 삽입은 데모에서 지원하지 않아요.')}><Link2 size={16} /></button><button type="button" aria-label="첨부" onClick={() => toast('첨부 파일을 선택하는 화면은 데모에서 생략했어요.')}><Paperclip size={16} /></button></div>
        <div className="mail-content" ref={editRef} contentEditable suppressContentEditableWarning onInput={(e) => { setBody(e.currentTarget.innerText); setSaving('자동 저장됨 · 방금 전') }} />
        <div className="mail-foot"><span>{saving || '자동 저장됨 · 방금 전'}</span><div><Button variant="secondary" onClick={() => setPreview(true)}>미리보기</Button><Button variant="secondary" onClick={() => { set((d) => { const i = d.mailTpls.findIndex((t) => t.id === tplId); const nt = { id: i >= 0 ? tplId : uid('m'), name: tpl?.name ?? '새 템플릿', subject, body }; if (i >= 0) d.mailTpls[i] = nt; else d.mailTpls.push(nt) }); toast('템플릿으로 저장했어요.') }}>템플릿 저장</Button><Button variant="primary" disabled={!subject.trim() || !body.trim() || !cand} onClick={() => { set((d) => { const c = candOf(d, cand!.id)!; addActivity(c, '메일', `메일 발송: ${fill(subject)}`); d.feed.unshift({ id: uid('f'), text: `${c.name}님에게 메일을 보냈어요: ${fill(subject)}`, at: nowStamp(), to: '메일' }) }); toast(`${cand?.name}님에게 메일을 보냈어요.`) }}><Send size={15} /> 메일 보내기</Button></div></div>
      </section>}
      {view === '자동 발송 규칙' && <section className="mail-editor card" style={{ padding: 20 }}><div className="wizard-section-title split"><div><strong>자동 발송 규칙</strong><span>전형 단계를 옮길 때 조건에 맞으면 메일이 자동으로 예약돼요.</span></div><Button variant="secondary" onClick={() => set((d) => { d.mailRules.push({ id: uid('r'), from: '서류 평가', to: '온라인 코딩 테스트', tpl: d.mailTpls[0]?.id ?? '', delay: 0, on: true }) })}><Plus size={14} /> 규칙 추가</Button></div>
        <div className="form-grid" style={{ gridTemplateColumns: '1.1fr 1.1fr 1.3fr 80px 60px 40px', alignItems: 'center', gap: 10 }}>{s.mailRules.map((r) => <div key={r.id} style={{ display: 'contents' }}><Select value={r.from} onChange={(v) => set((d) => { d.mailRules.find((x) => x.id === r.id)!.from = v })} options={STAGES} /><Select value={r.to} onChange={(v) => set((d) => { d.mailRules.find((x) => x.id === r.id)!.to = v })} options={[...STAGES, '불합격']} /><Select value={r.tpl} onChange={(v) => set((d) => { d.mailRules.find((x) => x.id === r.id)!.tpl = v })} options={s.mailTpls.map((t) => ({ value: t.id, label: t.name }))} /><input type="number" min={0} title="지연(시간)" value={r.delay} onChange={(e) => set((d) => { d.mailRules.find((x) => x.id === r.id)!.delay = +e.target.value })} /><button type="button" aria-label="사용" className={`toggle ${r.on ? 'on' : ''}`} onClick={() => set((d) => { const x = d.mailRules.find((y) => y.id === r.id)!; x.on = !x.on })}><span /></button><button type="button" className="trash-button" aria-label="삭제" onClick={() => set((d) => { d.mailRules = d.mailRules.filter((x) => x.id !== r.id) })}><Trash2 size={16} /></button></div>)}</div>
        <p className="page-subtitle" style={{ marginTop: 14 }}>입력란: 시작 단계 → 이동 단계 · 메일 템플릿 · 지연(시간) · 사용</p></section>}
      {view === '발송 내역' && <section className="mail-editor card" style={{ padding: 20 }}>{sent.length === 0 ? <Empty title="아직 발송된 메일이 없어요" /> : sent.map((f) => <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}><span>{f.text}</span><span style={{ color: 'var(--text-muted)' }}>{f.at}</span></div>)}</section>}
      {preview && <Modal title="미리보기" subtitle={`${cand?.name} · ${cand?.email}`} onClose={() => setPreview(false)} actions={<Button variant="primary" onClick={() => setPreview(false)}>닫기</Button>}><div style={{ fontWeight: 700 }}>{fill(subject)}</div><div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{fill(body)}</div></Modal>}
      <span hidden>{go.length}</span>
    </main>
  )
}

/* ───────── 채용 사이트 ───────── */
export function SitePage() {
  const { s, set, toast } = useApp()
  const site = s.site
  const [device, setDevice] = useState('데스크톱')
  const [intro, setIntro] = useState(site.intro)
  const [url, setUrl] = useState(site.url)
  const [apply, setApply] = useState<Job | null>(null)
  const [form, setForm] = useState({ name: '', email: '', why: '' })
  const copies = site.copies
  const open = s.jobs.filter((j) => j.open && j.public)
  const saveIntro = () => { if (intro !== site.intro) { set((d) => { d.site.intro = intro }); toast('회사 소개를 저장했어요.') } }
  return (
    <main className="main-content recruitment-page careers-page">
      <PageTitle title="채용 사이트" description="우리 팀의 매력과 열린 포지션을 지원자에게 보여주세요." action={<Button variant="primary" onClick={() => { navigator.clipboard?.writeText(`https://${site.url}`); toast(`https://${site.url} 주소를 복사했어요. (데모 사이트는 아래 미리보기예요)`) }}><ExternalLink size={15} /> 사이트 열기</Button>} />
      <div className="site-toolbar card"><div className="url-field"><Globe2 size={16} /><span>https://</span><input value={url} onChange={(e) => setUrl(e.target.value)} onBlur={() => { if (url.trim() && url !== site.url) { set((d) => { d.site.url = url.trim() }); toast('주소를 변경했어요.') } }} /></div><div className="visibility-wrap"><span>{site.published ? '사이트 공개' : '비공개'}</span><button type="button" aria-label="사이트 공개" className={`toggle ${site.published ? 'on' : ''}`} onClick={() => { set((d) => { d.site.published = !d.site.published }); toast(site.published ? '사이트를 비공개로 전환했어요.' : '사이트를 공개했어요.') }}><span /></button></div><Segmented values={['데스크톱', '모바일']} selected={device} onChange={setDevice} /></div>
      <div className="site-builder">
        <aside className="site-settings card">
          <div className="settings-title"><strong>첫 화면 문구</strong><span>회사의 방향과 팀 문화를 알려주세요.</span></div>
          <label><span>회사 소개</span><textarea value={intro} onChange={(e) => setIntro(e.target.value)} onBlur={saveIntro} /></label>
          <div className="ai-copy-head"><Badge tone="ai"><Sparkles size={12} /> AI 문구 제안</Badge><button type="button" onClick={() => { const c = aiCopies(intro); set((d) => { d.site.copies = c.slice(0, 3); d.site.copyIdx = 0 }); toast('새 문구를 제안했어요.') }}>다시 제안</button></div>
          <div className="copy-options">{copies.map((copy, index) => <button type="button" key={copy} className={site.copyIdx === index ? 'selected' : ''} onClick={() => set((d) => { d.site.copyIdx = index })}><span className="radio-dot" /><strong>{copy}</strong><small>회사 소개를 바탕으로 제안됨</small></button>)}</div>
          <div className="ai-principle"><CircleAlert size={14} /> AI 제안은 담당자가 선택하고 수정한 뒤에만 사이트에 반영돼요.</div>
        </aside>
        <section className={`site-preview card ${device === '모바일' ? 'mobile-preview' : ''}`}>
          <div className="browser-bar"><span /><span /><span /><div>{site.url}</div></div>
          {!site.published ? <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>사이트가 비공개 상태예요. 상단 토글로 공개해 주세요.</div> : <>
            <div className="career-hero"><div className="career-nav"><strong>OUR TEAM</strong><span>팀 소개　문화　채용 공고</span><button type="button" onClick={() => document.getElementById('open-jobs')?.scrollIntoView({ behavior: 'smooth' })}>열린 포지션</button></div><div className="career-hero-copy"><Badge>WE’RE HIRING</Badge><strong>{copies[site.copyIdx]}</strong><p>{site.intro}</p><button type="button" onClick={() => document.getElementById('open-jobs')?.scrollIntoView({ behavior: 'smooth' })}>열린 포지션 보기 <ChevronRight size={15} /></button></div><div className="hero-art"><span /><span /><span /></div></div>
            <div id="open-jobs" style={{ padding: '22px 26px', background: 'white' }}><div style={{ fontWeight: 700, marginBottom: 12 }}>열린 포지션 {open.length}</div><div style={{ display: 'grid', gap: 8 }}>{open.map((j) => <div key={j.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px' }}><span><strong>{j.title}</strong><br /><small style={{ color: 'var(--text-muted)' }}>{j.team} · {j.type} · {j.location}</small></span><Button variant="primary" onClick={() => { setApply(j); setForm({ name: '', email: '', why: '' }) }}>지원하기</Button></div>)}</div></div></>}
        </section>
      </div>
      {apply && <Modal title={`${apply.title} 지원`} subtitle="지원서는 지원자 목록의 ‘지원 접수’로 들어가요" onClose={() => setApply(null)}
        actions={<><Button variant="secondary" onClick={() => setApply(null)}>취소</Button><Button variant="primary" disabled={!form.name || !/\S+@\S+/.test(form.email)} onClick={() => {
          set((d) => { const id = uid('c-'); d.cands.unshift({ id, name: form.name, jobId: apply.id, stage: '지원 접수', status: 'active', email: form.email, evaluators: [], evals: [], seedScore: null, evalDone: 0, memo: 0, appliedAt: TODAY, evidence: [], guided: apply.duties[0], activity: [{ at: nowStamp(), type: '지원', text: `${apply.title} 공고에 지원했어요.` }], resumeFile: `${form.name}_이력서.pdf`, answers: [{ q: '지원 동기가 무엇인가요?', a: form.why || '(미작성)' }], portfolio: 'https://example.com', poolTags: [], recontact: '', poolNote: '' }); d.feed.unshift({ id: uid('f'), text: `${form.name}님이 ${apply.title} 공고에 지원했어요.`, at: nowStamp(), to: '지원자' }) })
          toast('지원서를 제출했어요. 지원자 목록에서 확인해 보세요.'); setApply(null)
        }}>제출</Button></>}>
        <Field label="이름" required><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="이메일" required><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@email.com" /></Field>
        <Field label="지원 동기"><textarea value={form.why} onChange={(e) => setForm({ ...form, why: e.target.value })} /></Field>
      </Modal>}
    </main>
  )
}

