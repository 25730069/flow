import { useEffect, useMemo, useRef, useState } from 'react'
import logoIcon from './assets/logo-symbol.svg'
import logoFlow from './assets/logo-flow.svg'
import { ArrowRight, Bell, BriefcaseBusiness, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, ClipboardCheck, FileText, Gauge, Home, Lightbulb, Menu, MessageSquareText, Network, RotateCcw, Search, Settings, Sparkles, Target, UserCheck, Users, X, type LucideIcon } from 'lucide-react'
import { Avatar, Badge, Button, Checkbox, Empty, MoreMenu, toneOf } from './ui'
import { Chip, Notice } from './kit'
import { ROLES, ROLE_USER, TODAY, TASK_KEYS, addRec, candOf, diffDays, dow, jobOf, joinerPhase, memberOf, nowStamp, taskRows, uid, useApp, weekStart, addDays, type Role, type TaskKey } from './store'
import { moveCand, nextStage } from './actions'
import { CandidateDetail, CandidatesList, EvaluatorModal, InterviewModal, InterviewSchedule, MoveModal } from './Candidates'
import { JobsPage, MailPage, TemplatesPage } from './Recruit'
import IntegrationPage from './Integration'
import ComparePage from './Compare'
import SchedulePage from './Schedule'
import { analyze } from './fit'
import AnalyticsPage from './Analytics'
import OnboardPage from './Onboard'
import WorkPage from './Work'
import PeoplePage from './People'

const navigation: { label: string; icon: LucideIcon; children?: string[] }[] = [
  { label: '홈', icon: Home },
  { label: '채용', icon: BriefcaseBusiness, children: ['공고', '지원자', '지원자 비교', '면접 일정', '채용 연동'] },
  { label: '채용 분석', icon: Gauge },
  { label: '온보딩', icon: UserCheck, children: ['입사자', '입사 전 준비', '업무 배정', '입사자 모바일'] },
  { label: '업무 관리', icon: ClipboardCheck, children: ['목표', '구성원 업무 배정', '근무·일정', '원온원', '미팅', '오늘의 할 일'] },
  { label: '구성원', icon: Users, children: ['프로필', '조직도'] },
  { label: '인사이트', icon: Lightbulb },
  { label: '설정', icon: Settings, children: ['권한·데이터', '평가 템플릿', '메일'] },
]
const roleMenu: Record<Role, string[]> = {
  'HR 담당자': ['홈', '채용', '채용 분석', '온보딩', '업무 관리', '구성원', '인사이트', '설정'],
  '채용 담당자': ['홈', '채용', '채용 분석', '구성원'],
  팀장: ['홈', '온보딩', '업무 관리', '구성원', '인사이트'],
  구성원: ['홈', '업무 관리', '구성원'],
}
const HIDDEN = ['입사자 모바일', '조직도', '인사이트', '지원자 비교']
const memberChildren: Record<Role, string[]> = { 'HR 담당자': [], '채용 담당자': [], 팀장: [], 구성원: ['목표', '원온원', '미팅', '오늘의 할 일', '프로필'] }
const parentOf = (page: string) => navigation.find((n) => n.label === page || n.children?.includes(page))?.label ?? '홈'
const firstChild = (label: string) => navigation.find((n) => n.label === label)?.children?.[0] ?? label
const allPages = navigation.flatMap((n) => [n.label, ...(n.children ?? [])])

