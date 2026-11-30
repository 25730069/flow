import { useState } from 'react'
import { Check, ChevronRight, Download, Plus, Trash2, Upload } from 'lucide-react'
import { Badge, Button, Confirm, Empty, Field, Modal, MoreMenu, Select, TagInput, Toggle } from './ui'
import { Chip, Head, Meter, Notice, Page, Panel, Person, SearchBox, Stat, Tabs } from './kit'
import { PERM_NAMES, ROLES, TODAY, addDays, goalProgress, healthOf, joinerPhase, joinerProgress, memberOf, nowStamp, uid, useApp, ymd, type OrgNode } from './store'

/* ───────── 프로필 ───────── */
export function ProfilePage() {
  const { s, set, toast, can, route, go, user } = useApp()
  const [q, setQ] = useState('')
  const defaultName = route.params.name ?? (s.role === '구성원' ? '최유진' : '최유진')
  const m = memberOf(s, defaultName) ?? s.members[0]
  const [tab, setTab] = useState('역량')
  const [filter, setFilter] = useState('전체')
  const [modal, setModal] = useState<null | 'tl' | 'proj' | 'cert'>(null)
  const [tl, setTl] = useState({ type: '프로젝트 결과', title: '', text: '', cap: '' })
  const [pj, setPj] = useState({ name: '', period: '', role: '', result: '' })
  const [ct, setCt] = useState({ name: '', sub: '' })
  const [editInt, setEditInt] = useState(m.interest)
  const upd = (fn: (x: typeof m) => void) => set((d) => { const x = memberOf(d, m.name); if (x) fn(x) })
  const canEdit = s.role !== '구성원' || m.name === user
  const matches = q ? s.members.filter((x) => x.name.includes(q) || x.team.includes(q) || x.role.includes(q)).slice(0, 6) : []
  const types = ['전체', ...new Set(m.timeline.map((t) => t.type))]
  const tls = m.timeline.filter((t) => (filter === '전체' || t.type === filter) && (t.type !== '원온원' || can('원온원 메모 보기'))).sort((a, b) => b.date.localeCompare(a.date))
  return (
    <Page>
      <Head title="구성원 프로필" sub="채용에서 확인한 근거와 입사 후 성과가 하나의 타임라인으로 쌓여요." actions={<div style={{ position: 'relative' }}><SearchBox value={q} onChange={setQ} placeholder="구성원 검색" />{matches.length > 0 && <div className="tf-pop" style={{ width: 280, right: 'auto', left: 0 }}><ul>{matches.map((x) => <li key={x.name} onClick={() => { setQ(''); go('프로필', { name: x.name }) }}>{x.name}<small>{x.team} · {x.role}</small></li>)}</ul></div>}</div>} />
      <section className="x-panel" style={{ padding: 20, marginBottom: 16 }}>
        <div className="x-row between wrap">
          <div className="x-row" style={{ gap: 16 }}><Person name={m.name} sub={`${m.role} · ${m.team}${m.sub ? ' · ' + m.sub : ''}`} /><span className="x-muted x-small">매니저 {m.manager} · {m.email} · 입사 {ymd(m.joined)}</span></div>
          <div className="x-row"><Button onClick={() => go('원온원', { member: m.name })} disabled={!s.oneOnOnes[m.name]}>원온원</Button><Button onClick={() => go('업무 배정')} disabled={!can('업무 배정')}>업무 배정</Button></div>
        </div>
      </section>
      <Tabs value={tab} onChange={setTab} tabs={['역량', '타임라인', '프로젝트', '경력·평가', '관심·동기']} />
      {tab === '역량' && <div className="x-split"><Panel title="핵심 역량" sub="근거 개수는 타임라인과 연결돼요">
        {m.comps.length === 0 ? <Empty title="아직 역량 데이터가 없어요" /> : m.comps.map((c) => <div key={c.name} style={{ marginBottom: 14 }}><div className="x-row between"><strong className="x-strong">{c.name}</strong><button type="button" className="x-chip" onClick={() => { setTab('타임라인'); setFilter('전체') }}>Lv {c.level} · 근거 {c.evidence}개</button></div><Meter value={c.level * 20} /></div>)}</Panel>
        <div className="x-stack"><Panel title="스킬" actions={<span className="x-muted x-small">Enter로 추가</span>}>{canEdit ? <TagInput values={m.skills} onChange={(v) => upd((x) => { x.skills = v })} placeholder="스킬 추가" /> : <div className="x-row wrap">{m.skills.map((k) => <Badge key={k}>{k}</Badge>)}</div>}</Panel>
          <Panel title="언어·자격" actions={canEdit && <Button onClick={() => setModal('cert')}><Plus size={14} />자격</Button>}><div className="x-row wrap" style={{ marginBottom: 10 }}>{m.langs.map(([l, lv]) => <Badge key={l} tone="indigo">{l} · {lv}</Badge>)}</div>{m.certs.map((c) => <div key={c.name} className="x-row between" style={{ padding: '6px 0' }}><span><strong className="x-strong">{c.name}</strong> <span className="x-muted x-small">{c.sub}</span></span>{canEdit && <Button variant="ghost" onClick={() => upd((x) => { x.certs = x.certs.filter((k) => k.name !== c.name) })}><Trash2 size={13} /></Button>}</div>)}</Panel></div></div>}
      {tab === '타임라인' && <Panel title="역량 근거 타임라인" actions={canEdit && <Button onClick={() => setModal('tl')}><Plus size={14} />근거 추가</Button>}>
        <div className="x-toolbar">{types.map((t) => <Chip key={t} on={filter === t} onClick={() => setFilter(t)}>{t}</Chip>)}</div>
        {!can('원온원 메모 보기') && <Notice tone="warn">원온원 기록은 권한이 있는 역할에게만 보여요.</Notice>}
        <div className="x-tl" style={{ marginTop: 14 }}>{tls.map((t) => <div key={t.id}><div className="x-row"><Badge tone={t.type === '채용 면접' ? 'ai' : 'indigo'}>{t.type}</Badge>{t.cap && <Badge>{t.cap}</Badge>}{t.confirmed ? <span className="x-muted x-small">{t.by}</span> : <Button onClick={() => upd((x) => { const e = x.timeline.find((k) => k.id === t.id)!; e.confirmed = true; e.by = `${user} 확정` })}>확정</Button>}</div><strong style={{ marginTop: 6 }}>{t.title}</strong><p>{t.text}</p><small>{ymd(t.date)} · {t.source}</small></div>)}</div>
        {tls.length === 0 && <Empty title="기록이 없어요" />}</Panel>}
      {tab === '프로젝트' && <Panel title="프로젝트" actions={canEdit && <Button onClick={() => setModal('proj')}><Plus size={14} />프로젝트</Button>}>{m.projects.length === 0 ? <Empty title="프로젝트가 없어요" /> : <ul className="x-list">{m.projects.map((p) => <li key={p.id} className="x-row between"><div><strong className="x-strong">{p.name}</strong><div className="x-muted x-small">{p.period} · {p.role}</div><div className="x-sub">{p.result}</div></div>{canEdit && <Button variant="ghost" onClick={() => upd((x) => { x.projects = x.projects.filter((k) => k.id !== p.id) })}><Trash2 size={14} /></Button>}</li>)}</ul>}</Panel>}
      {tab === '경력·평가' && <div className="x-grid2"><Panel title="경력">{m.career.length === 0 ? <Empty title="경력 정보가 없어요" /> : <ul className="x-list">{m.career.map((c) => <li key={c.company}><strong className="x-strong">{c.company}</strong> · {c.title}<div className="x-muted x-small">{c.period}</div><div className="x-sub x-small">{c.note}</div></li>)}</ul>}</Panel>
        <Panel title="평가">{!can('구성원 평가 보기') ? <Notice tone="warn">평가를 볼 권한이 없어요.</Notice> : m.evals.length === 0 ? <Empty title="평가 기록이 없어요" /> : <ul className="x-list">{m.evals.map((e) => <li key={e.period}><div className="x-row between"><strong className="x-strong">{e.period}</strong><Badge tone="indigo">{e.overall}</Badge></div><div className="x-muted x-small">역량 {e.comp} · 성과 {e.perf}</div><p className="x-sub" style={{ margin: '6px 0 0' }}>{e.comment}</p></li>)}</ul>}</Panel></div>}
      {tab === '관심·동기' && <div className="x-grid2"><Panel title="관심 업무" actions={canEdit && <Button variant="primary" disabled={editInt === m.interest} onClick={() => { upd((x) => { x.interest = editInt }); toast('저장했어요.') }}>저장</Button>}><textarea className="x-textarea" disabled={!canEdit} value={editInt} onChange={(e) => setEditInt(e.target.value)} /></Panel>
        <Panel title="동기 요인"><TagInput values={m.motivation} onChange={(v) => canEdit && upd((x) => { x.motivation = v })} placeholder="추가" /><div className="x-strong" style={{ margin: '16px 0 6px' }}>강점</div><p className="x-sub" style={{ margin: 0 }}>{m.strengths || '아직 없어요.'}</p></Panel></div>}
      {modal === 'tl' && <Modal title="역량 근거 추가" onClose={() => setModal(null)} actions={<><Button onClick={() => setModal(null)}>취소</Button><Button variant="primary" disabled={!tl.title.trim()} onClick={() => { upd((x) => { x.timeline.unshift({ id: uid('tl'), type: tl.type, date: TODAY, title: tl.title, text: tl.text, source: `${user} 입력`, cap: tl.cap, by: `${user} 확정`, confirmed: true }); if (tl.cap) { const c = x.comps.find((k) => k.name === tl.cap); if (c) c.evidence += 1; else x.comps.push({ name: tl.cap, level: 3, evidence: 1 }) } }); toast('근거를 추가했어요.'); setModal(null); setTl({ type: '프로젝트 결과', title: '', text: '', cap: '' }) }}>추가</Button></>}><Field label="유형"><Select value={tl.type} onChange={(v) => setTl({ ...tl, type: v })} options={['프로젝트 결과', '피드백', '교육', '수상', '기타']} /></Field><Field label="제목" required><input value={tl.title} onChange={(e) => setTl({ ...tl, title: e.target.value })} /></Field><Field label="내용"><textarea value={tl.text} onChange={(e) => setTl({ ...tl, text: e.target.value })} /></Field><Field label="연결할 역량"><Select value={tl.cap} onChange={(v) => setTl({ ...tl, cap: v })} placeholder="선택 안 함" options={m.comps.map((c) => c.name)} /></Field></Modal>}
      {modal === 'proj' && <Modal title="프로젝트 추가" onClose={() => setModal(null)} actions={<><Button onClick={() => setModal(null)}>취소</Button><Button variant="primary" disabled={!pj.name.trim()} onClick={() => { upd((x) => { x.projects.push({ id: uid('p'), ...pj, file: '' }) }); toast('추가했어요.'); setModal(null); setPj({ name: '', period: '', role: '', result: '' }) }}>추가</Button></>}><Field label="프로젝트" required><input value={pj.name} onChange={(e) => setPj({ ...pj, name: e.target.value })} /></Field><div className="grid-two"><Field label="기간"><input value={pj.period} onChange={(e) => setPj({ ...pj, period: e.target.value })} /></Field><Field label="역할"><input value={pj.role} onChange={(e) => setPj({ ...pj, role: e.target.value })} /></Field></div><Field label="성과"><input value={pj.result} onChange={(e) => setPj({ ...pj, result: e.target.value })} /></Field></Modal>}
      {modal === 'cert' && <Modal title="자격 추가" onClose={() => setModal(null)} actions={<><Button onClick={() => setModal(null)}>취소</Button><Button variant="primary" disabled={!ct.name.trim()} onClick={() => { upd((x) => { x.certs.push({ ...ct }) }); toast('추가했어요.'); setModal(null); setCt({ name: '', sub: '' }) }}>추가</Button></>}><Field label="자격명" required><input value={ct.name} onChange={(e) => setCt({ ...ct, name: e.target.value })} /></Field><Field label="상세"><input value={ct.sub} onChange={(e) => setCt({ ...ct, sub: e.target.value })} placeholder="예: Administrator · 2025.06" /></Field></Modal>}
    </Page>
  )
}

