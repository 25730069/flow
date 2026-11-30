import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronRight, CircleAlert, Cloud, FileText, Flag, Link2, Lock, MessageCircle, MessageSquareText, Mic, Plus, Send, Sparkles, Square, Target, Users, X } from 'lucide-react'
import { Avatar, Badge, Button, Confirm, Empty, Field, Modal, MoreMenu, Select, toneOf } from './ui'
import { Chip, Notice } from './kit'
import { TODAY, activeGoalsOf, addDays, aiQuestions, dow, goalProgress, healthOf, jobOf, md, mdw, memberOf, nowStamp, recommendAssignees, summarizeNote, uid, useApp, ymd, type Goal, type Meeting, type Todo } from './store'

const STATUSES = ['진행 중 · 좋음', '진행 중 · 어려움', '진행 중 · 위험', '완료 · 달성', '완료 · 미달성', '완료 · 취소']
const hcls = (h: string) => h === '좋음' ? 'good' : h === '어려움' ? 'hard' : 'risk'

function Heading({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return <div className="work-heading"><div><div className="greeting">{title}</div><div className="page-subtitle">{description}</div></div>{action}</div>
}
function Progress({ value, tone = 'good' }: { value: number; tone?: string }) {
  return <span className="work-progress"><span><i className={`progress-${tone}`} style={{ width: `${value}%` }} /></span><strong>{value}%</strong></span>
}

function GoalModal({ goal, parent, onClose }: { goal?: Goal; parent?: string | null; onClose: () => void }) {
  const { s, set, toast, user } = useApp()
  const [f, setF] = useState<Goal>(goal ?? { id: uid('g'), parent: parent ?? null, level: parent ? 'child' : 'objective', name: '', owner: user, cycle: '2026 하반기', end: '2026-12-31', progress: 0, status: '진행 중 · 좋음', desc: '', files: [], approval: [`${user} 요청`], open: true })
  const owners = [...new Set([...s.members.map((m) => m.name), '그로스팀', '영업1팀', 'Marketing Team'])]
  return (
    <Modal title={goal ? '목표 수정' : '목표 추가'} subtitle={f.parent ? `상위: ${s.goals.find((g) => g.id === f.parent)?.name}` : '최상위 목표'} onClose={onClose}
      actions={<><Button onClick={onClose}>취소</Button><Button variant="primary" disabled={f.name.trim().length < 2} onClick={() => { set((d) => { const i = d.goals.findIndex((g) => g.id === f.id); if (i >= 0) d.goals[i] = f; else d.goals.push(f) }); toast(goal ? '목표를 수정했어요.' : '목표를 추가했어요.'); onClose() }}>{goal ? '저장' : '추가'}</Button></>}>
      <Field label="목표" required><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <div className="grid-two">
        <Field label="구분"><Select value={f.level} onChange={(v) => setF({ ...f, level: v as Goal['level'] })} options={[{ value: 'objective', label: 'Objective' }, { value: 'kr', label: 'Key Result' }, { value: 'child', label: '하위 목표' }]} /></Field>
        <Field label="상위 목표"><Select value={f.parent ?? ''} onChange={(v) => setF({ ...f, parent: v || null })} placeholder="없음 (최상위)" options={s.goals.filter((g) => g.id !== f.id).map((g) => ({ value: g.id, label: g.name }))} /></Field>
        <Field label="담당"><Select value={f.owner} onChange={(v) => setF({ ...f, owner: v })} options={owners} /></Field>
        <Field label="주기"><Select value={f.cycle} onChange={(v) => setF({ ...f, cycle: v })} options={['2026 상반기', '2026 하반기', 'Q1', 'Q4']} /></Field>
        <Field label="종료일"><input type="date" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></Field>
      </div>
      <Field label="설명"><textarea value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} /></Field>
    </Modal>
  )
}