function Sidebar({ page, role, open, onNavigate, onClose }: { page: string; role: Role; open: boolean; onNavigate: (label: string) => void; onClose: () => void }) {
  return (
    <aside className={`sidebar ${open ? 'mobile-open' : ''}`}>
      <div className="brand"><img className="brand-logo-img" src={logoFlow} alt="flow" /><button type="button" className="sidebar-close" aria-label="메뉴 닫기" onClick={onClose}><X size={18} /></button></div>
      <nav className="sidebar-nav" aria-label="주요 메뉴">
        {navigation.filter((i) => roleMenu[role].includes(i.label) && !HIDDEN.includes(i.label)).map((item) => {
          const Icon = item.icon
          const kids = item.children?.filter((c) => !HIDDEN.includes(c) && (role !== '구성원' || memberChildren[role].includes(c)))
          const active = page === item.label || !!item.children?.includes(page)
          return (
            <div className="nav-group" key={item.label}>
              <button type="button" className={`nav-item ${active ? 'active' : ''}`} onClick={() => onNavigate(kids?.[0] ?? item.label)}><Icon size={19} /><span>{item.label}</span>{kids && <ChevronDown size={14} className="nav-chevron" />}</button>
              {kids && active && <div className="subnav">{kids.map((c) => <button type="button" key={c} onClick={() => onNavigate(c)} className={page === c ? 'selected' : ''}>{c}</button>)}</div>}
            </div>
          )
        })}
      </nav>
      <div className="sidebar-footer"><div className="trial-copy"><span>도입 42일째</span><strong>팀의 흐름이 쌓이고 있어요</strong></div><div className="trial-track"><span /></div></div>
    </aside>
  )
}

function CommandPalette({ onClose }: { onClose: () => void }) {
  const { s, go } = useApp()
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState(0)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  const items = useMemo(() => {
    const out: { label: string; hint: string; run: () => void }[] = []
    allPages.filter((p) => !['채용', '온보딩', '업무 관리', '구성원'].includes(p)).forEach((p) => out.push({ label: p, hint: '페이지', run: () => go(p) }))
    s.cands.filter((c) => !c.deleted).forEach((c) => out.push({ label: c.name, hint: `지원자 · ${jobOf(s, c.jobId)?.title} · ${c.status === 'active' ? c.stage : c.result}`, run: () => go('지원자', { id: c.id }) }))
    s.jobs.forEach((j) => out.push({ label: j.title, hint: `공고 · ${j.team}`, run: () => go('지원자', { job: j.id }) }))
    s.joiners.forEach((j) => out.push({ label: j.name, hint: `입사자 · ${j.team}`, run: () => go('입사자', { id: j.id }) }))
    s.members.forEach((m) => out.push({ label: m.name, hint: `구성원 · ${m.team} · ${m.role}`, run: () => go('프로필', { name: m.name }) }))
    s.meetings.forEach((m) => out.push({ label: m.title, hint: '미팅', run: () => go('미팅', { id: m.id }) }))
    return out
  }, [s, go])
  const res = (q ? items.filter((i) => (i.label + i.hint).toLowerCase().includes(q.toLowerCase())) : items.slice(0, 9)).slice(0, 12)
  return (
    <div className="tf-cmd" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div>
        <input ref={ref} value={q} placeholder="이름, 공고, 업무, 페이지 검색" onChange={(e) => { setQ(e.target.value); setIdx(0) }}
          onKeyDown={(e) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowDown') { e.preventDefault(); setIdx(Math.min(res.length - 1, idx + 1)) } if (e.key === 'ArrowUp') { e.preventDefault(); setIdx(Math.max(0, idx - 1)) } if (e.key === 'Enter' && res[idx]) { res[idx].run(); onClose() } }} />
        <ul>{res.length === 0 ? <li style={{ padding: 18 }} className="x-muted">검색 결과가 없어요</li> : res.map((r, i) => <li key={r.label + r.hint}><button type="button" className={i === idx ? 'on' : ''} onMouseEnter={() => setIdx(i)} onClick={() => { r.run(); onClose() }}><span>{r.label}</span><small>{r.hint}</small></button></li>)}</ul>
      </div>
    </div>
  )
}

function Topbar({ onMenu, onSearch }: { onMenu: () => void; onSearch: () => void }) {
  const { s, set, go, reset } = useApp()
  const [open, setOpen] = useState(false)
  const [bell, setBell] = useState(false)
  const unread = Math.max(0, s.feed.length - s.feedRead)
  const wrap = useRef<HTMLDivElement>(null)
  useEffect(() => { const h = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) { setOpen(false); setBell(false) } }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h) }, [])
  const user = ROLE_USER[s.role]
  return (
    <header className="topbar">
      <Button variant="ghost" className="mobile-menu" ariaLabel="메뉴 열기" onClick={onMenu}><Menu size={20} /></Button>
      <button type="button" className="search-box" onClick={onSearch} style={{ textAlign: 'left' }}><Search size={18} /><span style={{ flex: 1 }}>이름, 공고, 업무 검색</span><kbd>⌘ K</kbd></button>
      <div className="topbar-actions" ref={wrap}>
        <div style={{ position: 'relative' }}>
          <button type="button" className="icon-button" aria-label="알림" onClick={() => { setBell(!bell); setOpen(false) }}><Bell size={20} />{unread > 0 && <span className="notification-dot" />}</button>
          {bell && <div className="tf-pop"><header><strong>알림 {unread > 0 && <Badge tone="indigo">{unread}</Badge>}</strong><button type="button" className="x-chip" onClick={() => set((d) => { d.feedRead = d.feed.length })}>모두 읽음</button></header>
            <ul>{s.feed.slice(0, 12).map((f, i) => <li key={f.id} className={i < unread ? 'unread' : ''} onClick={() => { setBell(false); if (f.to) go(f.to) }}>{f.text}<small>{f.at}{f.to ? ` · ${f.to}` : ''}</small></li>)}</ul></div>}
        </div>
        <div className="divider" />
        <div className="role-switcher">
          <button type="button" className="role-button" onClick={() => { setOpen(!open); setBell(false) }}><Avatar name={user} /><span className="role-text"><small>역할 전환</small><strong>{s.role}</strong></span><ChevronDown size={16} /></button>
          {open && <div className="role-menu"><div className="role-menu-title">역할 전환 (데모)</div>
            {ROLES.map((r) => <button type="button" key={r} className={s.role === r ? 'selected' : ''} onClick={() => { set((d) => { d.role = r }); setOpen(false); go('홈') }}><span>{r}</span>{s.role === r && <Check size={16} />}</button>)}
            <div style={{ borderTop: '1px solid var(--border)', margin: '6px 0' }} />
            <button type="button" onClick={() => { setOpen(false); reset() }}><span className="x-row" style={{ gap: 6 }}><RotateCcw size={14} />데모 초기화</span></button></div>}
        </div>
      </div>
    </header>
  )
}

