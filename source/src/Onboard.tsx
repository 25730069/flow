import { useState } from 'react'
import logoIcon from './assets/logo-symbol.svg'
import { ArrowRight, BriefcaseBusiness, CalendarDays, Check, CheckCircle2, CircleAlert, ClipboardCheck, Clock3, FileCheck2, FileText, Laptop, Link2, Mail, MessageSquareText, Plus, ShieldCheck, Sparkles, Target, Trash2, UserCheck, UserPlus, Users, ChevronRight, PenLine } from 'lucide-react'
import { Avatar, Badge, Button, Drawer, Empty, Field, Modal, MoreMenu, Select, Toggle, toneOf } from './ui'
import { TODAY, addActivity, addDays, addRec, candOf, diffDays, genFirstTasks, jobOf, joinerPhase, joinerProgress, md, memberOf, nowStamp, uid, useApp, ymd, type FirstTask, type Joiner } from './store'
import { TEAM_BUDDY, TEAM_LEAD } from './actions'

const useJoiner = () => {
  const { s, route } = useApp()
  const list = s.joiners
  const j = list.find((x) => x.id === route.params.id) ?? list.find((x) => !x.completed) ?? list[0]
  return { j, list }
}
function JoinerPicker({ page }: { page: string }) {
  const { go } = useApp()
  const { j, list } = useJoiner()
  return <div style={{ minWidth: 200 }}><Select value={j?.id ?? ''} onChange={(v) => go(page, { id: v })} options={list.map((x) => ({ value: x.id, label: `${x.name} · ${x.role}` }))} /></div>
}
function PageHeading({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return <div className="onboarding-heading"><div><div className="greeting">{title}</div><div className="page-subtitle">{description}</div></div>{action}</div>
}
const dayLabel = (j: Joiner) => j.start > TODAY ? `D-${diffDays(j.start, TODAY)}` : `D+${diffDays(TODAY, j.start)}`
const stTone = (st: string) => st === '완료' ? 'neutral' : st === '진행 중' ? 'indigo' : 'warning'

/* ───────── 입사자 ───────── */
function AddJoinerModal({ onClose }: { onClose: () => void }) {
  const { s, set, toast, go } = useApp()
  const [f, setF] = useState({ name: '', role: '', team: '플랫폼팀', start: addDays(TODAY, 14), tpl: s.obTpls[0].id })
  return (
    <Modal title="입사자 직접 추가" subtitle="오퍼 수락 없이 등록하는 경우 (예: 경력 이동·계약 전환)" onClose={onClose}
      actions={<><Button onClick={onClose}>취소</Button><Button variant="primary" disabled={!f.name || !f.role} onClick={() => {
        const tpl = s.obTpls.find((t) => t.id === f.tpl)!; const id = uid('jn')
        set((d) => { d.joiners.unshift({ id, name: f.name, role: f.role, team: f.team, manager: TEAM_LEAD[f.team] ?? '김하린', buddy: TEAM_BUDDY[f.team] ?? '박다은', start: f.start, completed: false, checklist: tpl.items.map((it, i) => ({ id: uid('ck'), task: it.task, kind: it.kind, status: i === 0 ? '진행 중' : '대기', request: md(addDays(f.start, -10)), due: md(addDays(f.start, Math.max(it.offset, 3))), owner: it.owner === '입사자' ? f.name : it.owner })), docs: Object.fromEntries(d.docSettings.filter((x) => x.required).map((x) => [x.name, false])), infoRequested: false, consent: false, tpl: tpl.name, generated: false }); d.feed.unshift({ id: uid('f'), text: `${f.name}님을 입사자로 등록했어요.`, at: nowStamp(), to: '입사자' }) })
        toast('입사자를 추가했어요.'); onClose(); go('입사자', { id })
      }}>추가</Button></>}>
      <div className="grid-two"><Field label="이름" required><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field><Field label="직무" required><input value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} /></Field>
        <Field label="팀"><Select value={f.team} onChange={(v) => setF({ ...f, team: v })} options={['플랫폼팀', '그로스팀', '영업1팀', '피플팀']} /></Field><Field label="입사일"><input type="date" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></Field>
        <Field label="온보딩 템플릿" span><Select value={f.tpl} onChange={(v) => setF({ ...f, tpl: v })} options={s.obTpls.map((t) => ({ value: t.id, label: t.name }))} /></Field></div>
    </Modal>
  )
}