/* ───────── 조직도 ───────── */
const flat = (n: OrgNode): OrgNode[] => [n, ...n.children.flatMap(flat)]
export function OrgPage() {
  const { s, set, toast, can } = useApp()
  const [sel, setSel] = useState(s.org.children[0]?.id ?? s.org.id)
  const [modal, setModal] = useState<null | '팀 신설' | '구성원 이동' | '겸직'>(null)
  const [f, setF] = useState({ parent: s.org.id, name: '', leader: '', member: '', to: '', date: TODAY })
  const [del, setDel] = useState<OrgNode | null>(null)
  const all = flat(s.org)
  const cur = all.find((n) => n.id === sel) ?? s.org
  const members = s.members.filter((m) => m.team === cur.name || m.group === cur.name)
  const perm = can('조직 설정 변경')
  const tree = (n: OrgNode): React.ReactNode => (<li key={n.id}><button type="button" className={`x-node ${sel === n.id ? 'on' : ''}`} onClick={() => setSel(n.id)}><div className="x-grow"><strong>{n.name}</strong><span>{n.leader} · {n.headcount}명</span></div><Badge tone="indigo">{n.rate}%</Badge></button>{n.children.length > 0 && <ul>{n.children.map(tree)}</ul>}</li>)
  const apply = () => {
    const immediate = f.date <= TODAY
    set((d) => {
      if (modal === '팀 신설') { const p = flat(d.org).find((x) => x.id === f.parent)!; if (immediate) p.children.push({ id: uid('o'), name: f.name, leader: f.leader || '-', headcount: 0, rate: 0, children: [] }); d.orgChanges.unshift({ id: uid('oc'), type: '팀 신설', parent: p.name, name: f.name, member: '', date: f.date, status: immediate ? '적용' : '예약', text: `${p.name} 아래 ${f.name} 신설` }) }
      else { const mem = memberOf(d, f.member)!; const toNode = flat(d.org).find((x) => x.name === f.to); if (immediate && modal === '구성원 이동') { const fromNode = flat(d.org).find((x) => x.name === mem.team); if (fromNode) fromNode.headcount = Math.max(0, fromNode.headcount - 1); if (toNode) toNode.headcount += 1; mem.timeline.unshift({ id: uid('tl'), type: '조직 이동', date: f.date, title: `${mem.team} → ${f.to}`, text: '조직이 변경됐어요.', source: '조직도', cap: '', by: '인사팀', confirmed: true }); mem.team = f.to } d.orgChanges.unshift({ id: uid('oc'), type: modal!, parent: '', name: '', member: f.member, date: f.date, status: immediate ? '적용' : '예약', text: modal === '겸직' ? `${mem.team} · ${f.to} 겸직` : `${mem.team} → ${f.to}` }) }
    })
    toast(immediate ? '조직 변경을 적용했어요.' : `${ymd(f.date)}에 적용되도록 예약했어요.`); setModal(null); setF({ ...f, name: '', leader: '', member: '', to: '' })
  }
  const valid = modal === '팀 신설' ? !!f.name.trim() : !!f.member && !!f.to
  return (
    <Page>
      <Head title="조직도" sub="팀 구성을 바꾸면 구성원 프로필 타임라인에도 기록돼요." actions={<><Button disabled={!perm} onClick={() => setModal('팀 신설')}>팀 신설</Button><Button disabled={!perm} onClick={() => setModal('구성원 이동')}>구성원 이동</Button><Button disabled={!perm} onClick={() => setModal('겸직')}>겸직 설정</Button></>} />
      {!perm && <Notice tone="warn">조직 설정을 변경할 권한이 없어요. (보기만 가능)</Notice>}
      <div className="x-split" style={{ marginTop: 12 }}>
        <Panel title="조직 구조"><div className="x-tree"><ul>{tree(s.org)}</ul></div></Panel>
        <div className="x-stack">
          <Panel title={cur.name} sub={`리더 ${cur.leader} · ${cur.headcount}명`} actions={cur.id !== s.org.id && perm && <MoreMenu items={[{ label: '삭제', danger: true, onClick: () => setDel(cur) }]} />}>
            <div className="x-muted x-small">온보딩·목표 달성률</div><Meter value={cur.rate} />
            <div className="x-strong" style={{ margin: '14px 0 6px' }}>구성원 ({members.length})</div>
            {members.length === 0 ? <p className="x-muted x-small">연결된 구성원이 없어요.</p> : members.map((m) => <div key={m.name} style={{ padding: '6px 0' }}><Person name={m.name} sub={m.role} /></div>)}
          </Panel>
          <Panel title="변경 이력"><ul className="x-list">{s.orgChanges.map((c) => <li key={c.id} className="x-row between"><div><Badge>{c.type}</Badge> <span className="x-sub">{c.member ? `${c.member}: ` : ''}{c.text}</span><div className="x-muted x-small">{ymd(c.date)}</div></div>{c.status === '예약' ? <Button onClick={() => { set((d) => { d.orgChanges.find((x) => x.id === c.id)!.status = '적용' }); toast('지금 적용했어요.') }}>지금 적용</Button> : <Badge tone="indigo">적용됨</Badge>}</li>)}</ul></Panel>
        </div>
      </div>
      {modal && <Modal title={modal} subtitle="적용일이 미래이면 예약돼요" onClose={() => setModal(null)} actions={<><Button onClick={() => setModal(null)}>취소</Button><Button variant="primary" disabled={!valid} onClick={apply}>{f.date > TODAY ? '예약' : '적용'}</Button></>}>
        {modal === '팀 신설' ? <><Field label="상위 조직"><Select value={f.parent} onChange={(v) => setF({ ...f, parent: v })} options={all.map((n) => ({ value: n.id, label: n.name }))} /></Field><Field label="팀 이름" required><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field><Field label="리더"><Select value={f.leader} onChange={(v) => setF({ ...f, leader: v })} placeholder="선택" options={s.members.map((m) => m.name)} /></Field></>
          : <><Field label="구성원" required><Select value={f.member} onChange={(v) => setF({ ...f, member: v })} placeholder="선택" options={s.members.filter((m) => m.role !== 'CEO').map((m) => ({ value: m.name, label: `${m.name} · ${m.team}` }))} /></Field><Field label={modal === '겸직' ? '겸직할 팀' : '이동할 팀'} required><Select value={f.to} onChange={(v) => setF({ ...f, to: v })} placeholder="선택" options={all.filter((n) => n.id !== s.org.id).map((n) => n.name)} /></Field></>}
        <Field label="적용일"><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
      </Modal>}
      {del && <Confirm tone="danger" title={`${del.name}을(를) 삭제할까요?`} text={del.children.length ? '하위 조직도 함께 삭제돼요.' : '삭제하면 되돌릴 수 없어요.'} confirmLabel="삭제" onClose={() => setDel(null)} onConfirm={() => { set((d) => { const rm = (n: OrgNode) => { n.children = n.children.filter((c) => c.id !== del.id); n.children.forEach(rm) }; rm(d.org) }); setSel(s.org.id); toast('삭제했어요.') }} />}
    </Page>
  )
}