const taskMeta: Record<TaskKey, { description: string; icon: LucideIcon; accent: string; section: string }> = {
  '평가자 지정': { description: '평가자가 없는 지원자가 있어요', icon: UserCheck, accent: 'indigo', section: '지원자' },
  '면접 일정 만들기': { description: '후보자와 가능한 시간을 조율해 주세요', icon: CalendarDays, accent: 'teal', section: '면접 일정' },
  '전형 단계 변경': { description: '평가가 완료된 지원자를 확인해 주세요', icon: ChevronRight, accent: 'blue', section: '지원자' },
  '업무 배정 미확정': { description: '입사 전 업무 배정을 확정해 주세요', icon: ClipboardCheck, accent: 'amber', section: '업무 배정' },
  '원온원 미작성': { description: '지난 원온원 기록이 비어 있어요', icon: MessageSquareText, accent: 'rose', section: '원온원' },
}

function HomeDashboard() {
  const { s, set, go, toast, user } = useApp()
  const role = s.role
  const [aiModal, setAi] = useState(false)
  const counts = TASK_KEYS.map((k) => ({ k, rows: taskRows(s, k) }))
  const total = counts.reduce((a, c) => a + c.rows.length, 0)
  const ws = weekStart(TODAY)
  const weekIv = s.interviews.filter((i) => i.date >= ws && i.date <= addDays(ws, 6) && !i.done).length
  const todayIv = s.interviews.filter((i) => i.date === TODAY).length
  const onboarding = s.joiners.filter((j) => !j.completed).length
  const pending = s.tasks.filter((t) => t.state === '제안')
  const sug = pending[0]
  const sugJ = sug && s.joiners.find((j) => j.id === sug.joinerId)
  const park = s.joiners.find((j) => j.id === 'jn-park') ?? s.joiners[0]
  const parkCand = park?.candId ? candOf(s, park.candId) : undefined
  const parkTasks = s.tasks.filter((t) => t.joinerId === park?.id)
  const events = [
    ...s.interviews.filter((i) => i.date === TODAY).map((i) => ({ time: i.time, text: `${candOf(s, i.candId)?.name} · ${i.round ?? i.stage}`, names: [candOf(s, i.candId)?.name ?? ''], tone: 'indigo', go: () => go('면접 일정') })),
    ...s.meetings.filter((m) => m.date === TODAY).map((m) => ({ time: m.time, text: m.title, names: m.attendees.slice(0, 2), tone: 'teal', go: () => go('미팅', { id: m.id }) })),
  ].sort((a, b) => a.time.localeCompare(b.time))
  const myTodos = s.todos.filter((t) => t.status === '저장됨')
  const metrics = [
    { label: '진행 중 공고', value: s.jobs.filter((j) => j.status === '접수 중').length, unit: '개', note: `승인 대기 ${s.jobs.filter((j) => j.status === '승인 대기').length}건`, icon: BriefcaseBusiness, tone: 'indigo', to: '공고' },
    { label: '이번 주 면접', value: weekIv, unit: '건', note: `오늘 ${todayIv}건`, icon: CalendarDays, tone: 'teal', to: '면접 일정' },
    { label: '온보딩 중', value: onboarding, unit: '명', note: `입사 예정 ${s.joiners.filter((j) => j.start > TODAY).length}명`, icon: UserCheck, tone: 'blue', to: '입사자' },
    { label: '확정 필요 업무 배정', value: pending.length, unit: '건', note: '제안 대기', icon: CircleAlert, tone: 'amber', to: '업무 배정' },
  ]
  const cmpJob = s.jobs.filter((j) => j.status === '접수 중').map((j) => ({ j, cs: s.cands.filter((c) => !c.deleted && c.status === 'active' && c.jobId === j.id && c.stage !== '지원 접수') })).filter((x) => x.cs.length >= 2).sort((x, y) => y.cs.length - x.cs.length)[0]
  const cmpTop = cmpJob ? analyze(s, cmpJob.j, cmpJob.cs).fits.slice(0, 3).map((f) => f.cand.id) : []
  const confirmSug = () => { if (!sug) return; set((d) => { d.tasks.find((t) => t.id === sug.id)!.state = '확정'; addRec(d, 'ai', user, `${sugJ?.name} · 업무 배정`, '확정') }); toast('업무 배정을 확정했어요.') }
  return (
    <main className="main-content">
      <div className="page-heading">
        <div><div className="greeting">좋은 아침이에요, {user.slice(1)}님</div><div className="page-subtitle">인재 역량을 분석하고 조직에 맞는 업무와 경로를 제공해요.</div></div>
        <div className="date-chip"><CalendarDays size={16} /> 2026년 11월 12일 {dow(TODAY)}요일</div>
      </div>
      {role !== '구성원' && cmpJob && <button type="button" className="card" onClick={() => go('지원자 비교', { ids: cmpTop.join(',') })} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'left', padding: '12px 16px', marginBottom: 12, borderColor: 'var(--primary)' }}><Sparkles size={18} /><span><strong>비교할 지원자가 있어요</strong><br /><small style={{ color: 'var(--text-muted)' }}>{cmpJob.j.title} · 서류 평가 이후 {cmpJob.cs.length}명 — AI가 직무 기준으로 먼저 볼 순서를 정리했어요.</small></span><ArrowRight size={16} style={{ marginLeft: 'auto' }} /></button>}
      {role === '구성원' ? (
        <div className="x-stack">
          <div className="x-grid3">
            <div className="x-stat"><span>내 목표</span><strong>{s.goals.filter((g) => g.owner === user).length}<small>개</small></strong></div>
            <div className="x-stat"><span>다음 원온원</span><strong style={{ fontSize: 18 }}>{s.oneOnOnes[user]?.next?.slice(5).replace('-', '.') ?? '-'}</strong></div>
            <div className="x-stat"><span>저장한 할 일</span><strong>{myTodos.length}<small>건</small></strong></div>
          </div>
          <Notice tone="ok">구성원 보기에서는 내 목표·원온원·미팅·프로필을 확인할 수 있어요. 상단 역할 전환으로 다른 시점을 볼 수 있어요.</Notice>
          <div className="x-row"><Button variant="primary" onClick={() => go('목표')}>내 목표</Button><Button onClick={() => go('원온원')}>원온원</Button><Button onClick={() => go('프로필', { name: user })}>내 역량 프로필</Button></div>
        </div>
      ) : (<>
        <div className="metrics-grid">{metrics.map((m) => { const Icon = m.icon; return (
          <button type="button" className="metric-card" key={m.label} style={{ textAlign: 'left' }} onClick={() => go(m.to)}>
            <div className={`metric-icon tone-${m.tone}`}><Icon size={20} /></div><div className="metric-title">{m.label}</div><div className="metric-value">{m.value}<span>{m.unit}</span></div><div className="metric-note">{m.note}</div></button>) })}</div>
        <div className="dashboard-grid">
          <div className="dashboard-main">
            <section className="card checklist-card">
              <div className="section-heading"><div><div className="section-title">오늘 확인할 일</div><div className="section-subtitle">우선순위가 높은 {total}건을 모았어요</div></div><Badge tone="indigo">{total}건</Badge></div>
              <div className="task-list">{counts.filter((c) => role === 'HR 담당자' || role === '팀장' || !['업무 배정 미확정', '원온원 미작성'].includes(c.k)).map(({ k, rows }) => { const m = taskMeta[k]; const Icon = m.icon; return (
                <button type="button" className="task-item" key={k} onClick={() => go('홈', { task: k })}><div className={`task-icon tone-${m.accent}`}><Icon size={18} /></div><div className="task-copy"><strong>{k}</strong><span>{rows.length ? m.description : '모두 처리했어요 🎉'}</span></div><span className="task-count">{rows.length}</span><ChevronRight size={17} className="task-arrow" /></button>) })}</div>
            </section>
            {park && (
              <section className="card profile-flow-card">
                <div className="section-heading"><div><div className="eyebrow">하나로 이어지는 역량 프로필</div><div className="section-title">채용의 근거가 입사 후 성장으로 이어져요</div></div><Button variant="ghost" onClick={() => go('프로필', { name: park.name })}>전체 프로필 <ChevronRight size={16} /></Button></div>
                <div className="profile-flow">
                  <div className="flow-person"><Avatar name={park.name} tone="lavender" /><div><strong>{park.name}</strong><span>{park.role}</span></div></div>
                  <div className="flow-line"><span className="flow-node complete"><Check size={13} /></span><span className="flow-segment complete" /><span className="flow-node complete"><Check size={13} /></span><span className="flow-segment" /><span className="flow-node current" /></div>
                  <div className="flow-stages"><div><strong>지원자</strong><span>평가 근거 {parkCand?.evidence.length ?? 0}개</span></div><div><strong>입사 확정</strong><span>{park.start.replaceAll('-', '.')}</span></div><div><strong>첫 업무 준비</strong><span>{parkTasks.filter((t) => t.state === '확정').length}/{parkTasks.length}개 확정</span></div></div>
                  <div className="evidence-summary"><div className="evidence-icon"><FileText size={18} /></div><div><span>최근 역량 근거</span><strong>“{parkCand?.evidence.find((e) => e.confirmed)?.text ?? '문제 구조화와 사용자 관점이 강점'}”</strong></div><Badge tone="indigo">면접 평가</Badge></div>
                </div>
              </section>)}
          </div>
          <aside className="dashboard-side">
            {sug ? (
              <section className="card ai-card">
                <div className="ai-top"><div className="ai-symbol"><Sparkles size={18} /></div><Badge tone="ai">AI 제안</Badge><span className="ai-title">{sugJ?.name}님의 업무 배정을 검토해 주세요</span></div>
                <div className="ai-body"><div className="suggestion-name">{sug.title}</div><div className="chip-row">{sug.source.map((x) => <span className="source-chip" key={x}><FileText size={13} /> {x}</span>)}<span className="source-chip"><Target size={13} /> {sug.period.split(' · ')[0]}</span></div></div>
                <div className="ai-actions"><Button variant="ghost" onClick={() => go('업무 배정', { id: sug.joinerId })}>수정</Button><Button variant="ghost" onClick={() => { set((d) => { d.tasks.find((t) => t.id === sug.id)!.state = '제외' }); toast('제외했어요.') }}>제외</Button><Button variant="primary" onClick={confirmSug}><Check size={16} /> 확정</Button></div>
              </section>
            ) : <section className="card ai-card"><div className="ai-top"><div className="ai-symbol"><CheckCircle2 size={18} /></div><span className="ai-title">검토할 AI 제안이 없어요</span></div></section>}
            <section className="card schedule-card">
              <div className="section-heading compact"><div className="section-title">오늘의 일정</div><Button variant="ghost" onClick={() => go('면접 일정')}>전체 보기</Button></div>
              <div className="schedule-date"><strong>{TODAY.slice(8)}</strong><span>{dow(TODAY)}요일</span></div>
              <div className="schedule-items">{events.length === 0 && <div className="x-muted x-small" style={{ padding: 8 }}>오늘 일정이 없어요</div>}{events.map((e, i) => (
                <button type="button" className="schedule-item" key={i} onClick={e.go} style={{ width: '100%', textAlign: 'left', background: 'transparent' }}><span className={`schedule-bar ${e.tone}`} /><div><strong>{e.time}</strong><span>{e.text}</span></div><div className="avatar-stack">{e.names.map((n) => <Avatar key={n} name={n} tone={toneOf(n)} />)}</div></button>))}</div>
            </section>
            <div className="privacy-note"><CircleAlert size={15} /><span>원온원·미팅 기록은 평가 점수에 자동 반영되지 않아요.</span></div>
          </aside>
        </div>
      </>)}
      {aiModal && null}
    </main>
  )
}