export function JoinersPage() {
  const { s, set, toast, go, can, route } = useApp()
  const target = s.joiners.find((x) => x.id === route.params.id)
  const first = s.joiners.find((x) => joinerPhase(x) === '온보딩 중') ?? s.joiners[0]
  const [tab, setTab] = useState(joinerPhase(target ?? first))
  const [selId, setSelId] = useState((target ?? first)?.id ?? '')
  const [add, setAdd] = useState(false)
  const rows = s.joiners.filter((j) => joinerPhase(j) === tab)
  const cur = s.joiners.find((j) => j.id === selId && joinerPhase(j) === tab) ?? rows[0]
  const upd = (j: Joiner, fn: (x: Joiner) => void) => set((d) => { const x = d.joiners.find((y) => y.id === j.id); if (x) fn(x) })
  const next = { 대기: '진행 중', '진행 중': '완료', 완료: '대기' } as const
  const cand = cur?.candId ? candOf(s, cur.candId) : undefined
  const missing = cur ? Object.entries(cur.docs).filter(([, ok]) => !ok).map(([n]) => n) : []
  const [done, total] = cur ? joinerProgress(cur) : [0, 0]
  return (
    <main className="main-content onboarding-page">
      <PageHeading title="입사자" description="입사 전 준비부터 90일 온보딩까지 한 흐름으로 관리하세요." action={<Button variant="primary" onClick={() => setAdd(true)}><Plus size={16} /> 입사자 추가</Button>} />
      <div className="onboarding-tabs">{['입사 전', '온보딩 중', '완료'].map((item) => <button type="button" className={tab === item ? 'active' : ''} onClick={() => setTab(item)} key={item}>{item}{item === '온보딩 중' && <span>D+1~90</span>}<span style={{ marginLeft: 4 }}>{s.joiners.filter((j) => joinerPhase(j) === item).length}</span></button>)}</div>
      <div className="joiner-layout">
        <section className="joiner-list card">
          <div className="joiner-list-head"><span>입사자</span><span>팀 / 입사일</span><span>D+일수</span><span>진행률</span><span>상태</span><span>담당 팀장</span></div>
          {rows.length === 0 && <Empty title="해당 단계의 입사자가 없어요" />}
          {rows.map((person) => { const [d, t] = joinerProgress(person); return <button type="button" className={`joiner-row ${cur?.id === person.id ? 'selected' : ''}`} onClick={() => setSelId(person.id)} key={person.id}>
            <span className="joiner-person"><Avatar name={person.name} tone={toneOf(person.name)} /><span><strong>{person.name}</strong><small>{person.role}</small></span></span>
            <span><strong>{person.team}</strong><small>{ymd(person.start)}</small></span><span className="day-badge">{dayLabel(person)}</span>
            <span className="joiner-progress"><span><i style={{ width: `${t ? (d / t) * 100 : 0}%` }} /></span><small>{d}/{t}</small></span>
            <Badge tone={person.completed ? 'neutral' : d > 0 ? 'indigo' : 'warning'}>{person.completed ? '완료' : d > 0 ? '진행 중' : '대기'}</Badge>
            <span className="manager-cell"><Avatar name={person.manager} tone="blue" />{person.manager}</span>
          </button> })}
        </section>
        {cur && <aside className="joiner-detail card">
          <div className="joiner-detail-head"><Avatar name={cur.name} tone={toneOf(cur.name)} /><div><strong>{cur.name}</strong><span>{cur.role} · {cur.team}</span></div><MoreMenu items={[{ label: '역량 프로필 보기', onClick: () => go('프로필', { name: cur.name }) }, { label: '첫 업무 추천', onClick: () => go('첫 업무 추천', { id: cur.id }) }, { label: '채용 약속 대조', onClick: () => go('채용 약속 대조', { id: cur.id }) }, { label: '체크리스트 항목 추가', onClick: () => { upd(cur, (x) => x.checklist.push({ id: uid('ck'), task: '새 항목', kind: 'admin', status: '대기', request: md(TODAY), due: md(addDays(TODAY, 7)), owner: x.manager })); toast('항목을 추가했어요.') } }]} /></div>
          <div className="joiner-summary">
            <div><CalendarDays size={16} /><span>입사일<strong>{ymd(cur.start)}</strong></span></div>
            <div><Clock3 size={16} /><span>온보딩 경과<strong>{dayLabel(cur)} / D+90</strong></span></div>
            <div><UserCheck size={16} /><span>담당 팀장<strong>{cur.manager}</strong></span></div>
          </div>
          <div className="request-info"><div><strong>요청 정보</strong><Badge tone={missing.length ? 'warning' : 'indigo'}>{missing.length ? `확인 ${missing.length}건` : '모두 제출'}</Badge></div><p>{missing.length ? `${missing.join(', ')} 제출이 필요해요.` : '필요한 서류를 모두 제출했어요.'}{cur.infoRequested && missing.length > 0 && ' (요청 발송됨)'}</p>
            <Button variant="secondary" disabled={!missing.length} onClick={() => { upd(cur, (x) => { x.infoRequested = true }); set((d) => { d.feed.unshift({ id: uid('f'), text: `${cur.name}님에게 서류 제출을 요청했어요.`, at: nowStamp(), to: '입사 전 준비' }) }); toast('입력 요청을 보냈어요.') }}>{cur.infoRequested ? '다시 요청 보내기' : '입력 요청 보내기'}</Button></div>
          <div className="detail-checklist-title"><strong>온보딩 체크리스트</strong><span>{done} / {total} 완료</span></div>
          <div className="detail-checklist">
            <div className="detail-checklist-head"><span>할 일</span><span>상태</span><span>요청 / 마감</span><span>담당자</span></div>
            {cur.checklist.map((item) => <div className="detail-checklist-row" key={item.id}><span>{item.task}{item.kind === 'duty' && <Badge tone="ai"> 직무</Badge>}</span><span><button type="button" title="클릭해 상태 변경" style={{ cursor: 'pointer' }} onClick={() => upd(cur, (x) => { const k = x.checklist.find((y) => y.id === item.id)!; k.status = next[k.status] })}><Badge tone={stTone(item.status)}>{item.status}</Badge></button></span><span>{item.request} / {item.due}</span><span style={{ display: 'flex', justifyContent: 'space-between', gap: 4 }}>{item.owner}<button type="button" aria-label="삭제" onClick={() => upd(cur, (x) => { x.checklist = x.checklist.filter((y) => y.id !== item.id) })}><Trash2 size={13} /></button></span></div>)}
          </div>
          <div className="request-info" style={{ marginTop: 12 }}><div><strong>채용 근거 이관</strong><Badge tone="ai">{cur.transferred?.evidence ?? 0}건</Badge></div><p>{cand ? `${cand.name}님의 확정 근거 ${cur.transferred?.evidence ?? 0}개 · 직무 업무 ${cur.transferred?.duties ?? 0}개 · 평가 ${cur.transferred?.comments ?? 0}개가 이어졌어요.` : '직접 등록한 입사자는 채용 근거가 없어요.'}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span style={{ fontSize: 12 }}>역량 프로필 활용 동의</span><Toggle on={cur.consent} label="동의" onChange={(v) => { upd(cur, (x) => { x.consent = v }); set((d) => addRec(d, 'consent', cur.name, '역량 프로필 활용', v ? '동의 완료' : '동의 철회')); toast(v ? '동의를 기록했어요.' : '동의를 철회했어요.') }} /></div></div>
          <div className="joiner-detail-foot">{cur.completed ? <span className="complete-message"><CheckCircle2 size={17} /> 온보딩을 완료했어요</span> : <Button variant="primary" disabled={done !== total || !can('AI 제안 확정') && false} title={done === total ? '' : '모든 체크리스트를 완료해야 해요'} onClick={() => { set((d) => { const x = d.joiners.find((y) => y.id === cur.id)!; x.completed = true; const m = memberOf(d, cur.name); m?.timeline.unshift({ id: uid('tl'), type: '온보딩', date: TODAY, title: '온보딩을 마쳤어요', text: `체크리스트 ${total}개를 모두 완료했어요.`, source: '온보딩', cap: '', by: '인사팀', confirmed: true }); d.feed.unshift({ id: uid('f'), text: `${cur.name}님의 온보딩이 완료됐어요.`, at: nowStamp(), to: '입사자' }) }); toast('온보딩을 완료 처리했어요.'); setTab('완료') }}>온보딩 완료하기</Button>}</div>
        </aside>}
      </div>
      {add && <AddJoinerModal onClose={() => setAdd(false)} />}
    </main>
  )
}