/* ───────── 목표 ───────── */
export function GoalsPage() {
  const { s, set, toast, can, route, go, user } = useApp()
  const mine = s.role === '구성원'
  const [tab, setTab] = useState(mine ? '내 목표' : '전체 목표')
  const [view, setView] = useState('계층 보기')
  const [sel, setSel] = useState<string | undefined>(route.params.id ?? s.goals[0]?.id)
  const [owner, setOwner] = useState('')
  const [modal, setModal] = useState<null | { goal?: Goal; parent?: string | null }>(null)
  const [del, setDel] = useState<Goal | null>(null)
  const [statusOpen, setStatusOpen] = useState(false)
  const people = new Set(s.members.map((m) => m.name))
  const kids = (id: string) => s.goals.filter((g) => g.parent === id)
  const own = (g: Goal): boolean => g.owner === user || kids(g.id).some((c) => own(c))
  const visible = (g: Goal) => (tab === '전체 목표' || (tab === '내 목표' ? own(g) : people.has(g.owner))) && (!owner || g.owner === owner)
  const flat = (parent: string | null, depth: number): { g: Goal; depth: number }[] => s.goals.filter((g) => g.parent === parent).flatMap((g) => { const ch = g.open ? flat(g.id, depth + 1) : []; return [{ g, depth }, ...ch] })
  const rowsAll = view === '계층 보기' ? flat(null, 0) : s.goals.map((g) => ({ g, depth: g.level === 'objective' ? 0 : g.level === 'kr' ? 1 : 2 }))
  const rows = rowsAll.filter(({ g }) => visible(g) || (view === '계층 보기' && kids(g.id).some((c) => visible(c) || kids(c.id).some(visible))))
  const cur = s.goals.find((g) => g.id === sel)
  const upd = (fn: (g: Goal) => void) => cur && set((d) => { fn(d.goals.find((g) => g.id === cur.id)!) })
  const teams = [...new Set(s.goals.map((g) => g.owner).filter((n) => !people.has(n)))]
  const leaf = cur && kids(cur.id).length === 0
  const cp = cur ? goalProgress(s.goals, cur) : 0
  return (
    <main className="main-content work-page">
      <Heading title="목표" description="조직 목표부터 구성원의 실행까지 한 흐름으로 연결하세요." action={<Button variant="primary" onClick={() => setModal({ parent: null })}><Plus size={15} /> 목표 만들기</Button>} />
      <div className="work-tabs">{['내 목표', '전체 목표', '구성원 목표'].map((item) => <button type="button" key={item} className={tab === item ? 'active' : ''} onClick={() => setTab(item)}>{item}</button>)}</div>
      <div className="goals-layout">
        <section className="goals-table card">
          <div className="goals-toolbar"><div>{['계층 보기', '목록 보기'].map((v) => <button type="button" key={v} className={view === v ? 'active' : ''} onClick={() => setView(v)}>{v}</button>)}</div><span>{owner && <button type="button" onClick={() => setOwner('')} style={{ marginRight: 8, color: 'var(--primary-strong)' }}>{owner} ✕</button>}총 {rows.length}개 목표</span></div>
          <div className="goals-head"><span>목표</span><span>담당 주체</span><span>사이클</span><span>종료일</span><span>진행률 / 상태</span></div>
          {rows.length === 0 && <Empty title="목표가 없어요" />}
          {rows.map(({ g, depth }) => { const h = healthOf(g.status); const lv = view === '계층 보기' ? (depth === 0 ? 'objective' : depth === 1 ? 'kr' : 'child') : g.level; return (
            <div role="button" tabIndex={0} className={`goal-row level-${lv} ${sel === g.id ? 'selected' : ''}`} onClick={() => setSel(g.id)} key={g.id}>
              <span className="goal-name">{kids(g.id).length > 0 ? <button type="button" aria-label="펼치기" onClick={(e) => { e.stopPropagation(); set((d) => { const x = d.goals.find((y) => y.id === g.id)!; x.open = !x.open }) }}><ChevronDown size={14} style={{ transform: g.open ? undefined : 'rotate(-90deg)' }} /></button> : null}<span className={`goal-type ${lv}`}>{lv === 'objective' ? 'O' : lv === 'kr' ? 'KR' : '↳'}</span><strong>{g.name}</strong></span>
              <span>{g.owner}</span><span>{g.cycle}</span><span>{md(g.end)}</span>
              <span className="goal-progress-cell"><Progress value={goalProgress(s.goals, g)} tone={hcls(h)} /><span className={`goal-health health-${h}`}>{h === '좋음' || h === '완료' ? <ArrowUpRight size={12} /> : h === '어려움' ? <CircleAlert size={12} /> : <ArrowDownRight size={12} />}{h}</span></span>
            </div>) })}
        </section>
        <aside className="goals-side">
          <section className="org-tree card">
            <div className="side-card-title"><strong>조직 목표 트리</strong>{owner && <button type="button" onClick={() => setOwner('')} style={{ fontSize: 11 }}>필터 해제</button>}</div>
            <div className="org-nodes"><button type="button" className={!owner ? 'selected' : ''} onClick={() => setOwner('')}><span>CEO</span><strong>회사 전체</strong><Badge>{s.goals.length}</Badge></button><div><div>{teams.map((t) => <button type="button" className={owner === t ? 'selected' : ''} onClick={() => { setOwner(t); setTab('전체 목표') }} key={t}><span>{t[0]}</span><strong>{t}</strong><Badge tone={owner === t ? 'indigo' : 'neutral'}>{s.goals.filter((g) => g.owner === t).length}</Badge></button>)}</div></div></div>
          </section>
          {cur ? <section className="goal-detail card">
            <div className="goal-detail-head"><div><Badge tone="indigo">{cur.level === 'objective' ? 'Objective' : cur.level === 'kr' ? 'Key Result' : '하위 목표'}</Badge><strong>{cur.name}</strong></div><MoreMenu items={[{ label: '수정', onClick: () => setModal({ goal: cur }) }, { label: '하위 목표 추가', onClick: () => setModal({ parent: cur.id }) }, { label: '이 목표로 업무 배정', onClick: () => { if (can('업무 배정')) go('업무 배정', { goal: cur.id }); else toast('업무 배정 권한이 없어요.') } }, { label: '삭제', danger: true, onClick: () => setDel(cur) }]} /></div>
            <div className="goal-big-progress"><div><span>진행률</span><strong>{cp}%</strong></div><Progress value={cp} tone={hcls(healthOf(cur.status))} />{leaf ? <input type="range" min={0} max={100} step={5} value={cur.progress} aria-label="진행률" style={{ accentColor: '#1E6FF0', width: '100%' }} onChange={(e) => upd((g) => { g.progress = +e.target.value })} /> : <div className="auto-tooltip"><Sparkles size={13} /> 하위 목표 달성률을 자동 반영했어요</div>}</div>
            <div className="goal-detail-section"><span>설명</span><p>{cur.desc || '설명이 없어요.'}</p></div>
            {cur.files.length > 0 && <div className="goal-detail-section"><span>첨부 파일</span>{cur.files.map((f) => <div className="attachment" key={f}><FileText size={15} /><strong>{f}</strong><small>2.4 MB</small></div>)}</div>}
            {kids(cur.id).length > 0 && <div className="goal-detail-section"><span>하위 목표</span>{kids(cur.id).map((k) => <button type="button" className="subgoal" key={k.id} onClick={() => setSel(k.id)}>{goalProgress(s.goals, k) >= 70 ? <CheckCircle2 size={14} /> : <CircleAlert size={14} />}<strong>{k.name}</strong><span>{goalProgress(s.goals, k)}%</span></button>)}</div>}
            <div className="approval-flow"><span>목표 승인 흐름</span><div>{cur.approval.length === 0 && <strong>승인 없음</strong>}{cur.approval.map((a, i) => <span key={a} style={{ display: 'contents' }}>{i > 0 && <em />}<i className="done"><Check size={10} /></i><strong>{a}</strong></span>)}</div></div>
            <div className="status-selector"><button type="button" onClick={() => setStatusOpen(!statusOpen)}><span className="health-dot" />{cur.status}<ChevronDown size={14} /></button>{statusOpen && <div>{STATUSES.map((item) => <button type="button" key={item} onClick={() => { upd((g) => { g.status = item; if (item.startsWith('완료 · 달성') && !kids(g.id).length) g.progress = 100 }); setStatusOpen(false); toast('상태를 바꿨어요.') }}>{item}{cur.status === item && <Check size={13} />}</button>)}</div>}</div>
          </section> : <Empty title="목표를 선택하세요" />}
        </aside>
      </div>
      {modal && <GoalModal goal={modal.goal} parent={modal.parent} onClose={() => setModal(null)} />}
      {del && <Confirm tone="danger" title="목표를 삭제할까요?" text={kids(del.id).length ? `하위 목표 ${kids(del.id).length}개도 함께 삭제돼요.` : '삭제하면 되돌릴 수 없어요.'} confirmLabel="삭제" onClose={() => setDel(null)} onConfirm={() => { set((d) => { const ids = new Set<string>([del.id]); let ch = true; while (ch) { ch = false; d.goals.forEach((g) => { if (g.parent && ids.has(g.parent) && !ids.has(g.id)) { ids.add(g.id); ch = true } }) } d.goals = d.goals.filter((g) => !ids.has(g.id)) }); setSel(undefined); toast('삭제했어요.') }} />}
    </main>
  )
}