function FilteredList({ task }: { task: TaskKey }) {
  const { s, set, go, toast, user } = useApp()
  const rows = taskRows(s, task)
  const meta = taskMeta[task]
  const [selected, setSelected] = useState(0)
  const [checked, setChecked] = useState<string[]>([])
  const [modal, setModal] = useState<null | 'eval' | 'iv' | 'move'>(null)
  const [ids, setIds] = useState<string[]>([])
  const cur = rows[Math.min(selected, rows.length - 1)]
  const cand = cur?.kind === 'cand' ? candOf(s, cur.id) : undefined
  const lastEv = cand?.evals[cand.evals.length - 1]
  const snooze = (list: string[]) => { set((d) => { list.forEach((id) => d.snoozed.push(task + id)) }); toast('나중에 다시 알려드려요.'); setChecked([]) }
  const open = (list: string[]) => {
    setIds(list)
    if (task === '평가자 지정') setModal('eval')
    else if (task === '면접 일정 만들기') setModal('iv')
    else if (task === '전형 단계 변경') setModal('move')
    else if (task === '업무 배정 미확정') go('업무 배정', { id: list[0] })
    else go('원온원', { member: list[0] })
  }
  return (
    <main className="main-content list-page">
      <div className="breadcrumb"><button type="button" onClick={() => go('홈')}><ChevronLeft size={16} /> 홈</button><span>/</span><span>{meta.section}</span></div>
      <div className="page-heading list-heading"><div><div className="greeting">{meta.section}</div><div className="page-subtitle">확인이 필요한 항목을 처리하세요.</div></div><Button variant="primary" onClick={() => go(task === '평가자 지정' || task === '전형 단계 변경' ? '지원자' : task === '면접 일정 만들기' ? '면접 일정' : task === '업무 배정 미확정' ? '입사자' : '원온원')}>전체 목록 보기</Button></div>
      <div className="filter-toolbar"><div className="filter-chip"><span>필터</span>{task}<button type="button" onClick={() => go('홈')} aria-label="필터 해제"><X size={14} /></button></div><span className="result-count">총 {rows.length}건</span></div>
      {rows.length === 0 ? <div className="card"><Empty title="모두 처리했어요 🎉" text="새로 확인할 항목이 생기면 홈에 알려드려요." action={<Button variant="primary" onClick={() => go('홈')}>홈으로</Button>} /></div> : (
        <div className="split-layout">
          <section className="list-panel card">
            <div className="table-header"><span className="check-placeholder" /><span>이름</span><span>상세</span><span>상태</span></div>
            {rows.map((row, i) => (
              <div role="button" tabIndex={0} className={`table-row ${cur?.id === row.id ? 'selected' : ''}`} key={row.id} onClick={() => setSelected(i)}>
                <span onClick={(e) => e.stopPropagation()}><Checkbox checked={checked.includes(row.id)} onChange={(v) => setChecked(v ? [...checked, row.id] : checked.filter((x) => x !== row.id))} /></span>
                <span className="person-cell"><Avatar name={row.name} tone={toneOf(row.name)} /><strong>{row.name}</strong></span><span>{row.meta}</span><Badge tone={row.status.includes('경과') ? 'warning' : 'indigo'}>{row.status}</Badge>
              </div>))}
          </section>
          {cur && <aside className="detail-panel card">
            <div className="detail-top"><Avatar name={cur.name} tone={toneOf(cur.name)} /><div><div className="detail-name">{cur.name}</div><div className="detail-meta">{cur.meta}</div></div><MoreMenu items={[{ label: '상세 보기', onClick: () => go(cur.kind === 'cand' ? '지원자' : cur.kind === 'joiner' ? '입사자' : '프로필', cur.kind === 'cand' ? { id: cur.id } : cur.kind === 'joiner' ? { id: cur.id } : { name: cur.id }) }]} /></div>
            <div className="detail-section"><div className="detail-label">현재 상태</div><div className="status-callout"><CircleAlert size={18} /><div><strong>{cur.status}</strong><span>담당자의 확인을 기다리고 있어요</span></div></div></div>
            <div className="detail-section"><div className="detail-label">역량 프로필 연결</div>
              <button type="button" className="profile-link" style={{ width: '100%', textAlign: 'left' }} onClick={() => go('프로필', { name: cur.name })}><Network size={18} /><div><strong>역량 근거 타임라인</strong><span>채용부터 업무 수행까지 하나로 연결</span></div><ChevronRight size={16} /></button></div>
            {lastEv && <div className="detail-section"><div className="detail-label">최근 근거</div><div className="timeline-entry"><span className="timeline-dot" /><div><strong>{lastEv.stage} 평가</strong><p>{lastEv.comment}</p><small>{lastEv.at.slice(5).replace('-', '.')} · {lastEv.evaluator}</small></div></div></div>}
            <div className="detail-actions"><Button variant="secondary" onClick={() => snooze([cur.id])}>나중에</Button><Button variant="primary" onClick={() => open([cur.id])}>확인하고 계속</Button></div>
          </aside>}
        </div>)}
      {checked.length > 0 && <div className="bulk-bar"><span><strong>{checked.length}개</strong> 선택됨</span><div><Button variant="ghost" onClick={() => setChecked([])}>선택 해제</Button><Button onClick={() => snooze(checked)}>나중에</Button><Button variant="primary" onClick={() => {
        if (task === '전형 단계 변경') { set((d) => checked.forEach((id) => { const c = candOf(d, id); if (c) moveCand(d, id, nextStage(c.stage), user) })); toast(`${checked.length}명을 다음 단계로 옮겼어요.`); setChecked([]) } else open(checked)
      }}>{task === '전형 단계 변경' ? '다음 단계로 일괄 이동' : '일괄 처리'}</Button></div></div>}
      {modal === 'eval' && <EvaluatorModal ids={ids} onClose={() => { setModal(null); setChecked([]) }} />}
      {modal === 'iv' && <InterviewModal candId={ids[0]} onClose={() => setModal(null)} />}
      {modal === 'move' && <MoveModal ids={ids} onClose={() => { setModal(null); setChecked([]) }} />}
    </main>
  )
}