/* ───────── 인사이트 ───────── */
export function InsightsPage() {
  const { s, go } = useApp()
  const joiners = s.joiners.filter((j) => !j.completed)
  const obRate = joiners.length ? Math.round(joiners.reduce((a, j) => { const [d, t] = joinerProgress(j); return a + (t ? d / t : 0) }, 0) / joiners.length * 100) : 0
  const tasks = s.tasks.filter((t) => t.state !== '제외')
  const conf = tasks.length ? Math.round((tasks.filter((t) => t.state === '확정').length / tasks.length) * 100) : 0
  const duties = s.joiners.filter((j) => j.jobId).flatMap((j) => (s.jobs.find((x) => x.id === j.jobId)?.duties ?? []).map((d) => ({ j, d })))
  const kept = duties.filter(({ j, d }) => s.tasks.some((t) => t.joinerId === j.id && t.state === '확정' && (t.duty === d || t.title === d))).length
  const promise = duties.length ? Math.round((kept / duties.length) * 100) : 0
  const goals = s.goals.filter((g) => g.level !== 'objective' || true)
  const dist = ['좋음', '어려움', '위험', '완료'].map((h) => ({ h, n: goals.filter((g) => healthOf(g.status) === h).length }))
  const risky = s.goals.filter((g) => healthOf(g.status) === '위험' || healthOf(g.status) === '어려움')
  const hard = Object.entries(s.oneOnOnes).filter(([, o]) => o.cond.w === 'hard')
  const teams = s.org.children.flatMap((g) => g.children)
  return (
    <Page>
      <Head title="인사이트" sub="채용 → 온보딩 → 업무가 이어지는 지점에서 새는 곳을 찾아요." />
      <div className="x-grid4" style={{ marginBottom: 20 }}><Stat label="온보딩 평균 진행률" value={obRate} unit="%" note={`${joiners.length}명 진행 중`} onClick={() => go('입사자')} /><Stat label="첫 업무 확정률" value={conf} unit="%" note={`${tasks.length}개 중`} onClick={() => go('첫 업무 추천')} /><Stat label="채용 약속 반영률" value={promise} unit="%" note={`${kept}/${duties.length} 업무`} onClick={() => go('채용 약속 대조')} /><Stat label="진행 중 목표" value={goals.filter((g) => !g.status.startsWith('완료')).length} unit="개" onClick={() => go('목표')} /></div>
      <div className="x-grid2">
        <Panel title="목표 상태 분포"><div className="x-chart">{dist.map((d) => <div key={d.h}><b>{d.n}</b><i style={{ height: `${(d.n / Math.max(1, ...dist.map((x) => x.n))) * 100}%`, background: d.h === '위험' ? 'var(--danger)' : d.h === '어려움' ? 'var(--warning)' : d.h === '완료' ? 'var(--border-strong)' : undefined }} /><span>{d.h}</span></div>)}</div></Panel>
        <Panel title="팀별 달성률">{teams.map((t) => <div key={t.id} style={{ marginBottom: 12 }}><div className="x-row between x-small"><span>{t.name}</span><span className="x-muted">{t.rate}%</span></div><Meter value={t.rate} tone={t.rate < 65 ? 'warn' : undefined} /></div>)}</Panel>
        <Panel title="주의가 필요한 목표" actions={<Button variant="ghost" onClick={() => go('목표')}>전체 <ChevronRight size={14} /></Button>}>{risky.length === 0 ? <Empty title="모두 순조로워요" /> : <ul className="x-list">{risky.map((g) => <li key={g.id} className="x-row between"><span>{g.name}<div className="x-muted x-small">{g.owner}</div></span><Badge tone={healthOf(g.status) === '위험' ? 'danger' : 'warning'}>{healthOf(g.status)}</Badge></li>)}</ul>}</Panel>
        <Panel title="컨디션 체크인 · 힘들어요">{hard.length === 0 ? <Empty title="해당 구성원이 없어요" /> : <ul className="x-list">{hard.map(([n]) => <li key={n} className="x-row between"><Person name={n} /><Button onClick={() => go('원온원', { member: n })}>원온원 열기</Button></li>)}</ul>}<p className="x-muted x-small" style={{ marginBottom: 0 }}>개인 단위 컨디션은 본인이 공유한 경우에만 보여요.</p></Panel>
      </div>
      <p className="x-muted x-small" style={{ marginTop: 14 }}>{joiners.map((j) => `${j.name}(${joinerPhase(j)})`).join(' · ')}</p>
    </Page>
  )
}