/* ───────── 업무 배정 ───────── */
export function AssignmentPage() {
  const { s, set, toast, can, route, user } = useApp()
  const [task, setTask] = useState('신규 B2B 고객의 첫 30일 온보딩 경험 개선')
  const [due, setDue] = useState(addDays(TODAY, 21))
  const [parent, setParent] = useState(route.params.goal ?? 'g1')
  const [res, setRes] = useState<ReturnType<typeof recommendAssignees> | null>(null)
  const [drawer, setDrawer] = useState<string | null>(null)
  const [pick, setPick] = useState<string | null>(null)
  const [excluded, setExcluded] = useState<string[]>([])
  const [assignedTo, setAssignedTo] = useState<string | null>(null)
  useEffect(() => { setRes(recommendAssignees(s, task)) }, []) // eslint-disable-line
  const dm = drawer ? memberOf(s, drawer) : undefined
  const assign = (name: string) => {
    set((d) => {
      const id = uid('g'); d.goals.push({ id, parent: parent && d.goals.some((g) => g.id === parent) ? parent : null, level: 'child', name: task, owner: name, cycle: '2026 하반기', end: due, progress: 0, status: '진행 중 · 좋음', desc: `${user}님이 AI 추천을 바탕으로 배정했어요.`, files: [], approval: [`${user} 배정`, `${name} 수락`], open: true, source: '배정' })
      const m = memberOf(d, name); m?.timeline.unshift({ id: uid('tl'), type: '업무 배정', date: TODAY, title: task, text: `${user}님이 업무를 배정했어요. 기한 ${due}.`, source: '업무 배정', cap: '', by: `${user} 배정`, confirmed: true })
      d.feed.unshift({ id: uid('f'), text: `${name}님에게 업무 “${task}”를 배정했어요.`, at: nowStamp(), to: '목표' })
      d.rec.view.unshift({ id: uid('r'), who: user, what: `${name} · 역량 프로필`, at: nowStamp(), state: '업무 배정' })
    })
    toast(`${name}님에게 배정했어요.`); setPick(null); setAssignedTo(name); setDrawer(null)
  }
  const list = (res ?? []).filter((r) => !excluded.includes(r.m.name))
  const goalName = s.goals.find((g) => g.id === parent)?.name
  return (
    <main className="main-content work-page">
      <Heading title="구성원 업무 배정" description="기존 구성원의 역량 근거와 현재 업무 상황을 함께 보고 가장 적합한 담당자를 찾아요." />
      {!can('업무 배정') && <Notice tone="warn">현재 역할은 업무를 배정할 수 없어요. (설정 → 권한)</Notice>}
      <section className="assignment-input card"><div className="assignment-input-main"><div className="ai-symbol"><Sparkles size={18} /></div><div><span>새 업무</span><input value={task} onChange={(e) => setTask(e.target.value)} /></div><Button variant="primary" disabled={task.trim().length < 3} onClick={() => { setRes(recommendAssignees(s, task)); setExcluded([]); setAssignedTo(null) }}><Sparkles size={14} /> 담당 후보 추천</Button></div>
        <div className="assignment-options"><label><Target size={14} /> 연결 목표: <select value={parent} onChange={(e) => setParent(e.target.value)} style={{ border: 0, background: 'transparent', font: 'inherit', maxWidth: 260 }}><option value="">연결 안 함</option>{s.goals.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label><label><CalendarDays size={14} /> 기한: <input type="date" value={due} onChange={(e) => setDue(e.target.value)} style={{ border: 0, background: 'transparent', font: 'inherit' }} /></label><span><Users size={14} /> {goalName ? '목표와 함께 관리' : '단독 업무'}</span></div></section>
      {res && <><div className="recommend-heading"><div><Badge tone="ai"><Sparkles size={12} /> AI 제안</Badge><strong>담당 후보 {list.length}명</strong><span>역량 근거, 업무량, 목표와 일정을 종합했어요.</span></div><div>적합도 높은 순</div></div>
        <div className="candidate-cards">{list.map((r, index) => <article className={`assignment-candidate card ${assignedTo === r.m.name ? 'assigned' : ''}`} key={r.m.name}>
          <div className="candidate-rank">{index + 1}</div><div className="assignment-person"><Avatar name={r.m.name} tone={toneOf(r.m.name)} /><div><strong>{r.m.name}</strong><span>{r.m.role} · {r.m.team}</span></div><em>{r.score}%</em></div>
          <div className="skill-evidence"><span>관련 역량 근거</span><div>{r.m.comps.slice(0, 2).map((c) => <Badge tone="indigo" key={c.name}>{c.name} Lv{c.level}</Badge>)}{r.hits.slice(0, 1).map((h) => <Badge key={h}>#{h}</Badge>)}</div><p>{r.m.interest ? `관심 업무: ${r.m.interest}` : (r.m.timeline[0]?.title ?? '근거 타임라인이 아직 없어요.')}</p><button type="button" onClick={() => setDrawer(r.m.name)}>추천 근거 보기 <ChevronRight size={13} /></button></div>
          <div className="workload"><div><span>현재 업무량</span><strong>{r.load}%</strong></div><div><i style={{ width: `${r.load}%`, background: r.load > 80 ? 'var(--danger)' : r.load > 65 ? 'var(--warning)' : undefined }} /></div></div>
          <div className="candidate-facts"><span><Target size={14} /> 진행 중 목표 <strong>{r.goals.length}개</strong></span><span className={r.conflicts ? 'conflict' : 'clear'}><CalendarDays size={14} /> {r.conflicts ? `내일 일정 ${r.conflicts}건` : '충돌 없음'}</span></div>
          <div className="assign-actions">{assignedTo === r.m.name ? <span className="assigned-label"><CheckCircle2 size={16} /> 목표에 연결해 배정됨</span> : <><Button variant="ghost" onClick={() => setExcluded([...excluded, r.m.name])}>제외</Button><Button variant="primary" disabled={!can('업무 배정')} onClick={() => setPick(r.m.name)}>배정</Button></>}</div>
        </article>)}</div></>}
      <div className="profile-timeline-note"><Link2 size={16} /><span><strong>역량 프로필에 연결돼요</strong> 배정 근거와 업무 완료 결과가 구성원의 역량 근거 타임라인에 함께 쌓입니다.</span></div>
      {dm && <div className="evidence-overlay" onClick={() => setDrawer(null)}><aside className="assignment-evidence" onClick={(e) => e.stopPropagation()}><div className="evidence-drawer-head"><div><Badge tone="ai">AI 추천 근거</Badge><strong>{dm.name}님을 추천한 이유</strong></div><button type="button" aria-label="닫기" onClick={() => setDrawer(null)}><X size={18} /></button></div>
        {dm.timeline.slice(0, 3).map((t) => <div className="source-original" key={t.id}><span>{t.type}{t.cap ? ` · ${t.cap}` : ''}</span><p>{t.title}</p><small>{ymd(t.date)} · {t.source}</small></div>)}
        {dm.timeline.length === 0 && <div className="source-original"><p>표시할 근거가 아직 없어요.</p></div>}
        <div className="privacy-note"><CircleAlert size={14} /> 원온원에서 밝힌 관심 업무는 추천 근거로만 사용되며 평가 점수에 반영되지 않아요. 열람 기록은 개인정보 기록에 남아요.</div><Button variant="primary" disabled={!can('업무 배정')} onClick={() => setPick(dm.name)}>이 구성원에게 배정</Button></aside></div>}
      {pick && <Confirm title={`${pick}님에게 배정할까요?`} text={<>“{task}” · 기한 {ymd(due)}</>} confirmLabel="배정" onClose={() => setPick(null)} onConfirm={() => assign(pick)} />}
    </main>
  )
}

/* ───────── 원온원 ───────── */
const FACES = [['good', '😄', '좋아요'], ['soso', '🙂', '괜찮아요'], ['hard', '😟', '어려워요']] as const
export function OneOnOnePage() {
  const { s, set, toast, go, route, user } = useApp()
  const names = Object.keys(s.oneOnOnes)
  const [name, setName] = useState(route.params.member && s.oneOnOnes[route.params.member] ? route.params.member : names[0])
  const [view, setView] = useState<'leader' | 'mobile'>('leader')
  const [tab, setTab] = useState('노트')
  const [refTab, setRefTab] = useState('정보')
  const [act, setAct] = useState('')
  const [qOpen, setQOpen] = useState(false)
  const o = s.oneOnOnes[name]
  const m = memberOf(s, name)
  const [noteDraft, setNoteDraft] = useState(o?.note ?? '')
  const [cond, setCond] = useState<'good' | 'soso' | 'hard'>('soso')
  const [msg, setMsg] = useState('')
  const [fb, setFb] = useState(4)
  useEffect(() => { setNoteDraft(s.oneOnOnes[name]?.note ?? '') }, [name]) // eslint-disable-line
  if (!o) return <main className="main-content work-page"><Empty title="원온원 대상이 없어요" /></main>
  const upd = (fn: (x: typeof o) => void) => set((d) => { fn(d.oneOnOnes[name]) })
  const cycleDays = o.cycle === '매주' ? 7 : o.cycle === '격주' ? 14 : 30
  const saveNote = () => upd((x) => { x.note = noteDraft })
  const dot = (k: string) => k === 'good' ? 'good' : k === 'soso' ? 'good' : 'hard'
  const goals = activeGoalsOf(s, name)
  if (view === 'mobile') return (
    <main className="main-content work-page mobile-oneonone"><Heading title="구성원 모바일" description="원온원 전후 구성원이 직접 참여하는 경험입니다. 응답은 리더 화면에 바로 반영돼요." action={<Button variant="secondary" onClick={() => setView('leader')}>리더 화면으로</Button>} />
      <div className="condition-phone"><div className="phone-status"><span>9:41</span><span>● ● ▰</span></div><div className="condition-mobile-head"><strong>원온원 · {name}</strong><span>다음 미팅 · {mdw(o.next)}</span></div>
        <section><span>미팅 전 체크인</span><strong>오늘 업무 컨디션은 어떤가요?</strong><div className="emoji-options">{FACES.map(([k, emoji, label]) => <button type="button" className={cond === k ? 'selected' : ''} onClick={() => setCond(k)} key={k}><i>{emoji}</i><span>{label}</span></button>)}</div><textarea placeholder="리더에게 미리 전하고 싶은 이야기가 있나요?" value={msg} onChange={(e) => setMsg(e.target.value)} />
          {o.checkin !== null ? <span className="submitted"><CheckCircle2 size={17} /> 체크인을 보냈어요</span> : <Button variant="primary" onClick={() => { upd((x) => { x.checkin = 1; x.cond = { p: cond, o: cond, w: cond }; x.checkMsg = msg }); toast('체크인을 보냈어요.') }}>체크인 완료</Button>}</section>
        <section className="feedback-request"><Badge tone="indigo">미팅 후</Badge><strong>오늘 대화는 도움이 되었나요?</strong><p>응답은 다음 원온원을 더 좋게 만드는 데 사용돼요.</p>
          {o.fbSent ? <span className="submitted"><CheckCircle2 size={17} /> 소중한 의견을 보냈어요 ({o.fb}점)</span> : <><div className="feedback-scale">{[1, 2, 3, 4, 5].map((n) => <button type="button" className={fb === n ? 'selected' : ''} onClick={() => setFb(n)} key={n}>{n}</button>)}</div><Button variant="secondary" onClick={() => { upd((x) => { x.fb = fb; x.fbSent = true }); toast('피드백을 보냈어요.') }}>후기 보내기</Button></>}</section></div></main>
  )
  return (
    <main className="main-content work-page">
      <Heading title="원온원" description="대화를 준비하고 후속 실행까지 놓치지 않게 관리하세요." action={<div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <div style={{ width: 150 }}><Select value="" placeholder="+ 구성원 추가" onChange={(n) => { set((d) => { if (!d.oneOnOnes[n]) d.oneOnOnes[n] = { cycle: '격주', prev: TODAY, next: addDays(TODAY, 14), cond: { p: 'good', o: 'good', w: 'good' }, note: '', summary: null, memo: '', actions: [], checkin: null, checkMsg: '', checkSent: false, fb: null, fbMsg: '', fbSent: false } }); setName(n) }} options={s.members.filter((x) => !s.oneOnOnes[x.name] && !/CEO/.test(x.role)).map((x) => x.name)} /></div>
        <div className="view-switch"><button type="button" className="active">리더 화면</button><button type="button" onClick={() => setView('mobile')}>구성원 모바일</button></div></div>} />
      <div className="oneonone-layout">
        <aside className="member-list card"><div className="side-card-title"><strong>원온원 구성원</strong><Badge>{names.length}명</Badge></div>{names.map((n) => { const x = s.oneOnOnes[n]; return <button type="button" className={n === name ? 'selected' : ''} onClick={() => setName(n)} key={n}><Avatar name={n} tone={toneOf(n)} /><span><strong>{n}</strong><small>{x.cycle} · 이전 {md(x.prev)}</small></span><span><small>다음 미팅</small><strong>{md(x.next)}</strong></span></button> })}</aside>
        <section className="oneonone-note card">
          <div className="note-head"><div><Avatar name={name} tone={toneOf(name)} /><span><strong>{name}님과의 원온원</strong><small>{mdw(o.next)} · {m ? `${m.team} · ${m.role}` : ''}</small></span></div><div className="condition-dots"><span>개인 <i className={dot(o.cond.p)} /></span><span>조직 <i className={dot(o.cond.o)} /></span><span>업무 <i className={dot(o.cond.w)} /></span></div></div>
          <div className="note-tabs">{['노트', 'AI 요약'].map((item) => <button type="button" className={tab === item ? 'active' : ''} onClick={() => setTab(item)} key={item}>{item}{item === 'AI 요약' && <Sparkles size={12} />}</button>)}</div>
          {tab === 'AI 요약' ? <div className="ai-summary-content">{o.summary ? <><div className="summary-keywords"><span>주요 키워드</span><div>{o.summary.keywords.map((k) => <Badge tone="indigo" key={k}>{k}</Badge>)}</div></div><div className="topic-summary">{o.summary.topics.map((t) => <div key={t.t}><strong>{t.t}</strong><p>{t.p}</p></div>)}</div>
            <div style={{ marginTop: 10 }}><Button variant="secondary" onClick={() => { set((d) => { memberOf(d, name)?.timeline.unshift({ id: uid('tl'), type: '원온원', date: TODAY, title: o.summary!.topics[0]?.p.slice(0, 40) || '원온원 기록', text: o.summary!.keywords.join(' · '), source: `원온원 기록 · ${user}`, cap: '관심 업무', by: `${user} 확인`, confirmed: true }) }); toast('프로필 타임라인에 기록했어요.') }}>확인 후 프로필에 기록</Button></div></> : <div style={{ padding: 20 }}><Empty title="아직 요약이 없어요" text="노트를 작성한 뒤 ‘AI 요약’을 눌러 주세요." action={<Button variant="primary" disabled={noteDraft.trim().length < 10} onClick={() => { saveNote(); upd((x) => { x.note = noteDraft; x.summary = summarizeNote(noteDraft) }); toast('요약을 만들었어요.') }}><Sparkles size={14} /> AI 요약 만들기</Button>} /></div>}
            <div className="ai-boundary"><CircleAlert size={14} /> AI 요약과 원온원 기록은 평가 점수에 자동 반영되지 않아요.</div></div> :
            <textarea className="note-editor" style={{ width: '100%', border: 0, outline: 0, resize: 'vertical', font: 'inherit' }} value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} onBlur={saveNote} placeholder="이번 원온원에서 나눈 이야기를 적어요" />}
          <div className="question-card"><Sparkles size={16} /><span><strong>추천 질문</strong><p>{goals.length ? `최근 담당 목표가 ${goals.length}개예요. 목표 관련 질문을 살펴보세요.` : '담당 목표가 없어요. 관심 업무와 성장 방향을 물어보세요.'}</p>{qOpen ? <ol style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.8, fontSize: 12 }}>{[`${goals[0]?.name ?? '현재 업무'}에서 가장 막히는 지점은 무엇인가요?`, '지금 업무 중 더 맡고 싶은 일이 있나요?', '팀이나 제가 도울 수 있는 일이 있을까요?'].map((q) => <li key={q}>{q}</li>)}</ol> : <button type="button" onClick={() => setQOpen(true)}>질문 3개 보기 <ChevronRight size={13} /></button>}</span></div>
          <div className="private-note"><Lock size={14} /><div><span>나만 보는 비공개 메모</span><textarea placeholder="리더 개인 메모를 입력하세요" value={o.memo} onChange={(e) => upd((x) => { x.memo = e.target.value })} /></div></div>
          <div className="note-actions" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {o.actions.map((a) => <label key={a.id} style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, cursor: 'pointer' }}><input type="checkbox" checked={a.done} onChange={(e) => upd((x) => { x.actions.find((y) => y.id === a.id)!.done = e.target.checked })} /><span style={{ textDecoration: a.done ? 'line-through' : 'none' }}>{a.text}</span><button type="button" aria-label="삭제" onClick={() => upd((x) => { x.actions = x.actions.filter((y) => y.id !== a.id) })}>✕</button></label>)}
            <input placeholder="실행 항목 입력 후 Enter" value={act} style={{ flex: 1, minWidth: 160, height: 34, padding: '0 10px', border: '1px solid var(--border-strong)', borderRadius: 6, font: 'inherit' }} onChange={(e) => setAct(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && act.trim()) { upd((x) => { x.actions.push({ id: uid('a'), text: act.trim(), done: false }) }); setAct('') } }} />
            <Button variant="secondary" disabled={!act.trim()} onClick={() => { upd((x) => { x.actions.push({ id: uid('a'), text: act.trim(), done: false }) }); setAct('') }}><Plus size={14} /> 실행 항목 추가</Button>
            <Button variant="primary" disabled={!noteDraft.trim()} onClick={() => { upd((x) => { x.note = noteDraft; x.prev = TODAY; x.next = addDays(TODAY, cycleDays) }); toast(`기록을 완료했어요. 다음 원온원은 ${mdw(addDays(TODAY, cycleDays))}예요.`) }}><Check size={14} /> 기록 완료</Button></div>
        </section>
        <aside className="reference-panel card"><div className="reference-tabs">{['히스토리', '목표', '평가', '정보'].map((item) => <button type="button" className={refTab === item ? 'active' : ''} onClick={() => setRefTab(item)} key={item}>{item}</button>)}</div>
          {refTab === '정보' && <><div className="person-insight"><span>주기</span><div style={{ display: 'flex', gap: 6 }}><Select value={o.cycle} onChange={(v) => upd((x) => { x.cycle = v })} options={['매주', '격주', '매월']} /></div></div><div className="person-insight"><span>다음 원온원</span><input type="date" value={o.next} onChange={(e) => upd((x) => { x.next = e.target.value })} style={{ height: 34, padding: '0 8px', border: '1px solid var(--border-strong)', borderRadius: 6, font: 'inherit' }} /></div><div className="person-insight"><span>컨디션 체크인</span><div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>{o.checkin !== null ? <Badge tone="indigo">응답 완료{o.checkMsg && ` · “${o.checkMsg}”`}</Badge> : o.checkSent ? <Badge tone="warning">응답 대기</Badge> : <Badge>미요청</Badge>}<Button variant="secondary" onClick={() => { upd((x) => { x.checkSent = true }); toast(`${name}님에게 체크인을 요청했어요.`) }}><Send size={13} /> 요청</Button></div></div>
            <div className="person-insight"><span>강점</span><p>{m?.strengths || (m?.comps.slice(0, 3).map((c) => c.name).join(' · ') ?? '-')}</p></div><div className="person-insight"><span>관심 있는 업무</span><p>{m?.interest || '아직 공유된 관심 업무가 없어요.'}</p></div>{m && <div className="person-insight"><span>동기 요소</span><div>{(m.motivation.length ? m.motivation : ['명확한 목표']).map((x) => <Badge key={x}>{x}</Badge>)}</div></div>}</>}
          {refTab === '히스토리' && <div className="person-insight"><span>최근 타임라인</span>{(m?.timeline ?? []).slice(0, 4).map((t) => <p key={t.id}>• {ymd(t.date)} {t.title}</p>)}{!m?.timeline.length && <p>기록이 없어요.</p>}</div>}
          {refTab === '목표' && <div className="person-insight"><span>진행 중 목표</span>{goals.map((g) => <p key={g.id}>• {g.name} ({goalProgress(s.goals, g)}%)</p>)}{!goals.length && <p>진행 중 목표가 없어요.</p>}<Button variant="secondary" onClick={() => go('목표')}>목표 보기</Button></div>}
          {refTab === '평가' && <div className="person-insight"><span>평가 기록</span>{(m?.evals ?? []).map((e) => <p key={e.period}>• {e.period} · {e.overall}</p>)}{!m?.evals.length && <p>평가 기록이 없어요.</p>}</div>}
          <div className="reference-source"><CircleAlert size={14} /><span>구성원이 직접 입력했거나 원온원에서 공유하고 저장에 동의한 정보예요.</span></div><div style={{ padding: '10px 0' }}><Button variant="secondary" onClick={() => go('프로필', { name })}>프로필 열기</Button></div></aside>
      </div>
    </main>
  )
}