/* ───────── 입사 전 준비 ───────── */
export function PreboardingPage() {
  const { s, set, toast, go } = useApp()
  const [sel, setSel] = useState(s.obTpls[0].id)
  const tpl = s.obTpls.find((t) => t.id === sel) ?? s.obTpls[0]
  const pre = s.joiners.filter((j) => !j.completed)
  const [pj, setPj] = useState(pre.find((j) => joinerPhase(j) === '입사 전')?.id ?? pre[0]?.id ?? '')
  const prev = s.joiners.find((j) => j.id === pj)
  const [applyTo, setApplyTo] = useState('')
  const [newDoc, setNewDoc] = useState('')
  const [item, setItem] = useState({ task: '', kind: 'admin' as 'admin' | 'duty', owner: '팀장' })
  const upd = (fn: (t: typeof tpl) => void) => set((d) => { fn(d.obTpls.find((t) => t.id === tpl.id)!) })
  const icon = (k: string, i: number) => k === 'duty' ? (i % 2 ? <BriefcaseBusiness size={17} /> : <Target size={17} />) : (i % 2 ? <ShieldCheck size={17} /> : <Laptop size={17} />)
  return (
    <main className="main-content onboarding-page">
      <PageHeading title="입사 전 준비" description="필요한 정보와 온보딩 체크리스트를 입사 전에 준비하세요." action={<Button variant="primary" onClick={() => toast('변경 사항은 자동으로 저장돼요.')}>설정 저장</Button>} />
      <div className="preboarding-grid">
        <section className="card preboarding-card">
          <div className="onboarding-section-head"><div><strong>제출 서류 설정</strong><span>필수 제출할 서류를 선택하세요.</span></div><FileCheck2 size={20} /></div>
          <div className="document-settings">{s.docSettings.map((dc, index) => <button type="button" key={dc.name} onClick={() => set((d) => { const x = d.docSettings.find((y) => y.name === dc.name)!; x.required = !x.required })}><span className={`document-check ${dc.required ? 'checked' : ''}`}>{dc.required && <Check size={13} />}</span><span><strong>{dc.name}</strong><small>{index < 3 ? '입사 전 제출 권장' : '해당하는 경우 제출'}</small></span><Badge tone={dc.required ? 'indigo' : 'neutral'}>{dc.required ? '필수' : '선택'}</Badge></button>)}
            <div style={{ display: 'flex', gap: 8, padding: '10px 12px' }}><input style={{ flex: 1, height: 36, padding: '0 10px', border: '1px solid var(--border-strong)', borderRadius: 6, font: 'inherit' }} placeholder="서류 이름 추가" value={newDoc} onChange={(e) => setNewDoc(e.target.value)} /><Button variant="secondary" disabled={!newDoc.trim()} onClick={() => { set((d) => { d.docSettings.push({ name: newDoc.trim(), required: false }) }); setNewDoc(''); toast('서류를 추가했어요.') }}>추가</Button></div></div>
        </section>
        <section className="card submission-preview">
          <div className="onboarding-section-head"><div><strong>입사자 화면 미리보기</strong><span>{prev ? `${prev.name}님에게 보이는 제출 상태` : '입사자를 선택하세요'}</span></div><div className="preview-symbol"><UserCheck size={19} /></div></div>
          <div style={{ marginBottom: 10 }}><Select value={pj} onChange={setPj} options={pre.map((j) => ({ value: j.id, label: `${j.name} · ${j.role}` }))} /></div>
          {prev && <><div className="submission-person"><Avatar name={prev.name} tone={toneOf(prev.name)} /><div><strong>{prev.name}</strong><span>{prev.role} · 입사 {dayLabel(prev)}</span></div></div>
            {Object.entries(prev.docs).map(([n, ok]) => <div className="submission-row" key={n}><FileText size={16} /><span>{n}</span>{ok ? <Badge tone="neutral"><Check size={11} /> 제출 완료</Badge> : <button type="button" onClick={() => { set((d) => { d.joiners.find((x) => x.id === prev.id)!.docs[n] = true; d.feed.unshift({ id: uid('f'), text: `${prev.name}님이 “${n}”을 제출했어요.`, at: nowStamp(), to: '입사 전 준비' }) }); toast('제출 처리했어요.') }}><Badge tone="warning">입력 필요</Badge></button>}</div>)}
            {Object.keys(prev.docs).length === 0 && <small style={{ color: 'var(--text-muted)' }}>필수 서류가 없어요.</small>}
            <div style={{ marginTop: 12 }}><Button variant="secondary" onClick={() => go('입사자', { id: prev.id })}>입사자 상세 보기</Button></div></>}
        </section>
      </div>
      <section className="card template-picker">
        <div className="onboarding-section-head"><div><strong>체크리스트 템플릿</strong><span>직무에 맞는 기본 항목을 선택하고 수정할 수 있어요.</span></div><Button variant="secondary" onClick={() => { const t = { id: uid('ot'), name: '새 템플릿', items: [{ task: '필수 서류 제출', kind: 'admin' as const, owner: '입사자', offset: -5 }] }; set((d) => { d.obTpls.push(t) }); setSel(t.id); toast('템플릿을 만들었어요.') }}><Plus size={15} /> 템플릿 만들기</Button></div>
        <div className="template-options">{s.obTpls.map((t) => <button type="button" className={sel === t.id ? 'selected' : ''} onClick={() => setSel(t.id)} key={t.id}><span className="template-radio" /><strong>{t.name}</strong><small>행정 {t.items.filter((i) => i.kind === 'admin').length}개 · 직무 업무 {t.items.filter((i) => i.kind === 'duty').length}개</small></button>)}</div>
        <div className="template-items">
          <div className="template-items-label"><span>선택된 템플릿 항목</span><Badge tone="ai"><Sparkles size={12} /> 직무 업무 포함</Badge><input style={{ marginLeft: 'auto', height: 32, width: 160, padding: '0 8px', border: '1px solid var(--border-strong)', borderRadius: 6, font: 'inherit' }} value={tpl.name} onChange={(e) => upd((t) => { t.name = e.target.value })} aria-label="템플릿 이름" /></div>
          <div className="template-item-grid">{tpl.items.map((it, i) => <div className={it.kind === 'duty' ? 'job-task' : ''} key={i}>{icon(it.kind, i)}<span><strong>{it.task}</strong><small>{it.kind === 'duty' ? '실제 직무 업무' : '행정 업무'} · {it.owner}</small></span>{it.kind === 'duty' && <Badge tone="indigo">{it.offset > 60 ? '90일' : it.offset > 30 ? '60일' : '30일'}</Badge>}<button type="button" aria-label="항목 삭제" onClick={() => upd((t) => { t.items.splice(i, 1) })}><Trash2 size={14} /></button></div>)}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}><input style={{ flex: 1, minWidth: 200, height: 38, padding: '0 10px', border: '1px solid var(--border-strong)', borderRadius: 6, font: 'inherit' }} placeholder="항목 이름" value={item.task} onChange={(e) => setItem({ ...item, task: e.target.value })} /><div style={{ width: 130 }}><Select value={item.kind} onChange={(v) => setItem({ ...item, kind: v as 'admin' })} options={[{ value: 'admin', label: '행정 업무' }, { value: 'duty', label: '직무 업무' }]} /></div><div style={{ width: 120 }}><Select value={item.owner} onChange={(v) => setItem({ ...item, owner: v })} options={['입사자', '팀장', '버디', 'IT 지원', '피플팀']} /></div><Button variant="secondary" disabled={!item.task.trim()} onClick={() => { upd((t) => { t.items.push({ task: item.task.trim(), kind: item.kind, owner: item.owner, offset: item.kind === 'duty' ? 30 : 0 }) }); setItem({ ...item, task: '' }) }}><Plus size={14} /> 항목 추가</Button></div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center' }}><div style={{ width: 220 }}><Select value={applyTo} onChange={setApplyTo} placeholder="입사자에게 적용" options={pre.map((j) => ({ value: j.id, label: j.name }))} /></div><Button variant="primary" disabled={!applyTo} onClick={() => { set((d) => { const j = d.joiners.find((x) => x.id === applyTo)!; j.checklist = tpl.items.map((it, i) => ({ id: uid('ck'), task: it.task, kind: it.kind, status: i === 0 ? '진행 중' : '대기', request: md(addDays(j.start, Math.min(it.offset, 0) - 5)), due: md(addDays(j.start, Math.max(it.offset, 3))), owner: it.owner === '입사자' ? j.name : it.owner })); j.tpl = tpl.name }); toast('체크리스트를 새로 만들었어요.'); go('입사자', { id: applyTo }) }}>템플릿 적용</Button></div>
          <div className="job-task-note"><Sparkles size={15} /><span><strong>행정 준비를 넘어 실제 업무까지</strong> 첫 성과를 만드는 직무 업무를 템플릿에 함께 담아 온보딩의 목적을 분명하게 해요.</span></div>
        </div>
      </section>
    </main>
  )
}

