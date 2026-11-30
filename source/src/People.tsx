import { useState } from 'react'
import { Award, BriefcaseBusiness, CalendarDays, Check, ChevronDown, ChevronRight, CircleAlert, Download, FileCheck2, FileText, FolderOpen, History, Languages, Lock, MoreHorizontal, Network, Paperclip, PenLine, Plus, Search, ShieldCheck, Sparkles, Target, Trash2, TrendingUp, Upload, UserCheck, X } from 'lucide-react'
import { Avatar, Badge, Button, Confirm, Empty, Field, FilterMenu, Modal, MoreMenu, Select, TagInput, toneOf } from './ui'
import { Notice } from './kit'
import profilePhoto from './assets/profile.png'
import { PERM_NAMES, ROLES, TODAY, goalProgress, healthOf, joinerProgress, memberOf, nowStamp, uid, useApp, ymd, type Member, type OrgNode } from './store'

function Heading({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return <div className="people-heading"><div><div className="greeting">{title}</div><div className="page-subtitle">{description}</div></div>{action}</div>
}

const profileTabs = ['기본 정보', '역량 프로필', '목표', '평가 이력', '경력']
const tlIcon = (t: string) => t === '채용 면접' ? UserCheck : t === '온보딩 첫 업무' ? Target : t === '프로젝트 결과' ? TrendingUp : t === '원온원' ? Sparkles : FileText

/* ───────── 프로필 ───────── */
export function ProfilePage() {
  const { s, set, toast, can, route, go, user } = useApp()
  const m: Member = memberOf(s, route.params.name ?? '최유진') ?? s.members[0]
  const [tab, setTab] = useState('역량 프로필')
  const [filter, setFilter] = useState('')
  const [q, setQ] = useState('')
  const [modal, setModal] = useState<null | 'tl' | 'proj' | 'cert' | 'comp'>(null)
  const [tl, setTl] = useState({ type: '프로젝트 결과', title: '', text: '', cap: '' })
  const [pj, setPj] = useState({ name: '', period: '', role: '', result: '' })
  const [ct, setCt] = useState({ name: '', sub: '' })
  const [cp, setCp] = useState({ name: '', level: '3' })
  const [editInt, setEditInt] = useState(m.interest)
  const [editSkill, setEditSkill] = useState(false)
  const upd = (fn: (x: Member) => void) => set((d) => { const x = memberOf(d, m.name); if (x) fn(x) })
  const canEdit = s.role !== '구성원' || m.name === user
  const matches = q ? s.members.filter((x) => x.name.includes(q) || x.team.includes(q) || x.role.includes(q)).slice(0, 6) : []
  const types = [...new Set(m.timeline.map((t) => t.type))]
  const tls = m.timeline.filter((t) => (!filter || t.type === filter) && (t.type !== '원온원' || can('원온원 메모 보기'))).sort((a, b) => b.date.localeCompare(a.date))
  const myGoals = s.goals.filter((g) => g.owner === m.name)
  const years = Math.max(1, Math.floor((new Date(TODAY).getTime() - new Date(m.joined).getTime()) / 31536000000) + 1)
  return (
    <main className="main-content people-page">
      <div className="profile-hero card">
        {m.name === '최유진' ? <img src={profilePhoto} alt="최유진 프로필 사진" /> : <img alt={m.name} src={`data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="86" height="86"><rect width="86" height="86" fill="#E8F7E9"/><text x="43" y="52" font-family="sans-serif" font-size="26" font-weight="700" fill="#0B8F12" text-anchor="middle">${m.name.slice(-2)}</text></svg>`)}`} />}
        <div className="profile-identity"><div><strong>{m.name}</strong><Badge tone="indigo">재직 중</Badge></div><span>{m.role} · 입사 {years}년 차</span><div className="profile-orgs"><span><BriefcaseBusiness size={13} /> 주 조직 · {m.team}</span>{m.sub && <span><Network size={13} /> 겸 조직 · {m.sub}</span>}</div></div>
        <div className="profile-contact"><span>담당 팀장<strong>{m.manager}</strong></span><span>입사일<strong>{ymd(m.joined)}</strong></span><span>이메일<strong>{m.email}</strong></span></div>
        <Button variant="secondary" disabled={!canEdit} onClick={() => setTab('기본 정보')}><PenLine size={14} /> 프로필 편집</Button>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
      <div className="profile-tabs" style={{ flex: 1 }}>{profileTabs.map((item) => <button type="button" className={tab === item ? 'active' : ''} onClick={() => setTab(item)} key={item}>{item}</button>)}</div><div style={{ position: 'relative', marginBottom: 6 }}><div className="org-search" style={{ minWidth: 200 }}><Search size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="구성원 검색" /></div>{matches.length > 0 && <div className="tf-menu" style={{ right: 0, left: 'auto', width: 260, top: 38 }}>{matches.map((x) => <button type="button" key={x.name} onClick={() => { setQ(''); setTab('역량 프로필'); go('프로필', { name: x.name }) }}>{x.name} · {x.team}</button>)}</div>}</div></div>


      {tab === '역량 프로필' && <div className="capability-layout">
        <div className="capability-main">
          <section className="card skill-card">
            <div className="people-section-head"><div><strong>핵심 역량</strong><span>근거가 쌓일 때마다 수준을 검토하고 사람이 확정해요.</span></div>{canEdit && <Button variant="secondary" onClick={() => setModal('comp')}><Plus size={14} /> 역량 추가</Button>}</div>
            <div className="skill-list">{m.comps.length === 0 && <Empty title="아직 역량 데이터가 없어요" />}{m.comps.map((c) => <div className="skill-row" style={{ cursor: 'pointer' }} key={c.name} onClick={() => { const el = document.querySelector('.evidence-timeline-card'); el?.scrollIntoView({ behavior: 'smooth' }) }}><div><strong>{c.name}</strong><span>근거 {c.evidence}개</span></div><div className="skill-level">{[1, 2, 3, 4, 5].map((l) => <i className={l <= c.level ? 'filled' : ''} key={l} />)}<span>Lv.{c.level}</span></div><ChevronRight size={15} /></div>)}</div>
          </section>
          <section className="card evidence-timeline-card">
            <div className="people-section-head"><div><strong>역량 근거 타임라인</strong><span>채용부터 현재 업무까지 같은 사람의 근거가 이어져요.</span></div><div style={{ display: 'flex', gap: 6 }}><FilterMenu label="필터" value={filter} options={types} onChange={setFilter} />{canEdit && <Button variant="secondary" onClick={() => setModal('tl')}><Plus size={14} /> 근거 추가</Button>}</div></div>
            {!can('원온원 메모 보기') && <Notice tone="warn">원온원 기록은 권한이 있는 역할에게만 보여요.</Notice>}
            <div className="profile-timeline">{tls.length === 0 && <Empty title="기록이 없어요" />}{tls.map((t) => { const Icon = tlIcon(t.type); return <article className="profile-timeline-item" key={t.id}><div className="timeline-icon"><Icon size={16} /></div><div className="timeline-content"><div className="timeline-item-top"><Badge tone={t.type === '원온원' ? 'warning' : 'indigo'}>{t.type}</Badge><span>{ymd(t.date)}</span>{t.confirmed ? <Badge><Check size={10} /> 사람이 확정</Badge> : <Button variant="secondary" onClick={() => upd((x) => { const e = x.timeline.find((k) => k.id === t.id)!; e.confirmed = true; e.by = `${user} 확정`; toast('근거를 확정했어요.') })}>확정하기</Button>}</div><strong>{t.title}</strong><p>{t.text}</p><div className="timeline-meta"><span><FileText size={12} /> 출처: {t.source}</span>{t.cap && <Badge tone="indigo">#{t.cap}</Badge>}{t.confirmed && <span><UserCheck size={12} /> {t.by}</span>}</div>{t.type === '원온원' && <div className="timeline-boundary"><CircleAlert size={13} /> 원온원 기록은 평가 점수에 자동 반영되지 않아요.</div>}</div></article> })}</div>
          </section>
        </div>
        <aside className="profile-side">
          <section className="card profile-mini-card"><div className="mini-card-title"><strong>스킬</strong>{canEdit && <button type="button" style={{ background: 'transparent' }} aria-label="스킬 편집" onClick={() => setEditSkill(!editSkill)}><PenLine size={14} /></button>}</div>{editSkill ? <TagInput values={m.skills} onChange={(v) => upd((x) => { x.skills = v })} placeholder="스킬 입력 후 Enter" /> : <div className="tag-cloud">{m.skills.map((k) => <Badge key={k}>{k}</Badge>)}{m.skills.length === 0 && <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>아직 없어요</span>}</div>}</section>
          <section className="card profile-mini-card"><div className="mini-card-title"><strong>언어</strong><Languages size={15} /></div><div className="language-list">{m.langs.map(([l, lv]) => <span key={l}>{l}<strong>{lv}</strong></span>)}</div></section>
          <section className="card profile-mini-card"><div className="mini-card-title"><strong>자격증</strong>{canEdit ? <button type="button" style={{ background: 'transparent' }} aria-label="자격 추가" onClick={() => setModal('cert')}><Plus size={15} /></button> : <Award size={15} />}</div>{m.certs.map((c) => <div className="certificate" key={c.name}><Award size={17} /><span><strong>{c.name}</strong><small>{c.sub}</small></span>{canEdit && <button type="button" aria-label="삭제" style={{ background: 'transparent', marginLeft: 'auto' }} onClick={() => upd((x) => { x.certs = x.certs.filter((k) => k.name !== c.name) })}><Trash2 size={13} /></button>}</div>)}{m.certs.length === 0 && <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>등록된 자격증이 없어요</span>}</section>
          <section className="card project-history"><div className="mini-card-title"><strong>프로젝트 이력</strong><span>{m.projects.length}개{canEdit && <button type="button" aria-label="프로젝트 추가" style={{ background: 'transparent', marginLeft: 6 }} onClick={() => setModal('proj')}><Plus size={13} /></button>}</span></div>{m.projects.map((p, i) => <div key={p.id}><span className={`project-mark ${i % 2 ? 'teal' : ''}`} /><div><strong>{p.name}</strong><span>{p.period} · {p.role}</span><p>{p.result}</p>{p.file && <button type="button"><Paperclip size={12} /> {p.file}</button>}{canEdit && <button type="button" onClick={() => upd((x) => { x.projects = x.projects.filter((k) => k.id !== p.id) })}><Trash2 size={12} /> 삭제</button>}</div></div>)}{m.projects.length === 0 && <span style={{ fontSize: 11, color: 'var(--text-faint)', padding: 12 }}>프로젝트가 없어요</span>}</section>
        </aside>
      </div>}

      {tab === '기본 정보' && <div className="capability-layout"><div className="capability-main">
        <section className="card skill-card"><div className="people-section-head"><div><strong>관심 업무</strong><span>원온원과 업무 배정 추천에 참고돼요.</span></div>{canEdit && <Button variant="primary" disabled={editInt === m.interest} onClick={() => { upd((x) => { x.interest = editInt }); toast('저장했어요.') }}>저장</Button>}</div><div style={{ padding: 16 }}><textarea disabled={!canEdit} value={editInt} onChange={(e) => setEditInt(e.target.value)} style={{ width: '100%', minHeight: 90 }} /></div></section>
        <section className="card skill-card"><div className="people-section-head"><div><strong>동기 요인과 강점</strong><span>구성원이 일에서 에너지를 얻는 지점이에요.</span></div></div><div style={{ padding: 16 }}><TagInput values={m.motivation} onChange={(v) => canEdit && upd((x) => { x.motivation = v })} placeholder="동기 요인 추가" /><p style={{ margin: '14px 0 0', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}><strong style={{ color: 'var(--text-strong)' }}>강점 </strong>{m.strengths || '아직 없어요.'}</p></div></section></div>
        <aside className="profile-side"><section className="card profile-mini-card"><div className="mini-card-title"><strong>바로가기</strong></div><div className="language-list"><span>원온원<Button variant="secondary" disabled={!s.oneOnOnes[m.name]} onClick={() => go('원온원', { member: m.name })}>열기</Button></span><span>업무 배정<Button variant="secondary" disabled={!can('업무 배정')} onClick={() => go('업무 배정')}>열기</Button></span></div></section></aside></div>}

      {tab === '목표' && <section className="card skill-card"><div className="people-section-head"><div><strong>{m.name}님의 목표</strong><span>목표 화면과 같은 데이터예요.</span></div><Button variant="secondary" onClick={() => go('목표')}>목표로 이동</Button></div><div className="skill-list">{myGoals.length === 0 && <Empty title="담당 목표가 없어요" />}{myGoals.map((g) => <div className="skill-row" style={{ cursor: 'pointer' }} key={g.id} onClick={() => go('목표')}><div><strong>{g.name}</strong><span>{g.cycle} · {ymd(g.end)} 종료</span></div><div className="skill-level"><Badge tone={healthOf(g.status) === '위험' ? 'danger' : healthOf(g.status) === '어려움' ? 'warning' : 'indigo'}>{healthOf(g.status)}</Badge><span>{goalProgress(s.goals, g)}%</span></div><ChevronRight size={15} /></div>)}</div></section>}

      {tab === '평가 이력' && <section className="card skill-card"><div className="people-section-head"><div><strong>평가 이력</strong><span>평가는 권한이 있는 역할만 볼 수 있어요.</span></div></div>{!can('구성원 평가 보기') ? <Notice tone="warn">평가를 볼 권한이 없어요. (설정 → 권한)</Notice> : <div className="skill-list">{m.evals.length === 0 && <Empty title="평가 기록이 없어요" />}{m.evals.map((e) => <div className="skill-row" key={e.period}><div><strong>{e.period}</strong><span>역량 {e.comp} · 성과 {e.perf}<br />{e.comment}</span></div><div className="skill-level"><Badge tone="indigo">{e.overall}</Badge></div><span /></div>)}</div>}</section>}

      {tab === '경력' && <section className="card skill-card"><div className="people-section-head"><div><strong>경력</strong><span>입사 전 경력이에요.</span></div></div><div className="skill-list">{m.career.length === 0 && <Empty title="경력 정보가 없어요" />}{m.career.map((c) => <div className="skill-row" key={c.company}><div><strong>{c.company} · {c.title}</strong><span>{c.period}<br />{c.note}</span></div><span /><span /></div>)}</div></section>}

      {modal === 'comp' && <Modal title="역량 추가" onClose={() => setModal(null)} actions={<><Button onClick={() => setModal(null)}>취소</Button><Button variant="primary" disabled={!cp.name.trim() || m.comps.some((c) => c.name === cp.name.trim())} onClick={() => { upd((x) => { x.comps.push({ name: cp.name.trim(), level: Number(cp.level), evidence: 0 }) }); toast('역량을 추가했어요.'); setModal(null); setCp({ name: '', level: '3' }) }}>추가</Button></>}><Field label="역량 이름" required><input value={cp.name} onChange={(e) => setCp({ ...cp, name: e.target.value })} /></Field><Field label="수준"><Select value={cp.level} onChange={(v) => setCp({ ...cp, level: v })} options={['1', '2', '3', '4', '5'].map((v) => ({ value: v, label: `Lv.${v}` }))} /></Field></Modal>}
      {modal === 'tl' && <Modal title="역량 근거 추가" onClose={() => setModal(null)} actions={<><Button onClick={() => setModal(null)}>취소</Button><Button variant="primary" disabled={!tl.title.trim()} onClick={() => { upd((x) => { x.timeline.unshift({ id: uid('tl'), type: tl.type, date: TODAY, title: tl.title, text: tl.text, source: `${user} 입력`, cap: tl.cap, by: `${user} 확정`, confirmed: true }); if (tl.cap) { const c = x.comps.find((k) => k.name === tl.cap); if (c) c.evidence += 1; else x.comps.push({ name: tl.cap, level: 3, evidence: 1 }) } }); toast('근거를 추가했어요.'); setModal(null); setTl({ type: '프로젝트 결과', title: '', text: '', cap: '' }) }}>추가</Button></>}>
        <Field label="유형"><Select value={tl.type} onChange={(v) => setTl({ ...tl, type: v })} options={['프로젝트 결과', '온보딩 첫 업무', '원온원', '채용 면접', '교육·자격']} /></Field>
        <Field label="제목" required><input value={tl.title} onChange={(e) => setTl({ ...tl, title: e.target.value })} /></Field>
        <Field label="내용"><textarea value={tl.text} onChange={(e) => setTl({ ...tl, text: e.target.value })} /></Field>
        <Field label="연결할 역량"><Select value={tl.cap} onChange={(v) => setTl({ ...tl, cap: v })} placeholder="선택 안 함" options={m.comps.map((c) => c.name)} /></Field></Modal>}
      {modal === 'proj' && <Modal title="프로젝트 추가" onClose={() => setModal(null)} actions={<><Button onClick={() => setModal(null)}>취소</Button><Button variant="primary" disabled={!pj.name.trim()} onClick={() => { upd((x) => { x.projects.push({ id: uid('p'), ...pj, file: '' }) }); toast('추가했어요.'); setModal(null); setPj({ name: '', period: '', role: '', result: '' }) }}>추가</Button></>}><Field label="프로젝트" required><input value={pj.name} onChange={(e) => setPj({ ...pj, name: e.target.value })} /></Field><Field label="기간"><input value={pj.period} onChange={(e) => setPj({ ...pj, period: e.target.value })} /></Field><Field label="역할"><input value={pj.role} onChange={(e) => setPj({ ...pj, role: e.target.value })} /></Field><Field label="성과"><input value={pj.result} onChange={(e) => setPj({ ...pj, result: e.target.value })} /></Field></Modal>}
      {modal === 'cert' && <Modal title="자격 추가" onClose={() => setModal(null)} actions={<><Button onClick={() => setModal(null)}>취소</Button><Button variant="primary" disabled={!ct.name.trim()} onClick={() => { upd((x) => { x.certs.push({ ...ct }) }); toast('추가했어요.'); setModal(null); setCt({ name: '', sub: '' }) }}>추가</Button></>}><Field label="자격명" required><input value={ct.name} onChange={(e) => setCt({ ...ct, name: e.target.value })} /></Field><Field label="상세"><input value={ct.sub} onChange={(e) => setCt({ ...ct, sub: e.target.value })} placeholder="예: Administrator · 2025.06" /></Field></Modal>}
    </main>
  )
}

/* ───────── 조직도 ───────── */
const flat = (n: OrgNode): OrgNode[] => [n, ...n.children.flatMap(flat)]
function OrgCard({ n, root, compact, sel, onClick, onMore }: { n: OrgNode; root?: boolean; compact?: boolean; sel?: boolean; onClick: () => void; onMore?: React.ReactNode }) {
  return <div role="button" tabIndex={0} className={`org-card ${root ? 'root' : ''} ${compact ? 'compact' : ''}`} style={sel ? { borderColor: 'var(--primary)', boxShadow: '0 0 0 2px var(--indigo-soft)' } : undefined} onClick={onClick} onKeyDown={(e) => { if (e.key === 'Enter') onClick() }}><div><span className="org-card-icon">{root ? <BriefcaseBusiness size={15} /> : n.name.slice(0, 1)}</span><div><strong>{n.name}</strong><span>{n.headcount}명</span></div>{onMore ?? <MoreHorizontal size={16} />}</div><div className="org-card-stats"><span>리더<strong>{n.leader}</strong></span><span>평균 목표 달성률<strong>{n.rate}%</strong></span></div></div>
}
export function OrgPage() {
  const { s, set, toast, can } = useApp()
  const [sel, setSel] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [showHist, setShowHist] = useState(false)
  const [modal, setModal] = useState<null | '팀 신설' | '구성원 이동' | '겸직'>(null)
  const [f, setF] = useState({ parent: s.org.id, name: '', leader: '', member: '', to: '', date: TODAY })
  const [del, setDel] = useState<OrgNode | null>(null)
  const all = flat(s.org)
  const perm = can('조직 설정 변경')
  const cur = all.find((n) => n.id === sel)
  const curMembers = cur ? s.members.filter((m) => m.team === cur.name || m.group === cur.name) : []
  const hit = (n: OrgNode) => !q || n.name.toLowerCase().includes(q.toLowerCase()) || n.leader.includes(q) || s.members.some((m) => (m.team === n.name || m.group === n.name) && m.name.includes(q))
  const scheduled = s.orgChanges.filter((c) => c.status === '예약')
  const apply = () => {
    const immediate = f.date <= TODAY
    set((d) => {
      if (modal === '팀 신설') { const p = flat(d.org).find((x) => x.id === f.parent)!; if (immediate) p.children.push({ id: uid('o'), name: f.name, leader: f.leader || '-', headcount: 0, rate: 0, children: [] }); d.orgChanges.unshift({ id: uid('oc'), type: '팀 신설', parent: p.name, name: f.name, member: '', date: f.date, status: immediate ? '적용' : '예약', text: `${p.name} 아래 ${f.name} 신설` }) }
      else {
        const mem = memberOf(d, f.member)!; const toNode = flat(d.org).find((x) => x.name === f.to)
        if (immediate && modal === '구성원 이동') { const fromNode = flat(d.org).find((x) => x.name === mem.team); if (fromNode) fromNode.headcount = Math.max(0, fromNode.headcount - 1); if (toNode) toNode.headcount += 1; mem.timeline.unshift({ id: uid('tl'), type: '조직 이동', date: f.date, title: `${mem.team} → ${f.to}`, text: '조직이 변경됐어요.', source: '조직도', cap: '', by: '인사팀', confirmed: true }); mem.team = f.to }
        d.orgChanges.unshift({ id: uid('oc'), type: modal!, parent: '', name: '', member: f.member, date: f.date, status: immediate ? '적용' : '예약', text: modal === '겸직' ? `${mem.team} · ${f.to} 겸직` : `${mem.team} → ${f.to}` })
      }
    })
    toast(immediate ? '조직 변경을 적용했어요.' : `${ymd(f.date)}에 적용되도록 예약했어요.`); setModal(null); setF({ ...f, name: '', leader: '', member: '', to: '' })
  }
  const valid = modal === '팀 신설' ? !!f.name.trim() : !!f.member && !!f.to
  const more = (n: OrgNode) => perm && n.id !== s.org.id ? <span onClick={(e) => e.stopPropagation()}><MoreMenu items={[{ label: '삭제', danger: true, onClick: () => setDel(n) }]} /></span> : undefined
  const hist = showHist ? s.orgChanges : s.orgChanges.slice(0, 4)
  return (
    <main className="main-content people-page">
      <Heading title="조직도" description="현재 조직 구조와 예정된 변경을 한눈에 확인하세요." action={<div className="org-actions"><Button variant="secondary" onClick={() => setShowHist(!showHist)}><History size={14} /> 변경 이력</Button><Button variant="primary" disabled={!perm} onClick={() => setModal('팀 신설')}><CalendarDays size={14} /> 조직 변경</Button></div>} />
      {!perm && <Notice tone="warn">조직 설정을 변경할 권한이 없어요. (보기만 가능)</Notice>}
      {scheduled.map((c) => <div className="scheduled-change" key={c.id}><CalendarDays size={16} /><span><strong>조직 변경이 예약되었어요</strong>{ymd(c.date)} · {c.member ? `${c.member}: ` : ''}{c.text}</span>{perm && <Button variant="secondary" onClick={() => { set((d) => { const x = d.orgChanges.find((k) => k.id === c.id)!; x.status = '적용' }); toast('지금 적용했어요.') }}>지금 적용</Button>}</div>)}
      <section className="org-chart card">
        <div className="org-chart-toolbar"><div className="org-search"><Search size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="조직 또는 구성원 검색" /></div><div><Button variant="ghost" disabled={!perm} onClick={() => setModal('구성원 이동')}>구성원 이동</Button><Button variant="ghost" disabled={!perm} onClick={() => setModal('겸직')}>겸직 설정</Button></div></div>
        <div className="org-tree-canvas">
          <OrgCard n={s.org} root sel={sel === s.org.id} onClick={() => setSel(sel === s.org.id ? null : s.org.id)} />
          <div className="org-connector vertical" /><div className="org-connector horizontal" />
          <div className="org-group-row">{s.org.children.map((g) => <div className="org-branch" key={g.id} style={!hit(g) && !flat(g).some(hit) ? { opacity: .35 } : undefined}><OrgCard n={g} sel={sel === g.id} onClick={() => setSel(sel === g.id ? null : g.id)} onMore={more(g)} /><div className="org-connector vertical short" /><div className="tribe-row">{g.children.flatMap(flat).map((t) => <OrgCard key={t.id} n={t} compact sel={sel === t.id} onClick={() => setSel(sel === t.id ? null : t.id)} onMore={more(t)} />)}</div></div>)}</div>
        </div>
      </section>
      {cur && <section className="org-history card"><div className="people-section-head"><div><strong>{cur.name} 구성원 ({curMembers.length})</strong><span>리더 {cur.leader} · {cur.headcount}명 · 평균 목표 달성률 {cur.rate}%</span></div><Button variant="ghost" onClick={() => setSel(null)}>닫기</Button></div>{curMembers.length === 0 ? <Empty title="연결된 구성원이 없어요" /> : curMembers.map((m) => <div className="history-row" key={m.name} style={{ cursor: 'pointer' }}><span><Avatar name={m.name} tone={toneOf(m.name)} /></span><strong>{m.name}</strong><span>{m.role}</span><small>{m.team}{m.sub ? ` · ${m.sub}` : ''}</small></div>)}</section>}
      <section className="org-history card"><div className="people-section-head"><div><strong>조직 변경 이력</strong><span>최근 적용된 변경 사항</span></div><Button variant="ghost" onClick={() => setShowHist(!showHist)}>{showHist ? '접기' : '전체 보기'}</Button></div>{hist.map((c) => <div className="history-row" key={c.id}><span>{ymd(c.date)}</span><strong>{c.member || c.parent || c.type}</strong><span>{c.type}{c.status === '예약' ? ' · 예약' : ''}</span><small>{c.text}</small></div>)}</section>
      {modal && <Modal title={modal} subtitle="적용일이 미래이면 예약돼요" onClose={() => setModal(null)} actions={<><Button onClick={() => setModal(null)}>취소</Button><Button variant="primary" disabled={!valid} onClick={apply}>{f.date > TODAY ? '예약' : '적용'}</Button></>}>
        <div className="work-modal-tabs" style={{ display: 'flex', gap: 6, marginBottom: 12 }}>{(['팀 신설', '구성원 이동', '겸직'] as const).map((k) => <Button key={k} variant={modal === k ? 'primary' : 'secondary'} onClick={() => setModal(k)}>{k === '겸직' ? '겸직 설정' : k}</Button>)}</div>
        {modal === '팀 신설' ? <><Field label="상위 조직"><Select value={f.parent} onChange={(v) => setF({ ...f, parent: v })} options={all.map((n) => ({ value: n.id, label: n.name }))} /></Field><Field label="팀 이름" required><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field><Field label="리더"><Select value={f.leader} onChange={(v) => setF({ ...f, leader: v })} placeholder="선택" options={s.members.map((m) => m.name)} /></Field></>
          : <><Field label="구성원" required><Select value={f.member} onChange={(v) => setF({ ...f, member: v })} placeholder="선택" options={s.members.filter((m) => m.role !== 'CEO').map((m) => ({ value: m.name, label: `${m.name} · ${m.team}` }))} /></Field><Field label={modal === '겸직' ? '겸직할 팀' : '이동할 팀'} required><Select value={f.to} onChange={(v) => setF({ ...f, to: v })} placeholder="선택" options={all.filter((n) => n.id !== s.org.id).map((n) => n.name)} /></Field></>}
        <Field label="적용일"><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
      </Modal>}
      {del && <Confirm tone="danger" title={`${del.name}을(를) 삭제할까요?`} text={del.children.length ? '하위 조직도 함께 삭제돼요.' : '삭제하면 되돌릴 수 없어요.'} confirmLabel="삭제" onClose={() => setDel(null)} onConfirm={() => { set((d) => { const rm = (n: OrgNode) => { n.children = n.children.filter((c) => c.id !== del.id); n.children.forEach(rm) }; rm(d.org) }); setSel(null); toast('삭제했어요.') }} />}
    </main>
  )
}

/* ───────── 인사이트 ───────── */
export function InsightsPage() {
  const { s, go } = useApp()
  const joiners = s.joiners.filter((j) => !j.completed)
  const obRate = joiners.length ? Math.round(joiners.reduce((a, j) => { const [d, t] = joinerProgress(j); return a + (t ? d / t : 0) }, 0) / joiners.length * 100) : 0
  const tasks = s.tasks.filter((t) => t.state !== '제외')
  const conf = tasks.length ? Math.round((tasks.filter((t) => t.state === '확정').length / tasks.length) * 100) : 0
  const goalAvg = s.goals.length ? Math.round(s.goals.reduce((a, g) => a + goalProgress(s.goals, g), 0) / s.goals.length) : 0
  const metrics: [string, string][] = [['평균 목표 달성률', `${goalAvg}%`], ['구성원 유지율', '94%'], ['온보딩 평균 진행률', `${obRate}%`], ['온보딩 90일 첫 성과 도달률', `${conf}%`], ['업무 배정 추천 채택률', '68%']]
  const [metric, setMetric] = useState(metrics[0][0])
  const [selectedOrg, setSelectedOrg] = useState<string | null>(null)
  const groups = s.org.children
  const panelMembers = selectedOrg ? s.members.filter((m) => m.group === selectedOrg || m.team === selectedOrg || m.role.includes(selectedOrg)).slice(0, 6) : []
  const orgVal = (g: string) => metric === '평균 목표 달성률' ? `${groups.find((x) => x.name === g)?.rate ?? 70}%` : `${({ 'Product Group': 72, 'Growth Group': 68, 'Business Group': 75 } as Record<string, number>)[g] ?? 70}%`
  const risky = s.goals.filter((g) => ['위험', '어려움'].includes(healthOf(g.status))).length
  return (
    <main className="main-content people-page">
      <Heading title="인사이트" description="조직의 흐름을 비교하고 변화가 필요한 지점을 발견하세요." action={<Button variant="secondary" onClick={() => { const b = new Blob([JSON.stringify(Object.fromEntries(metrics), null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'insight-report.json'; a.click() }}><Download size={14} /> 리포트 다운로드</Button>} />
      <div className="insight-filters card"><button type="button"><CalendarDays size={14} /> 2026년 <ChevronDown size={13} /></button><button type="button">전체 조직 <ChevronDown size={13} /></button><span>주의가 필요한 목표 {risky}개 · 진행 중 온보딩 {joiners.length}명</span></div>
      <div className="insight-metric-tabs">{metrics.map(([k, v]) => <button type="button" className={metric === k ? 'active' : ''} onClick={() => { setMetric(k); setSelectedOrg(null) }} key={k}><span>{k}</span><strong>{v}</strong></button>)}</div>
      <div className="insight-layout">
        <section className="card organization-line-chart">
          <div className="people-section-head"><div><strong>조직 비교 · {metric}</strong><span>차트의 조직 선을 선택하면 구성원 목록을 확인할 수 있어요.</span></div><div className="chart-legends"><span className="legend-linkedin">Product Group</span><span className="legend-referral">Growth Group</span><span className="legend-direct">Business Group</span></div></div>
          <div className="org-line-wrap"><div className="org-y-axis"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div><svg viewBox="0 0 700 250" preserveAspectRatio="none" role="img" aria-label="조직별 지표 비교 꺾은선 차트">
            <line x1="0" y1="15" x2="700" y2="15" /><line x1="0" y1="70" x2="700" y2="70" /><line x1="0" y1="125" x2="700" y2="125" /><line x1="0" y1="180" x2="700" y2="180" /><line x1="0" y1="235" x2="700" y2="235" />
            <polyline className="product-line" points="0,105 140,92 280,84 420,72 560,75 700,62" onClick={() => setSelectedOrg('Product Group')} />
            <polyline className="growth-line" points="0,125 140,118 280,96 420,101 560,80 700,70" onClick={() => setSelectedOrg('Growth Group')} />
            <polyline className="business-line" points="0,98 140,105 280,91 420,88 560,68 700,56" onClick={() => setSelectedOrg('Business Group')} />
          </svg><div className="org-x-axis">{['1월', '3월', '5월', '7월', '9월', '11월'].map((month) => <span key={month}>{month}</span>)}</div></div>
        </section>
        {selectedOrg && <aside className="chart-member-panel card"><div className="chart-panel-head"><div><span>구성원 목록</span><strong>{selectedOrg}</strong></div><button type="button" aria-label="닫기" onClick={() => setSelectedOrg(null)}><X size={17} /></button></div><div className="panel-metric"><span>{metric}</span><strong>{orgVal(selectedOrg)}</strong></div>{panelMembers.length === 0 && <Empty title="구성원이 없어요" />}{panelMembers.map((m) => <div className="chart-member" style={{ cursor: 'pointer' }} key={m.name} onClick={() => go('프로필', { name: m.name })}><Avatar name={m.name} tone={toneOf(m.name)} /><span><strong>{m.name}</strong><small>{m.role}</small></span><ChevronRight size={14} /></div>)}</aside>}
      </div>
      <section className="card role-trend-table"><div className="people-section-head"><div><strong>직무별 인원 추이</strong><span>최근 6개월의 직무별 재직 인원 변화</span></div></div><div className="role-table-head"><span>직무</span><span>6월</span><span>7월</span><span>8월</span><span>9월</span><span>10월</span><span>11월</span><span>증감</span></div>{[['엔지니어', 42, 43, 44, 46, 48, 51, '+9'], ['프로덕트 디자이너', 12, 12, 13, 14, 15, 15, '+3'], ['세일즈', 24, 25, 25, 27, 28, 29, '+5'], ['마케팅', 14, 14, 15, 15, 16, 17, '+3']].map((row) => <button type="button" onClick={() => setSelectedOrg(String(row[0]))} className="role-table-row" key={row[0]}>{row.map((cell, i) => i === 0 ? <strong key={i}>{cell}</strong> : i === row.length - 1 ? <span className="trend-positive" key={i}>{cell}</span> : <span key={i}>{cell}명</span>)}</button>)}</section>
    </main>
  )
}

/* ───────── 설정 ───────── */
export function SettingsPage() {
  const { s, set, toast, reset } = useApp()
  const [tab, setTab] = useState('권한')
  const [rec, setRec] = useState<'consent' | 'view' | 'del' | 'ai'>('consent')
  const [delReq, setDelReq] = useState(false)
  const [who, setWho] = useState('')
  const recNames = { consent: '동의 기록', view: '열람 기록', del: '삭제 요청', ai: 'AI 확정 이력' }
  const recs = s.rec[rec]
  const exportJson = () => { const b = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'talentflow-demo-data.json'; a.click(); toast('데이터를 내보냈어요.') }
  const importJson = (f: File | undefined) => { if (!f) return; f.text().then((t) => { try { const d = JSON.parse(t); if (d.v !== 3) throw new Error(); localStorage.setItem('talentflow-demo-v3', t); window.location.reload() } catch { toast('올바른 데이터 파일이 아니에요.') } }) }
  const navs: [string, React.ElementType, string][] = [['권한', ShieldCheck, '역할별 기능 접근'], ['데이터 기록', History, '동의·열람·삭제·AI 이력'], ['데이터 관리', FolderOpen, '내보내기·가져오기·초기화']]
  return (
    <main className="main-content people-page">
      <Heading title="설정" description="역할별 접근 권한과 개인정보 처리 기록을 관리하세요." action={<Button variant="primary" onClick={() => toast('변경사항은 즉시 저장돼요.')}>변경사항 저장</Button>} />
      <div className="settings-layout">
        <aside className="settings-nav card">{navs.map(([item, I, sub]) => <button type="button" className={tab === item ? 'active' : ''} onClick={() => setTab(item)} key={item}><I size={16} /><span><strong>{item}</strong><small>{sub}</small></span><ChevronRight size={14} /></button>)}</aside>
        {tab === '권한' && <section className="permission-settings card"><div className="people-section-head"><div><strong>역할별 기능 권한</strong><span>민감한 정보는 꼭 필요한 역할에만 허용하세요.</span></div><Badge tone="indigo">역할 {ROLES.length}개</Badge></div><div className="permission-table-head"><span>기능</span>{ROLES.map((r) => <span key={r}>{r}</span>)}</div>{PERM_NAMES.map((p, i) => <div className="permission-row" key={p}><strong>{p}</strong>{ROLES.map((r, k) => <button type="button" aria-label={`${p} ${r}`} className={s.perms[i][k] ? 'checked' : ''} key={r} onClick={() => { if (k === 0 && s.perms[i][k] && i === PERM_NAMES.length - 1) { toast('HR 담당자의 조직 설정 권한은 끌 수 없어요.'); return } set((d) => { d.perms[i][k] = !d.perms[i][k] }); toast('권한을 바꿨어요.') }}>{s.perms[i][k] && <Check size={13} />}</button>)}</div>)}<div className="permission-note"><Lock size={14} /> 원온원 비공개 메모는 작성자 본인 외에는 어떤 역할도 볼 수 없어요.</div></section>}
        {tab === '데이터 기록' && <section className="data-records card"><div className="people-section-head"><div><strong>데이터 기록</strong><span>개인정보 처리와 AI 제안 확정 내역을 투명하게 관리해요.</span></div><div style={{ display: 'flex', gap: 6 }}><Button variant="secondary" onClick={() => setDelReq(true)}>삭제 요청 접수</Button><Button variant="secondary" onClick={exportJson}><Download size={14} /> 내보내기</Button></div></div>
          <div className="record-tabs">{(Object.keys(recNames) as (keyof typeof recNames)[]).map((k) => <button type="button" className={rec === k ? 'active' : ''} onClick={() => setRec(k)} key={k}>{recNames[k]}</button>)}</div>
          <div className="record-table-head"><span>{rec === 'consent' ? '대상자' : '수행자'}</span><span>기록 내용</span><span>일시</span><span>상태 / 목적</span></div>
          {recs.length === 0 && <Empty title="기록이 없어요" />}
          {recs.map((r) => <div className="record-row" key={r.id}><span><span className="record-avatar">{r.who.slice(-2)}</span><strong>{r.who}</strong></span><span>{r.what}</span><span>{r.at}</span><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Badge tone={/처리|대기/.test(r.state) ? 'warning' : 'indigo'}>{r.state}</Badge>{rec === 'del' && r.state === '처리 중' && <Button variant="danger" onClick={() => { set((d) => { d.rec.del.find((x) => x.id === r.id)!.state = '삭제 완료'; const c = d.cands.find((x) => x.name === r.who); if (c) { c.deleted = true; d.interviews = d.interviews.filter((i) => i.candId !== c.id) } }); toast('삭제를 실행했어요.') }}>삭제 실행</Button>}</span></div>)}
          <div className="record-retention"><FileCheck2 size={15} /><span><strong>감사 로그 보관 정책</strong>모든 열람·변경 기록은 관련 법령과 회사 정책에 따라 3년간 보관됩니다.</span></div></section>}
        {tab === '데이터 관리' && <section className="data-records card"><div className="people-section-head"><div><strong>데모 데이터</strong><span>이 화면의 모든 변경은 브라우저에만 저장돼요. 서버로 전송하지 않아요.</span></div></div><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: 16 }}><Button variant="secondary" onClick={exportJson}><Download size={14} /> 내보내기</Button><label className="btn btn-secondary" style={{ cursor: 'pointer' }}><Upload size={14} /> 가져오기<input type="file" accept="application/json" hidden onChange={(e) => importJson(e.target.files?.[0])} /></label><Button variant="danger" onClick={reset}>처음 상태로 초기화</Button></div></section>}
      </div>
      {delReq && <Modal title="삭제 요청 접수" subtitle="지원자의 개인정보 삭제 요청을 기록해요" onClose={() => setDelReq(false)} actions={<><Button onClick={() => setDelReq(false)}>취소</Button><Button variant="primary" disabled={!who} onClick={() => { set((d) => { d.rec.del.unshift({ id: uid('r'), who, what: '지원자 전체 데이터', at: nowStamp(), state: '처리 중' }) }); toast('삭제 요청을 접수했어요.'); setDelReq(false); setRec('del'); setTab('데이터 기록') }}>접수</Button></>}><Field label="대상 지원자"><Select value={who} onChange={setWho} placeholder="선택" options={s.cands.filter((c) => !c.deleted).map((c) => c.name)} /></Field></Modal>}
    </main>
  )
}

export default function PeoplePage({ page }: { page: string }) {
  if (page === '조직도') return <OrgPage />
  if (page === '인사이트') return <InsightsPage />
  if (page === '설정') return <SettingsPage />
  return <ProfilePage />
}
export const _u = { Paperclip, Trash2 }