/* ───────── 미팅 ───────── */
function MeetingModal({ m, onClose }: { m?: Meeting; onClose: () => void }) {
  const { s, set, toast } = useApp()
  const [f, setF] = useState<Meeting>(m ?? { id: uid('mt'), title: '', date: addDays(TODAY, 1), time: '10:00', dur: 30, repeat: '없음', days: [], attendees: [], notes: '', recording: false, summary: null })
  const conflict = f.attendees.filter((n) => s.meetings.some((x) => x.id !== f.id && x.date === f.date && x.time === f.time && x.attendees.includes(n)))
  return (
    <Modal title={m ? '미팅 수정' : '미팅 만들기'} onClose={onClose} actions={<><Button onClick={onClose}>취소</Button><Button variant="primary" disabled={!f.title.trim() || !f.attendees.length} onClick={() => { set((d) => { const i = d.meetings.findIndex((x) => x.id === f.id); const v = { ...f, unscheduled: false }; if (i >= 0) d.meetings[i] = v; else d.meetings.push(v) }); toast('저장했어요.'); onClose() }}>저장</Button></>}>
      <Field label="제목" required><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <div className="grid-two"><Field label="날짜"><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field><Field label="시간"><input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></Field>
        <Field label="길이"><Select value={String(f.dur)} onChange={(v) => setF({ ...f, dur: +v })} options={[{ value: '30', label: '30분' }, { value: '60', label: '60분' }, { value: '90', label: '90분' }]} /></Field><Field label="반복"><Select value={f.repeat} onChange={(v) => setF({ ...f, repeat: v as Meeting['repeat'] })} options={['없음', '매일', '매주', '매월']} /></Field></div>
      <Field label="참석자" required><div className="x-pill-btns">{['정하늘', '박지민', '서현우', '최유진', '이준호', '장예림', '윤가은', '김하린', '박다은', '한민재'].map((n) => <Chip key={n} on={f.attendees.includes(n)} onClick={() => setF({ ...f, attendees: f.attendees.includes(n) ? f.attendees.filter((x) => x !== n) : [...f.attendees, n] })}>{n}</Chip>)}</div></Field>
      {conflict.length > 0 && <Notice tone="warn">{conflict.join(', ')}님은 같은 시간에 다른 미팅이 있어요.</Notice>}
    </Modal>
  )
}