/* ───────── 첫 업무 추천 ───────── */
function EditTaskModal({ t, onClose }: { t: FirstTask; onClose: () => void }) {
  const { set, toast } = useApp()
  const [f, setF] = useState({ title: t.title, period: t.period, phase: t.phase, support: t.support.join(', ') })
  return (
    <Modal title="첫 업무 수정" onClose={onClose} actions={<><Button onClick={onClose}>취소</Button><Button variant="primary" disabled={!f.title.trim()} onClick={() => { set((d) => { const x = d.tasks.find((y) => y.id === t.id)!; x.title = f.title; x.period = f.period; x.phase = f.phase; x.support = f.support.split(',').map((a) => a.trim()).filter(Boolean) }); toast('수정했어요.'); onClose() }}>저장</Button></>}>
      <Field label="업무"><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <div className="grid-two"><Field label="기간"><input value={f.period} onChange={(e) => setF({ ...f, period: e.target.value })} /></Field><Field label="단계"><Select value={f.phase} onChange={(v) => setF({ ...f, phase: v as '30일' })} options={['30일', '60일', '90일']} /></Field></div>
      <Field label="지원 사항 (쉼표로 구분)"><input value={f.support} onChange={(e) => setF({ ...f, support: e.target.value })} /></Field>
    </Modal>
  )
}