/* ───────── 설정 ───────── */
export function SettingsPage() {
  const { s, set, toast, reset } = useApp()
  const [tab, setTab] = useState('권한')
  const [rec, setRec] = useState<'consent' | 'view' | 'del' | 'ai'>('consent')
  const [company, setCompany] = useState('TALENT FLOW')
  const [notif, setNotif] = useState({ apply: true, eval: true, onboarding: true, digest: false })
  const [delReq, setDelReq] = useState(false)
  const [who, setWho] = useState('')
  const recs = s.rec[rec]
  const recNames = { consent: '동의 기록', view: '열람 기록', del: '삭제 요청', ai: 'AI 제안 확정' }
  const exportJson = () => { const b = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'talentflow-demo-data.json'; a.click(); toast('데이터를 내보냈어요.') }
  const importJson = (f: File | undefined) => { if (!f) return; f.text().then((t) => { try { const d = JSON.parse(t); if (d.v !== 3) throw new Error(); localStorage.setItem('talentflow-demo-v3', t); window.location.reload() } catch { toast('올바른 데이터 파일이 아니에요.') } }) }
  return (
    <Page>
      <Head title="설정" sub="권한과 개인정보 기록, 알림을 관리해요." />
      <Tabs value={tab} onChange={setTab} tabs={['권한', '개인정보 기록', '알림', '데이터']} />
      {tab === '권한' && <Panel flush title="역할별 권한" sub="변경 즉시 모든 화면에 적용돼요"><table className="x-matrix"><thead><tr><th>기능</th>{ROLES.map((r) => <th key={r}>{r}</th>)}</tr></thead><tbody>{PERM_NAMES.map((p, i) => <tr key={p}><td className="x-strong">{p}</td>{ROLES.map((r, k) => <td key={r}><Toggle on={s.perms[i][k]} label={`${p} ${r}`} onChange={(v) => { if (k === 0 && !v && i === PERM_NAMES.length - 1) { toast('HR 담당자의 조직 설정 권한은 끌 수 없어요.'); return } set((d) => { d.perms[i][k] = v }); toast('권한을 바꿨어요.') }} /></td>)}</tr>)}</tbody></table></Panel>}
      {tab === '개인정보 기록' && <><div className="x-toolbar">{(Object.keys(recNames) as (keyof typeof recNames)[]).map((k) => <Chip key={k} on={rec === k} onClick={() => setRec(k)}>{recNames[k]} {s.rec[k].length}</Chip>)}<Button onClick={() => setDelReq(true)}>삭제 요청 접수</Button></div>
        <Panel flush><table className="x-table"><thead><tr><th>대상</th><th>내용</th><th>일시</th><th>상태</th><th /></tr></thead><tbody>{recs.map((r) => <tr key={r.id}><td className="x-strong">{r.who}</td><td>{r.what}</td><td>{r.at}</td><td><Badge tone={/완료|확정/.test(r.state) ? 'indigo' : /처리|대기/.test(r.state) ? 'warning' : 'neutral'}>{r.state}</Badge></td><td>{rec === 'del' && r.state === '처리 중' && <Button variant="danger" onClick={() => { set((d) => { d.rec.del.find((x) => x.id === r.id)!.state = '삭제 완료'; const c = d.cands.find((x) => x.name === r.who); if (c) { c.deleted = true; d.interviews = d.interviews.filter((i) => i.candId !== c.id) } }); toast('삭제를 실행했어요.') }}>삭제 실행</Button>}{rec === 'consent' && r.state === '동의 대기' && <Button onClick={() => { set((d) => { d.rec.consent.find((x) => x.id === r.id)!.state = '동의 완료' }); toast('동의를 확인했어요.') }}>동의 처리</Button>}</td></tr>)}</tbody></table></Panel></>}
      {tab === '알림' && <Panel title="알림 설정"><ul className="x-list">{([['apply', '새 지원서가 들어왔을 때'], ['eval', '평가가 제출됐을 때'], ['onboarding', '온보딩 요청이 있을 때'], ['digest', '매일 아침 요약 메일']] as const).map(([k, l]) => <li key={k} className="x-row between"><span>{l}</span><Toggle on={notif[k]} label={l} onChange={(v) => { setNotif({ ...notif, [k]: v }); toast('저장했어요.') }} /></li>)}</ul><Field label="회사 이름"><input className="x-input" value={company} onChange={(e) => setCompany(e.target.value)} onBlur={() => toast('저장했어요.')} /></Field></Panel>}
      {tab === '데이터' && <Panel title="데모 데이터" sub="이 화면의 모든 변경은 브라우저에만 저장돼요 (서버 전송 없음)"><div className="x-row wrap"><Button onClick={exportJson}><Download size={14} />내보내기</Button><label className="btn btn-secondary" style={{ cursor: 'pointer' }}><Upload size={14} />가져오기<input type="file" accept="application/json" hidden onChange={(e) => importJson(e.target.files?.[0])} /></label><Button variant="danger" onClick={reset}>처음 상태로 초기화</Button></div></Panel>}
      {delReq && <Modal title="삭제 요청 접수" subtitle="지원자의 개인정보 삭제 요청을 기록해요" onClose={() => setDelReq(false)} actions={<><Button onClick={() => setDelReq(false)}>취소</Button><Button variant="primary" disabled={!who} onClick={() => { set((d) => { d.rec.del.unshift({ id: uid('r'), who, what: '지원자 전체 데이터', at: nowStamp(), state: '처리 중' }) }); toast('삭제 요청을 접수했어요.'); setDelReq(false); setRec('del') }}>접수</Button></>}><Field label="대상 지원자"><Select value={who} onChange={setWho} placeholder="선택" options={s.cands.filter((c) => !c.deleted).map((c) => c.name)} /></Field></Modal>}
    </Page>
  )
}

export default function PeoplePage({ page }: { page: string }) {
  if (page === '조직도') return <OrgPage />
  if (page === '인사이트') return <InsightsPage />
  if (page === '설정') return <SettingsPage />
  return <ProfilePage />
}

export const _u = { Check, addDays, goalProgress }