const extractActions = (notes: string, attendees: string[]) => notes.split('\n').map((l) => l.trim()).filter((l) => /(하기로|작성|공유|준비|정리|확인|검토|제출)/.test(l)).slice(0, 5).map((l) => { const owner = attendees.find((a) => l.includes(a)) ?? attendees[0] ?? ''; return { id: uid('a'), text: l.replace(owner, '').replace(/^[이가은는\s]+/, '').replace(/(하기로 했습니다|했습니다)\.?$/, '').trim() || l, owner, due: addDays(TODAY, 7), state: '제안' as const } })
/* ───────── 미팅 ───────── */
export function MeetingsPage() {
  const { s, set, toast, route } = useApp()
  const [tab, setTab] = useState('예정')
  const [sel, setSel] = useState<string | undefined>(route.params.id ?? s.meetings[0]?.id)
  const [modal, setModal] = useState<null | 'new' | Meeting>(null)
  const [del, setDel] = useState<Meeting | null>(null)
  const [slots, setSlots] = useState<{ date: string; time: string }[] | null>(null)
  const inTab = (m: Meeting, t: string) => t === '예정' ? !m.unscheduled && m.date >= TODAY && !m.summary : t === '지난' ? !m.unscheduled && (m.date < TODAY || !!m.summary) : !!m.unscheduled
  const list = s.meetings.filter((m) => inTab(m, tab)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const cur = s.meetings.find((m) => m.id === sel)
  const upd = (fn: (m: Meeting) => void) => cur && set((d) => { fn(d.meetings.find((m) => m.id === cur.id)!) })
  const findSlots = (m: Meeting) => { const out: { date: string; time: string }[] = []; for (let i = 1; i <= 7 && out.length < 3; i++) { const dt = addDays(TODAY, i); const w = new Date(dt + 'T00:00:00').getDay(); if (w === 0 || w === 6) continue; for (const t of ['10:00', '14:00', '16:00']) { if (!s.meetings.some((x) => x.date === dt && x.time === t && x.attendees.some((a) => m.attendees.includes(a))) && out.length < 3) { out.push({ date: dt, time: t }); break } } } return out }
  const groups = [...new Set(list.map((m) => m.date))]
  const step = !cur ? 0 : cur.summary ? 2 : cur.notes.trim() ? 1 : 0
  return (
    <main className="main-content work-page"><Heading title="미팅" description="반복 일정부터 대화 기록과 실행 항목까지 연결하세요." action={<Button variant="primary" onClick={() => setModal('new')}><Plus size={15} /> 미팅 만들기</Button>} />
      <div className="meeting-tabs">{['예정', '지난', '일정 미정'].map((item) => <button type="button" className={tab === item ? 'active' : ''} onClick={() => setTab(item)} key={item}>{item}<Badge>{s.meetings.filter((m) => inTab(m, item === '일정 미정' ? '미확정' : item)).length}</Badge></button>)}</div>
      <div className="meetings-layout">
        <aside className="meeting-list card">{list.length === 0 && <Empty title="미팅이 없어요" />}{(tab === '일정 미정' ? [''] : groups).map((day) => <div key={day}>{day && <div className="meeting-day"><strong>{mdw(day)}{day === TODAY && ' · 오늘'}</strong><span>{list.filter((m) => m.date === day).length}개 일정</span></div>}{list.filter((m) => !day || m.date === day).map((m) => <button type="button" className={sel === m.id ? 'selected' : ''} onClick={() => { setSel(m.id); setSlots(null) }} key={m.id}><span className="meeting-time">{m.unscheduled ? '일정 조율 필요' : `${m.time}–${(() => { const t = +m.time.slice(0, 2) * 60 + +m.time.slice(3) + m.dur; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` })()}`}</span><strong>{m.title}</strong><small>{m.attendees.slice(0, 2).join(', ')}{m.attendees.length > 2 && ` 외 ${m.attendees.length - 2}명`}</small>{m.summary ? <Badge tone="ai">요약</Badge> : <Badge tone="indigo"><Cloud size={10} /> 캘린더 연동</Badge>}</button>)}</div>)}</aside>
        {cur ? <section className="meeting-detail card"><div className="meeting-detail-head"><div><strong>{cur.title}</strong><span>{cur.unscheduled ? '일정 미정' : `${cur.repeat !== '없음' ? `${cur.repeat} ${dow(cur.date)}요일` : mdw(cur.date)} ${cur.time} · ${cur.dur}분`}</span></div><MoreMenu items={[{ label: '편집', onClick: () => setModal(cur) }, { label: '삭제', danger: true, onClick: () => setDel(cur) }]} /></div>
          <div className="repeat-settings"><div><span>반복</span><div>{['없음', '매일', '매주', '매월'].map((item) => <button type="button" className={cur.repeat === item ? 'active' : ''} onClick={() => upd((m) => { m.repeat = item as Meeting['repeat'] })} key={item}>{item}</button>)}</div></div><div><span>요일</span><button type="button" className="day-selected">{dow(cur.date)}</button></div><div><span>시간</span><strong>{cur.time}</strong></div><div><span>참여자</span><div className="avatar-stack">{cur.attendees.slice(0, 4).map((n) => <Avatar key={n} name={n} tone={toneOf(n)} />)}</div></div></div>
          {cur.unscheduled ? <div style={{ padding: 20 }}><Notice>참석자 {cur.attendees.join(', ')}의 일정을 확인해 가능한 시간을 찾아요.</Notice><div style={{ margin: '12px 0' }}><Button variant="primary" onClick={() => setSlots(findSlots(cur))}>가능한 시간 찾기</Button></div>{slots?.map((sl) => <button type="button" className="subgoal" style={{ width: '100%' }} key={sl.date + sl.time} onClick={() => { upd((m) => { m.date = sl.date; m.time = sl.time; m.unscheduled = false }); toast('일정을 확정했어요.'); setSlots(null); setTab('예정') }}><CalendarDays size={14} /><strong>{mdw(sl.date)} {sl.time}</strong><span>모두 가능</span></button>)}</div> : <>
            <div className="meeting-flow"><button type="button" className={step >= 0 ? 'done' : ''}><MessageSquareText size={16} /><span><strong>대화 기록하기</strong><small>회의 내용을 함께 기록해요</small></span>{step >= 1 && <CheckCircle2 size={15} />}</button><ArrowRight size={16} /><button type="button" className={step >= 1 ? 'done' : ''} disabled={cur.notes.trim().length < 10} onClick={() => { const acts = extractActions(cur.notes, cur.attendees); upd((m) => { m.summary = { text: cur.notes.split('\n').slice(0, 2).join(' '), actions: acts } }); toast(acts.length ? `후속 업무 ${acts.length}개를 찾았어요.` : '요약을 만들었어요.') }}><Sparkles size={16} /><span><strong>AI 요약하기</strong><small>기록을 주제별로 정리해요</small></span>{step >= 2 && <CheckCircle2 size={15} />}</button></div>
            <div className="collab-note"><div className="collab-toolbar"><span>공동 편집 중</span><div>{!cur.recording ? <Button variant="secondary" onClick={() => { upd((m) => { m.recording = true }); toast('녹음을 시작했어요. (데모)') }}><Mic size={13} /> 녹음 시작</Button> : <Button variant="danger" onClick={() => { upd((m) => { m.recording = false; if (!m.notes.trim()) m.notes = '데모 녹취: 이번 주 지표 리뷰를 진행했습니다.\n담당자가 대시보드를 업데이트하기로 했습니다.\n다음 주까지 실험 결과를 정리해 공유합니다.' }); toast('녹음을 마치고 노트에 옮겼어요.') }}><Square size={13} /> 녹음 종료</Button>}{cur.recording && <Badge tone="danger">● 녹음 중</Badge>}</div></div>
              <textarea style={{ width: '100%', minHeight: 130, border: 0, outline: 0, resize: 'vertical', font: 'inherit', padding: 14, lineHeight: 1.7 }} placeholder="미팅 내용을 기록하세요" value={cur.notes} onChange={(e) => upd((m) => { m.notes = e.target.value })} /></div>
            {cur.summary && <div className="meeting-summary"><Badge tone="ai"><Sparkles size={11} /> AI 요약</Badge><strong>주요 논의 내용</strong><p>{cur.summary.text || '요약할 내용이 짧아요.'}</p><div className="action-suggestions">{cur.summary.actions.length === 0 && <p>추출된 후속 업무가 없어요.</p>}{cur.summary.actions.map((a) => <div key={a.id}><CheckCircle2 size={15} /><span><strong>{a.text}</strong><small>담당 후보: {a.owner} · ~{md(a.due)}</small></span>
              {a.state === '제안' ? <div style={{ display: 'flex', gap: 6 }}><Button variant="secondary" onClick={() => { set((d) => { d.todos.unshift({ id: uid('td'), group: '높음', title: a.text, source: '미팅 기록', time: '오늘', kind: 'meeting', detail: `${cur.title}에서 나온 후속 업무예요.`, quote: `“${a.text}”`, status: '저장됨' }); d.meetings.find((x) => x.id === cur.id)!.summary!.actions.find((x) => x.id === a.id)!.state = 'todo' }); toast('할 일로 저장했어요.') }}>할 일 요청하기</Button><Button variant="secondary" onClick={() => { set((d) => { d.goals.push({ id: uid('g'), parent: null, level: 'child', name: a.text, owner: a.owner, cycle: '2026 하반기', end: a.due, progress: 0, status: '진행 중 · 좋음', desc: `${cur.title}에서 만든 목표예요.`, files: [], approval: [], open: true }); d.meetings.find((x) => x.id === cur.id)!.summary!.actions.find((x) => x.id === a.id)!.state = 'goal' }); toast('목표로 추가했어요.') }}>목표와 연결하기</Button></div> : <Badge tone="indigo">{a.state === 'todo' ? '할 일로 저장됨' : '목표로 추가됨'}</Badge>}</div>)}</div>
              <div className="next-meeting"><CalendarDays size={16} />{cur.next ? <><span><strong>다음 미팅 제안</strong>{mdw(cur.next.date)} {cur.next.time} · {cur.next.note}</span>{cur.next.confirmed ? <Badge tone="indigo">확정</Badge> : <Button variant="primary" onClick={() => { set((d) => { const m = d.meetings.find((x) => x.id === cur.id)!; m.next!.confirmed = true; d.meetings.push({ ...structuredClone(m), id: uid('mt'), date: m.next!.date, time: m.next!.time, notes: '', summary: null, next: undefined, recording: false }) }); toast('다음 미팅을 만들었어요.') }}>일정 확정</Button>}</> : <><span><strong>다음 미팅 제안</strong>참석자 모두 가능한 시간을 찾아드려요.</span><Button variant="primary" onClick={() => { const sl = findSlots(cur)[0]; if (!sl) return; upd((m) => { m.next = { ...sl, note: '모든 참석자 가능', confirmed: false } }); toast('가능한 시간을 제안했어요.') }}>시간 제안</Button></>}</div></div>}</>}
        </section> : <section className="meeting-detail card"><Empty title="미팅을 선택하세요" /></section>}
      </div>
      {modal && <MeetingModal m={modal === 'new' ? undefined : modal} onClose={() => setModal(null)} />}
      {del && <Confirm tone="danger" title="미팅을 삭제할까요?" text="삭제하면 되돌릴 수 없어요." confirmLabel="삭제" onClose={() => setDel(null)} onConfirm={() => { set((d) => { d.meetings = d.meetings.filter((m) => m.id !== del.id) }); setSel(undefined); toast('삭제했어요.') }} />}
    </main>
  )
}

/* ───────── 오늘의 할 일 ───────── */
const SRC_ICON = (k: string, size = 15) => k === 'message' ? <MessageCircle size={size} /> : k === 'doc' || k === 'meeting' ? <FileText size={size} /> : k === 'goal' ? <Target size={size} /> : <Flag size={size} />
export function TodosPage() {
  const { s, set, toast, go } = useApp()
  const [tab, setTab] = useState('제안')
  const [sel, setSel] = useState<string | undefined>()
  const [confirm, setConfirm] = useState(false)
  const [add, setAdd] = useState(false)
  const [nt, setNt] = useState({ title: '', group: '보통' })
  const list = s.todos.filter((t) => tab === '제안' ? t.status === '제안' : tab === '내 할 일' ? t.status === '저장됨' : t.status === '완료')
  const cur = s.todos.find((t) => t.id === sel && list.includes(t)) ?? list[0]
  const setSt = (id: string, st: Todo['status']) => set((d) => { d.todos.find((t) => t.id === id)!.status = st })
  const run = (t: Todo) => {
    if (t.kind === 'goal') go('목표'); else if (t.kind === 'oneonone') go('원온원')
    else { set((d) => { d.todos.find((x) => x.id === t.id)!.status = '완료'; if (t.kind === 'message') d.feed.unshift({ id: uid('f'), text: `메시지를 보냈어요: ${t.title}`, at: nowStamp() }); if (t.kind === 'approval') d.feed.unshift({ id: uid('f'), text: `결재를 승인했어요: ${t.title}`, at: nowStamp() }) }); toast(t.kind === 'message' ? '메시지를 보내고 완료 처리했어요.' : t.kind === 'approval' ? '승인하고 완료 처리했어요.' : '완료 처리했어요.') }
  }
  const risky = cur && (cur.kind === 'message' || cur.kind === 'approval')
  return (
    <main className="main-content work-page"><Heading title="오늘의 할 일" description="흩어진 업무 신호를 모아 지금 해야 할 일을 제안해요." action={<div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><div className="segmented">{['제안', '내 할 일', '완료'].map((t) => <button type="button" className={tab === t ? 'active' : ''} onClick={() => setTab(t)} key={t}>{t} {s.todos.filter((x) => (t === '제안' ? x.status === '제안' : t === '내 할 일' ? x.status === '저장됨' : x.status === '완료')).length}</button>)}</div><Button variant="secondary" onClick={() => setAdd(true)}><Plus size={14} /> 직접 추가</Button></div>} />
      <div className="today-layout">
        <section className="today-list card">{list.length === 0 && <Empty title={tab === '제안' ? '새로운 제안이 없어요' : tab === '내 할 일' ? '저장한 할 일이 없어요' : '완료한 일이 없어요'} />}{(['긴급', '높음', '보통'] as const).map((group) => { const items = list.filter((t) => t.group === group); return items.length ? <div className="todo-group" key={group}><div className="todo-group-head"><span className={`priority-dot priority-${group}`} />{group}<Badge>{items.length}</Badge></div>{items.map((t) => <button type="button" className={cur?.id === t.id ? 'selected' : ''} onClick={() => setSel(t.id)} key={t.id}><span className="todo-source-icon">{SRC_ICON(t.kind)}</span><span><strong>{t.title}</strong><small>{t.source} · {t.time}</small></span><ChevronRight size={15} /></button>)}</div> : null })}</section>
        {cur ? <aside className="today-detail card"><div className="today-detail-head"><div className="todo-source-icon">{SRC_ICON(cur.kind, 16)}</div><div><Badge tone="ai">{cur.status === '제안' ? 'AI 제안' : cur.status}</Badge><strong>{cur.title}</strong></div><MoreMenu items={[...(cur.status === '제안' ? [{ label: '제안 숨기기', onClick: () => { set((d) => { d.todos = d.todos.filter((x) => x.id !== cur.id) }); toast('제안을 숨겼어요.') } }] : []), ...(cur.status === '완료' ? [{ label: '되돌리기', onClick: () => setSt(cur.id, '저장됨') }] : []), ...(cur.status === '저장됨' ? [{ label: '완료로 표시', onClick: () => setSt(cur.id, '완료') }] : [])]} /></div>
          <div className="today-detail-section"><span>제안 내용</span><p>{cur.detail}</p></div>
          <div className="today-detail-section"><span>우선순위</span><div className="priority-select">{(['긴급', '높음', '보통'] as const).map((item) => <button type="button" className={cur.group === item ? 'active' : ''} onClick={() => set((d) => { d.todos.find((x) => x.id === cur.id)!.group = item })} key={item}>{item}</button>)}</div></div>
          <div className="today-detail-section"><span>연결 출처</span><div className="source-preview"><MessageSquareText size={16} /><div><strong>{cur.source}</strong><p>{cur.quote}</p><small>{cur.target ?? cur.time}</small></div></div></div>
          <div className="today-actions">{cur.status === '완료' ? <span className="complete-message"><CheckCircle2 size={16} /> 실행을 완료했어요</span> : <>{cur.status === '제안' && <Button variant="secondary" onClick={() => { setSt(cur.id, '저장됨'); toast('내 할 일에 저장했어요.') }}>할 일로 저장</Button>}<Button variant="primary" onClick={() => risky ? setConfirm(true) : run(cur)}>{cur.kind === 'message' ? <Send size={14} /> : <Check size={14} />} {cur.kind === 'message' ? '메시지 보내기' : cur.kind === 'approval' ? '승인하기' : cur.kind === 'goal' ? '목표 열기' : cur.kind === 'oneonone' ? '원온원 열기' : '지금 완료'}</Button></>}</div>
        </aside> : <aside className="today-detail card"><Empty title="선택한 할 일이 없어요" /></aside>}
      </div>
      {confirm && cur && <div className="confirm-overlay"><div className="confirm-modal card"><div className="confirm-alert"><CircleAlert size={22} /></div><strong>{cur.kind === 'message' ? '메시지를 전송할까요?' : '결재를 승인할까요?'}</strong><p>{cur.kind === 'message' ? '전송 후에는 상대방에게 즉시 전달되어 되돌리기 어려워요.' : '승인하면 요청자에게 즉시 전달되며 되돌리기 어려워요.'}</p><div className="confirm-summary"><span>대상<strong>{cur.title}</strong></span><span>출처<strong>{cur.source}</strong></span></div><div><Button variant="secondary" onClick={() => setConfirm(false)}>취소</Button><Button variant="primary" onClick={() => { setConfirm(false); run(cur) }}>{cur.kind === 'message' ? '확인하고 전송' : '확인하고 승인'}</Button></div></div></div>}
      {add && <Modal title="할 일 직접 추가" onClose={() => setAdd(false)} actions={<><Button onClick={() => setAdd(false)}>취소</Button><Button variant="primary" disabled={!nt.title.trim()} onClick={() => { set((d) => { d.todos.unshift({ id: uid('td'), group: nt.group as '보통', title: nt.title, source: '직접 추가', time: '오늘', kind: 'manual', detail: '직접 추가한 할 일이에요.', quote: '“직접 추가”', status: '저장됨' }) }); toast('추가했어요.'); setAdd(false); setNt({ title: '', group: '보통' }); setTab('내 할 일') }}>추가</Button></>}><Field label="할 일"><input value={nt.title} onChange={(e) => setNt({ ...nt, title: e.target.value })} /></Field><Field label="우선순위"><Select value={nt.group} onChange={(v) => setNt({ ...nt, group: v })} options={['긴급', '높음', '보통']} /></Field></Modal>}
    </main>
  )
}

export default function WorkPage({ page }: { page: string }) {
  if (page === '구성원 업무 배정') return <AssignmentPage />
  if (page === '원온원') return <OneOnOnePage />
  if (page === '미팅') return <MeetingsPage />
  if (page === '오늘의 할 일') return <TodosPage />
  return <GoalsPage />
}
export const _u = { Chip, ArrowRight, Calendar: CalendarDays, aiQuestions, jobOf, ChevronDown }