export function FirstTasksPage() {
  const { s, set, toast, can, user, go } = useApp()
  const { j } = useJoiner()
  const [edit, setEdit] = useState<FirstTask | null>(null)
  const [src, setSrc] = useState<FirstTask | null>(null)
  const [add, setAdd] = useState<null | string>(null)
  const [nt, setNt] = useState('')
  if (!j) return <main className="main-content onboarding-page"><Empty title="입사자가 없어요" /></main>
  const all = s.tasks.filter((t) => t.joinerId === j.id)
  const tasks = all.filter((t) => t.state !== '제외')
  const excluded = all.filter((t) => t.state === '제외')
  const confirmed = tasks.filter((t) => t.state === '확정').length
  const cand = j.candId ? candOf(s, j.candId) : undefined
  const setState = (t: FirstTask, st: FirstTask['state']) => set((d) => { d.tasks.find((x) => x.id === t.id)!.state = st; if (st === '확정') addRec(d, 'ai', user, `${j.name} · 첫 업무 추천`, '확정'); if (st === '확정' && d.tasks.filter((x) => x.joinerId === j.id && x.state === '제안').length === 0) d.feed.unshift({ id: uid('f'), text: `${j.name}님의 첫 업무가 모두 확정됐어요.`, at: nowStamp(), to: '첫 업무 추천' }) })
  const regen = () => { set((d) => { const jj = d.joiners.find((x) => x.id === j.id)!; const gen = genFirstTasks(d, jj); d.tasks = d.tasks.filter((x) => !(x.joinerId === j.id && x.state === '제안')).concat(gen.filter((g) => !d.tasks.some((x) => x.joinerId === j.id && x.state === '확정' && x.title === g.title))); jj.generated = true }); toast('AI가 첫 업무를 다시 제안했어요.') }
  return (
    <main className="main-content onboarding-page tasks-page">
      <PageHeading title="첫 업무 추천" description={`채용에서 확인한 역량을 근거로 ${j.name}님의 30·60·90일 업무를 설계하세요.`} action={<div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><JoinerPicker page="첫 업무 추천" /><div className="task-summary-count"><span>확정 <strong>{confirmed}</strong></span><i /><span>제안 <strong>{tasks.length - confirmed}</strong></span></div></div>} />
      <div className="person-context card"><Avatar name={j.name} tone={toneOf(j.name)} /><div><strong>{j.name} · {j.role}</strong><span>입사 {dayLabel(j)} · {j.team} · 팀장 {j.manager}{!cand && ' · 직접 등록(근거 없음)'}</span></div><div className="context-flow"><span>채용 평가 {cand?.evals.length ?? 0}개</span><ArrowRight size={15} /><span>역량 근거 {cand?.evidence.filter((e) => e.confirmed).length ?? 0}개</span><ArrowRight size={15} /><strong>첫 업무 추천</strong></div></div>
      <div className="ai-guide"><Sparkles size={16} /><span><strong>AI는 근거를 바탕으로 제안하고, 사람이 확정해요.</strong> 근거가 충분하지 않은 업무는 ‘근거 부족’으로 표시하며 추측하지 않아요.</span>
        <Button variant="secondary" disabled={!can('AI 제안 확정')} onClick={regen}><Sparkles size={13} /> 다시 생성</Button><Button variant="primary" disabled={!can('AI 제안 확정') || tasks.every((t) => t.state === '확정')} onClick={() => { set((d) => { d.tasks.filter((x) => x.joinerId === j.id && x.state === '제안').forEach((x) => { x.state = '확정' }); addRec(d, 'ai', user, `${j.name} · 첫 업무 일괄 확정`, '확정') }); toast('모두 확정했어요.') }}>모두 확정</Button></div>
      {!can('AI 제안 확정') && <div className="ai-guide" style={{ background: 'var(--warning-soft)' }}><CircleAlert size={16} /><span>현재 역할({s.role})은 AI 제안을 확정할 수 없어요. 권한이 있는 담당자에게 요청하세요.</span></div>}
      <div className="task-board">
        {(['30일', '60일', '90일'] as const).map((phase) => <section className="task-column" key={phase}>
          <div className="task-column-head"><span className={`phase-dot phase-${phase.replace('일', '')}`} /><div><strong>{phase}</strong><span>{phase === '30일' ? '팀과 제품 이해' : phase === '60일' ? '독립적인 실행' : '첫 성과와 확장'}</span></div><Badge>{tasks.filter((t) => t.phase === phase).length}</Badge></div>
          {tasks.filter((t) => t.phase === phase).map((task) => <article className={`first-task-card card ${task.state === '확정' ? 'confirmed' : ''}`} key={task.id}>
            <div className="first-task-top"><Badge tone={task.state === '확정' ? 'indigo' : 'ai'}>{task.state === '확정' ? <><Check size={11} /> 확정</> : <><Sparkles size={11} /> AI 제안</>}</Badge><MoreMenu items={[{ label: '수정', onClick: () => setEdit(task) }, { label: '근거 원문 보기', onClick: () => setSrc(task) }, ...(task.state === '확정' ? [{ label: '확정 취소', onClick: () => setState(task, '제안') }] : []), { label: '제외', danger: true, onClick: () => { setState(task, '제외'); toast('제외했어요.') } }]} /></div>
            <strong className="first-task-title">{task.title}</strong><span className="first-task-period"><CalendarDays size={13} />{task.period}</span>
            <div className="why-box"><span>왜 이 업무인가</span>{task.low && <Badge>근거 부족</Badge>}<p>{task.low ? '확인된 근거가 약해요. 추가 근거가 생길 때까지 확정에 주의해 주세요.' : task.evidence}</p><div>{task.source.map((x) => <span key={x}><FileText size={11} />{x}</span>)}</div></div>
            <div className="task-detail-line"><CircleAlert size={14} /><span><small>보완할 점</small>{task.gap}</span></div>
            <div className="support-area"><span>필요한 지원</span><div>{task.support.map((x) => <span key={x}>{x}</span>)}</div></div>
            <div className="first-task-actions"><Button variant="ghost" onClick={() => setEdit(task)}><PenLine size={13} /> 수정</Button><Button variant="ghost" onClick={() => { setState(task, '제외'); toast('제외했어요.') }}>제외</Button>{task.state !== '확정' && <Button variant="primary" disabled={!can('AI 제안 확정')} onClick={() => { setState(task, '확정'); toast('확정했어요.') }}>확정</Button>}</div>
          </article>)}
          <button type="button" className="add-task-card" onClick={() => { setNt(''); setAdd(phase) }}><Plus size={15} /> 업무 직접 추가</button>
        </section>)}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}><Button variant="secondary" onClick={() => go('채용 약속 대조', { id: j.id })}>채용 약속 대조 보기 <ChevronRight size={14} /></Button></div>
      {excluded.length > 0 && <section className="card" style={{ marginTop: 16, padding: 16 }}><strong style={{ fontSize: 14 }}>제외한 제안</strong>{excluded.map((t) => <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}><span style={{ color: 'var(--text-muted)' }}>{t.title}</span><Button variant="secondary" onClick={() => setState(t, '제안')}>복구</Button></div>)}</section>}
      {edit && <EditTaskModal t={edit} onClose={() => setEdit(null)} />}
      {src && <Drawer title="근거 원문" badge={<Badge tone="ai">AI 제안 근거</Badge>} onClose={() => setSrc(null)}><div className="source-original"><span>{src.source.join(' · ')}</span><p>{src.evidence}</p><small>{cand?.name ?? j.name} · 채용 기록</small></div><div className="privacy-note"><span>이 근거는 평가 점수가 아니라 확정된 역량 근거만 사용해요.</span></div></Drawer>}
      {add && <Modal title={`${add} 업무 직접 추가`} onClose={() => setAdd(null)} actions={<><Button onClick={() => setAdd(null)}>취소</Button><Button variant="primary" disabled={!nt.trim()} onClick={() => { set((d) => { d.tasks.push({ id: uid('ft'), joinerId: j.id, phase: add as '30일', title: nt, period: '2주', evidence: '담당자가 직접 추가한 업무예요.', source: ['담당자 입력'], gap: '-', support: [`멘토 ${j.manager}`], state: '확정', manual: true }) }); toast('추가했어요.'); setAdd(null) }}>추가</Button></>}><Field label="업무"><input value={nt} onChange={(e) => setNt(e.target.value)} /></Field></Modal>}
    </main>
  )
}