export default function App() {
  const { s, route, go } = useApp()
  const [navOpen, setNavOpen] = useState(false)
  const [cmd, setCmd] = useState(false)
  const page = route.page
  const role = s.role
  useEffect(() => { const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmd(true) } }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [])
  useEffect(() => { setNavOpen(false) }, [page])
  const parent = parentOf(page)
  const allowed = (role === '채용 담당자' && ['평가 템플릿', '메일'].includes(page)) || roleMenu[role].includes(parent) && (role !== '구성원' || page === '홈' || memberChildren[role].includes(page))
  const navigate = (label: string) => go(label)
  let content
  if (!allowed && page !== '홈') content = <main className="main-content"><div className="x-page"><Empty title="이 역할에서는 볼 수 없는 화면이에요" text={`현재 역할: ${role}`} action={<Button variant="primary" onClick={() => go('홈')}>홈으로</Button>} /></div></main>
  else if (page === '홈') content = route.params.task && TASK_KEYS.includes(route.params.task as TaskKey) ? <FilteredList task={route.params.task as TaskKey} /> : <HomeDashboard />
  else if (page === '공고' || page === '채용') content = <JobsPage />
  else if (page === '지원자') content = route.params.id ? <CandidateDetail id={route.params.id} /> : <CandidatesList />
  else if (page === '지원자 비교') content = <ComparePage />
  else if (page === '면접 일정') content = <InterviewSchedule />
  else if (page === '평가 템플릿') content = <TemplatesPage />
  else if (page === '메일') content = <MailPage />
  else if (page === '채용 연동') content = <IntegrationPage />
  else if (page === '채용 분석') content = <AnalyticsPage />
  else if (parent === '온보딩') content = <OnboardPage page={page === '온보딩' ? '입사자' : page} />
  else if (page === '근무·일정') content = <SchedulePage />
  else if (parent === '업무 관리') content = <WorkPage page={page === '업무 관리' ? '목표' : page} />
  else if (page === '구성원' || page === '프로필' || page === '조직도' || page === '인사이트' || page === '설정' || page === '권한·데이터') content = <PeoplePage page={page === '구성원' ? '프로필' : page === '권한·데이터' ? '설정' : page} />
  else content = <main className="main-content"><Empty title="페이지를 찾을 수 없어요" action={<Button variant="primary" onClick={() => go('홈')}>홈으로</Button>} /></main>
  return (
    <div className="app-shell">
      <Sidebar page={page === '채용' ? '공고' : page} role={role} open={navOpen} onNavigate={navigate} onClose={() => setNavOpen(false)} />
      {navOpen && <div className="sidebar-scrim" onClick={() => setNavOpen(false)} />}
      <div className="app-body"><Topbar onMenu={() => setNavOpen(true)} onSearch={() => setCmd(true)} />{content}</div>
      {cmd && <CommandPalette onClose={() => setCmd(false)} />}
    </div>
  )
}

export const _u = { Chip, joinerPhase, memberOf, nowStamp, uid, diffDays, firstChild }