/* ───────── 채용 약속 대조 ───────── */
export function PromisePage() {
  const { s, set, toast, go } = useApp()
  const { j } = useJoiner()
  if (!j) return <main className="main-content onboarding-page"><Empty title="입사자가 없어요" /></main>
  const job = j.jobId ? jobOf(s, j.jobId) : undefined
  const tasks = s.tasks.filter((t) => t.joinerId === j.id && t.state !== '제외')
  const rows = (job?.duties ?? []).map((d) => {
    const hit = tasks.filter((t) => t.duty === d || t.title === d)
    const state = hit.some((t) => t.state === '확정') ? (hit.some((t) => t.dutyKind === 'partial') ? '부분 반영' : '반영') : hit.length ? '검토 중' : '미반영'
    return { d, hit, state }
  })
  const label = (st: string) => st === '반영' ? '일치' : st === '부분 반영' ? '일부 다름' : st === '검토 중' ? '검토 중' : '배정 안 됨'
  const tone = (st: string) => st === '반영' ? 'match' : st === '미반영' ? 'missing' : 'partial'
  const miss = rows.filter((r) => r.state === '미반영').length
  return (
    <main className="main-content onboarding-page">
      <PageHeading title="채용 약속 대조" description="채용 때 안내한 업무와 실제 배정 계획이 일치하는지 확인하세요." action={<div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><JoinerPicker page="채용 약속 대조" /></div>} />
      {!job ? <section className="card" style={{ padding: 30 }}><Empty title="연결된 공고가 없어요" text="직접 등록한 입사자는 공고에서 약속한 업무가 없어요." /></section> : <>
        <div className="promise-summary card"><div className="promise-icon"><Link2 size={20} /></div><div><strong>안내한 업무 {rows.length}개 중 {miss}개가 아직 배정되지 않았어요</strong><span>{j.name}님의 기대와 실제 역할이 어긋나지 않도록 90일 계획에 반영해 주세요.</span></div><div className="promise-statuses"><Badge tone="indigo">일치 {rows.filter((r) => r.state === '반영').length}</Badge><Badge tone="warning">일부 다름·검토 {rows.filter((r) => r.state === '부분 반영' || r.state === '검토 중').length}</Badge><Badge tone="danger">배정 안 됨 {miss}</Badge></div></div>
        <section className="promise-table card">
          <div className="promise-table-head"><span>채용 때 안내한 업무</span><span>현재 배정된 업무</span><span>상태</span><span /></div>
          {rows.map((r) => <div className="promise-row" key={r.d}><div><strong>{r.d}</strong><span><FileText size={12} /> 출처: 채용 공고 · {job.title}</span></div><div><strong>{r.hit.length ? r.hit.map((t) => `${t.title} (${t.phase})`).join(', ') : '배정된 업무 없음'}</strong><span>{r.state === '미반영' ? '90일 계획에서 연결된 업무를 찾지 못했어요.' : '첫 업무 계획에 연결됨'}</span></div><span className={`promise-state ${tone(r.state)}`}>{label(r.state)}</span>
            <div>{r.state === '미반영' && <Button variant="primary" onClick={() => { set((d) => { d.tasks.push({ id: uid('ft'), joinerId: j.id, phase: '60일', title: r.d, period: '2주', evidence: '채용 공고에서 약속한 업무예요.', source: ['채용 공고'], gap: '-', support: [`멘토 ${j.manager}`], state: '제안', duty: r.d, dutyKind: 'full' }) }); toast('첫 업무 제안에 추가했어요.') }}><Plus size={13} /> 계획에 추가</Button>}{r.state === '검토 중' && <Button variant="secondary" onClick={() => go('첫 업무 추천', { id: j.id })}>확정하러 가기</Button>}</div></div>)}
        </section></>}
    </main>
  )
}

/* ───────── 입사자 모바일 ───────── */
export function JoinerMobile() {
  const { s, set, toast } = useApp()
  const { j } = useJoiner()
  if (!j) return <main className="main-content onboarding-page"><Empty title="입사자가 없어요" /></main>
  const upd = (fn: (x: Joiner) => void) => set((d) => { const x = d.joiners.find((y) => y.id === j.id); if (x) fn(x) })
  const mine = j.checklist.filter((c) => c.owner === j.name)
  const confirmed = s.tasks.filter((t) => t.joinerId === j.id && t.state === '확정')
  const ft = confirmed[0]
  const missing = Object.entries(j.docs).filter(([, ok]) => !ok)
  const days = j.start > TODAY ? 0 : diffDays(TODAY, j.start)
  const pct = Math.min(100, Math.round((days / 90) * 100))
  return (
    <main className="main-content onboarding-page mobile-showcase">
      <PageHeading title="입사자 모바일 홈" description="신규 입사자에게 필요한 오늘의 정보만 간결하게 보여줘요. 여기서 하는 동작은 입사자 화면에 바로 반영돼요." action={<div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><JoinerPicker page="입사자 모바일" /><Badge tone="indigo">390px 미리보기</Badge></div>} />
      <div className="mobile-stage">
        <div className="phone-frame">
          <div className="phone-status"><span>9:41</span><span>● ● ▰</span></div>
          <div className="mobile-app-head"><div className="brand-mark"><img src={logoIcon} alt="" /></div><button type="button" aria-label="알림" onClick={() => toast('새 알림이 없어요.')}><Mail size={19} /><i /></button></div>
          <div className="mobile-greeting"><span>입사 {dayLabel(j)}</span><strong>{j.name}님, 좋은 아침이에요</strong><p>오늘도 팀과 한 걸음 더 가까워져요.</p></div>
          <div className="ninety-progress"><div><span>90일 온보딩</span><strong>{pct}%</strong></div><div><i style={{ width: `${pct}%` }} /></div><small>{dayLabel(j)} · 남은 기간 {Math.max(0, 90 - days)}일</small></div>
          <section className="mobile-section"><div className="mobile-section-head"><strong>오늘 할 일</strong><Badge>{mine.length}개</Badge></div>{mine.length === 0 && <small style={{ color: 'var(--text-muted)', padding: 10 }}>할 일이 없어요.</small>}{mine.map((c) => <button type="button" className="mobile-todo" key={c.id} onClick={() => upd((x) => { const k = x.checklist.find((y) => y.id === c.id)!; k.status = k.status === '완료' ? '대기' : '완료' })}><span className={c.status === '완료' ? 'checked' : ''}>{c.status === '완료' && <Check size={13} />}</span><strong>{c.task}</strong><ChevronRight size={15} /></button>)}</section>
          <section className="mobile-section"><div className="mobile-section-head"><strong>이번 주 첫 업무</strong><span>{confirmed.length}건</span></div>{ft ? <div className="mobile-first-task"><Badge tone="ai"><Sparkles size={11} /> 역량 근거로 추천</Badge><strong>{ft.title}</strong><span><CalendarDays size={13} /> {ft.period} · 멘토 {j.manager}</span><div><i /><span>준비 중</span></div></div> : <small style={{ color: 'var(--text-muted)', padding: 10 }}>팀장이 첫 업무를 확정하면 여기에 나타나요.</small>}</section>
          <section className="mobile-section"><div className="mobile-section-head"><strong>나를 도와줄 사람</strong></div><div className="support-people">{[[j.manager, '담당 팀장'], [j.buddy, '온보딩 버디']].map(([n, r]) => <div key={n}><Avatar name={n} tone={toneOf(n)} /><span><strong>{n}</strong><small>{r}</small></span><button type="button" aria-label="메시지" onClick={() => toast(`${n}님에게 메시지를 보냈어요.`)}><MessageSquareText size={16} /></button></div>)}</div></section>
          <section className="mobile-section documents-mobile"><div className="mobile-section-head"><strong>제출할 서류</strong><Badge tone={missing.length ? 'warning' : 'indigo'}>{missing.length ? `${missing.length}개 남음` : '모두 제출'}</Badge></div>{missing.slice(0, 2).map(([n]) => <div key={n}><FileText size={17} /><span><strong>{n}</strong><small>입사 전까지</small></span><Button variant="secondary" onClick={() => { upd((x) => { x.docs[n] = true }); set((d) => { d.feed.unshift({ id: uid('f'), text: `${j.name}님이 “${n}”을 제출했어요.`, at: nowStamp(), to: '입사 전 준비' }) }); toast('제출했어요.') }}>제출</Button></div>)}</section>
          <div className="mobile-bottom-nav"><span className="active"><ClipboardCheck size={19} />홈</span><span><Target size={19} />첫 업무</span><span><FileText size={19} />서류</span><span><Users size={19} />사람</span></div>
        </div>
        <aside className="mobile-notes card"><div className="onboarding-section-head"><div><strong>입사자 경험 원칙</strong><span>모바일에서는 오늘 필요한 것에 집중해요.</span></div></div><div><CheckCircle2 size={17} /><span><strong>진행 상황을 명확하게</strong>90일 중 현재 위치와 남은 기간 표시</span></div><div><CheckCircle2 size={17} /><span><strong>첫 업무를 가장 중요하게</strong>채용 근거로 연결된 이번 주 업무 강조</span></div><div><CheckCircle2 size={17} /><span><strong>도움을 바로 요청하게</strong>팀장과 버디에게 한 번에 연락</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 4px 0' }}><span style={{ fontSize: 13 }}>프로필 활용 동의</span><Toggle on={j.consent} label="동의" onChange={(v) => { upd((x) => { x.consent = v }); toast(v ? '동의했어요.' : '동의를 철회했어요.') }} /></div></aside>
      </div>
    </main>
  )
}

export default function OnboardPage({ page }: { page: string }) {
  if (page === '입사 전 준비') return <PreboardingPage />
  if (page === '첫 업무 추천') return <FirstTasksPage />
  if (page === '채용 약속 대조') return <PromisePage />
  if (page === '입사자 모바일') return <JoinerMobile />
  return <JoinersPage />
}
export const _u = { addActivity, UserPlus }
