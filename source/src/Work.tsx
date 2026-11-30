import { useEffect, useState } from 'react'
import { Check, ChevronDown, ChevronRight, Mic, Plus, Send, Sparkles, Square, Trash2 } from 'lucide-react'
import { Badge, Button, Checkbox, Confirm, Drawer, Empty, Field, Modal, MoreMenu, Segmented, Select, TagInput } from './ui'
import { Chip, Head, Meter, Notice, Page, Panel, Person, SearchBox, Stat, Tabs } from './kit'
import { TODAY, activeGoalsOf, addDays, dow, goalProgress, healthOf, md, mdw, memberOf, nowStamp, recommendAssignees, summarizeNote, uid, useApp, ymd, type Goal, type Meeting, type Todo } from './store'

const STATUSES = ['진행 중 · 좋음', '진행 중 · 어려움', '진행 중 · 위험', '완료']
const htone = (h: string) => h === '좋음' ? 'indigo' : h === '완료' ? 'neutral' : h === '어려움' ? 'warning' : 'danger'

/* ───────── 목표 ───────── */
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

export function GoalsPage() {
  const { s, set, toast, can, route } = useApp()
  const [cycle, setCycle] = useState('전체')
  const [q, setQ] = useState('')
  const [view, setView] = useState('트리')
  const [sel, setSel] = useState<string | undefined>(route.params.id ?? s.goals[0]?.id)
  const [modal, setModal] = useState<null | { goal?: Goal; parent?: string | null }>(null)
  const [del, setDel] = useState<Goal | null>(null)
  const cur = s.goals.find((g) => g.id === sel)
  const mine = s.role === '구성원'
  const user = s.role === '구성원' ? '최유진' : ''
  const visible = (g: Goal) => (cycle === '전체' || g.cycle === cycle) && (!q || g.name.includes(q) || g.owner.includes(q)) && (!mine || g.owner === user || s.goals.some((c) => c.parent === g.id && c.owner === user) || g.id === s.goals.find((x) => x.owner === user)?.parent)
  const roots = s.goals.filter((g) => g.parent === null)
  const kids = (id: string) => s.goals.filter((g) => g.parent === id)
  const toggle = (id: string) => set((d) => { const g = d.goals.find((x) => x.id === id)!; g.open = !g.open })
  const row = (g: Goal, depth: number): React.ReactNode => {
    const ch = kids(g.id); const p = goalProgress(s.goals, g)
    const show = visible(g) || ch.some((c) => visible(c) || kids(c.id).some(visible))
    if (!show) return null
    return (<div key={g.id}>
      <div className={`x-card-btn ${sel === g.id ? 'on' : ''}`} style={{ marginLeft: depth * 26, width: `calc(100% - ${depth * 26}px)`, marginBottom: 8 }} role="button" tabIndex={0} onClick={() => setSel(g.id)}>
        {ch.length > 0 ? <button type="button" aria-label="펼치기" style={{ background: 'transparent' }} onClick={(e) => { e.stopPropagation(); toggle(g.id) }}>{g.open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</button> : <span style={{ width: 16 }} />}
        <div className="x-grow"><div className="x-row"><strong className="x-strong">{g.name}</strong></div><div className="x-muted x-small">{g.owner} · {g.cycle} · ~{md(g.end)}</div></div>
        <Badge tone={htone(healthOf(g.status))}>{healthOf(g.status)}</Badge><div style={{ width: 90 }}><Meter value={p} tone={healthOf(g.status) === '위험' ? 'bad' : healthOf(g.status) === '어려움' ? 'warn' : undefined} /></div><span className="x-small x-sub" style={{ width: 34, textAlign: 'right' }}>{p}%</span>
      </div>
      {g.open && ch.map((c) => row(c, depth + 1))}
    </div>)
  }
  const upd = (fn: (g: Goal) => void) => cur && set((d) => { fn(d.goals.find((g) => g.id === cur.id)!) })
  const leaf = cur && kids(cur.id).length === 0
  return (
    <Page>
      <Head title="목표" sub="회사 목표부터 개인 업무까지 한 줄로 이어서 보고, 진행률은 하위 목표에서 자동으로 올라와요." actions={<Button variant="primary" onClick={() => setModal({ parent: null })}><Plus size={15} />목표 추가</Button>} />
      <div className="x-toolbar"><SearchBox value={q} onChange={setQ} placeholder="목표·담당 검색" /><Select value={cycle} onChange={setCycle} options={['전체', '2026 상반기', '2026 하반기', 'Q1']} /><Segmented values={['트리', '목록']} selected={view} onChange={setView} /></div>
      <div className="x-split">
        <div>{view === '트리' ? roots.map((g) => row(g, 0)) : <Panel flush><table className="x-table"><thead><tr><th>목표</th><th>담당</th><th>주기</th><th>상태</th><th>진행</th></tr></thead><tbody>{s.goals.filter(visible).map((g) => <tr key={g.id} className={`click ${sel === g.id ? 'sel' : ''}`} onClick={() => setSel(g.id)}><td className="x-strong">{g.name}</td><td>{g.owner}</td><td>{g.cycle}</td><td><Badge tone={htone(healthOf(g.status))}>{healthOf(g.status)}</Badge></td><td>{goalProgress(s.goals, g)}%</td></tr>)}</tbody></table></Panel>}
          {s.goals.filter(visible).length === 0 && <Empty title="목표가 없어요" />}</div>
        {cur ? (
          <Panel title={cur.name} actions={<MoreMenu items={[{ label: '수정', onClick: () => setModal({ goal: cur }) }, { label: '하위 목표 추가', onClick: () => setModal({ parent: cur.id }) }, { label: '삭제', danger: true, onClick: () => setDel(cur) }]} />}>
            <div className="x-stack" style={{ gap: 14 }}>
              <p className="x-sub" style={{ margin: 0, lineHeight: 1.6 }}>{cur.desc || '설명이 없어요.'}</p>
              <dl className="x-kv"><dt>담당</dt><dd>{cur.owner}</dd><dt>주기</dt><dd>{cur.cycle} · ~{ymd(cur.end)}</dd><dt>상태</dt><dd><Select value={cur.status.startsWith('완료') ? '완료' : cur.status} onChange={(v) => { upd((g) => { g.status = v; if (v === '완료' && !kids(g.id).length) g.progress = 100 }); toast('상태를 바꿨어요.') }} options={STATUSES} /></dd><dt>진행률</dt><dd>{leaf ? <div className="x-row"><input type="range" min={0} max={100} step={5} value={cur.progress} style={{ accentColor: '#00C40A', padding: 0 }} onChange={(e) => upd((g) => { g.progress = +e.target.value })} /><b>{cur.progress}%</b></div> : <span>{goalProgress(s.goals, cur)}% <span className="x-muted x-small">(하위 {kids(cur.id).length}개 평균)</span></span>}</dd></dl>
              <div><div className="x-strong x-small" style={{ marginBottom: 6 }}>승인 흐름</div><div className="x-row wrap">{cur.approval.map((a, i) => <span key={a} className="x-row" style={{ gap: 4 }}>{i > 0 && <ChevronRight size={13} className="x-muted" />}<Badge tone="indigo">{a}</Badge></span>)}</div></div>
              {kids(cur.id).length > 0 && <div><div className="x-strong x-small" style={{ marginBottom: 6 }}>하위 목표</div>{kids(cur.id).map((k) => <button type="button" key={k.id} className="x-card-btn" style={{ marginBottom: 6 }} onClick={() => setSel(k.id)}><span className="x-grow">{k.name}</span><span className="x-small">{goalProgress(s.goals, k)}%</span></button>)}</div>}
              <div className="x-row"><Button onClick={() => setModal({ parent: cur.id })}><Plus size={14} />하위 목표</Button><Button disabled={!can('업무 배정')} onClick={() => { window.location.hash = '/' + encodeURIComponent('업무 배정') + '?goal=' + cur.id }}>이 목표로 업무 배정</Button></div>
            </div>
          </Panel>
        ) : <Empty title="목표를 선택하세요" />}
      </div>
      {modal && <GoalModal goal={modal.goal} parent={modal.parent} onClose={() => setModal(null)} />}
      {del && <Confirm tone="danger" title="목표를 삭제할까요?" text={kids(del.id).length ? `하위 목표 ${kids(del.id).length}개도 함께 삭제돼요.` : '삭제하면 되돌릴 수 없어요.'} confirmLabel="삭제" onClose={() => setDel(null)} onConfirm={() => { set((d) => { const ids = new Set<string>([del.id]); let ch = true; while (ch) { ch = false; d.goals.forEach((g) => { if (g.parent && ids.has(g.parent) && !ids.has(g.id)) { ids.add(g.id); ch = true } }) } d.goals = d.goals.filter((g) => !ids.has(g.id)) }); setSel(s.goals.find((g) => g.id !== del.id)?.id); toast('삭제했어요.') }} />}
    </Page>
  )
}

/* ───────── 업무 배정 ───────── */
export function AssignmentPage() {
  const { s, set, toast, can, route, user } = useApp()
  const [task, setTask] = useState('고객 온보딩 가이드 개선 및 활성화 지표 분석')
  const [due, setDue] = useState(addDays(TODAY, 21))
  const [parent, setParent] = useState(route.params.goal ?? 'g1')
  const [res, setRes] = useState<ReturnType<typeof recommendAssignees> | null>(null)
  const [drawer, setDrawer] = useState<string | null>(null)
  const [pick, setPick] = useState<string | null>(null)
  useEffect(() => { setRes(recommendAssignees(s, task)) }, []) // eslint-disable-line
  const recent = s.goals.filter((g) => g.source === '배정')
  const dm = drawer ? memberOf(s, drawer) : undefined
  const assign = (name: string) => {
    set((d) => {
      const id = uid('g'); d.goals.push({ id, parent: parent && d.goals.some((g) => g.id === parent) ? parent : null, level: 'child', name: task, owner: name, cycle: '2026 하반기', end: due, progress: 0, status: '진행 중 · 좋음', desc: `${user}님이 AI 추천을 바탕으로 배정했어요.`, files: [], approval: [`${user} 배정`, `${name} 수락`], open: true, source: '배정' })
      const m = memberOf(d, name); m?.timeline.unshift({ id: uid('tl'), type: '업무 배정', date: TODAY, title: task, text: `${user}님이 업무를 배정했어요. 기한 ${due}.`, source: '업무 배정', cap: '', by: `${user} 배정`, confirmed: true })
      d.feed.unshift({ id: uid('f'), text: `${name}님에게 업무 “${task}”를 배정했어요.`, at: nowStamp(), to: '목표' })
      d.rec.view.unshift({ id: uid('r'), who: user, what: `${name} · 역량 프로필`, at: nowStamp(), state: '업무 배정' })
    })
    toast(`${name}님에게 배정했어요.`); setPick(null)
  }
  return (
    <Page>
      <Head title="업무 배정" sub="구성원의 역량 근거·현재 업무량·일정을 함께 보고 담당자를 정해요. 최종 결정은 사람이 해요." />
      {!can('업무 배정') && <Notice tone="warn">현재 역할은 업무를 배정할 수 없어요. (설정 → 권한)</Notice>}
      <div className="x-split left" style={{ marginTop: 12 }}>
        <Panel title="배정할 업무">
          <div className="x-stack" style={{ gap: 12 }}>
            <Field label="업무 내용"><textarea className="x-textarea" value={task} onChange={(e) => setTask(e.target.value)} /></Field>
            <Field label="기한"><input className="x-input" type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
            <Field label="연결할 목표"><Select value={parent} onChange={setParent} placeholder="연결 안 함" options={s.goals.map((g) => ({ value: g.id, label: g.name }))} /></Field>
            <Button variant="primary" disabled={task.trim().length < 3} onClick={() => setRes(recommendAssignees(s, task))}><Sparkles size={14} />담당자 추천</Button>
          </div>
        </Panel>
        <div className="x-stack">
          {!res ? <Empty title="업무를 입력하고 추천을 받아보세요" /> : res.map((r, i) => (
            <Panel key={r.m.name} title={`${i + 1}순위 · ${r.m.name}`} sub={`${r.m.team} · ${r.m.role}`} actions={<><Badge tone="ai">적합도 {r.score}</Badge></>}>
              <div className="x-grid2">
                <div><div className="x-muted x-small">업무량 {r.load}%</div><Meter value={r.load} tone={r.load > 80 ? 'bad' : r.load > 65 ? 'warn' : undefined} /><div className="x-muted x-small" style={{ marginTop: 8 }}>진행 중 목표 {r.goals.length}개{r.conflicts ? ` · 내일 일정 ${r.conflicts}건` : ''}</div></div>
                <div><div className="x-muted x-small">근거</div><div className="x-row wrap" style={{ gap: 4 }}>{r.m.comps.slice(0, 3).map((c) => <Badge key={c.name} tone="indigo">{c.name} Lv{c.level}</Badge>)}{r.hits.slice(0, 2).map((h) => <Badge key={h}>#{h}</Badge>)}</div>{r.m.interest && <div className="x-small x-sub" style={{ marginTop: 6 }}>관심: {r.m.interest}</div>}</div>
              </div>
              <div className="x-row" style={{ marginTop: 12, justifyContent: 'flex-end' }}><Button onClick={() => setDrawer(r.m.name)}>근거 보기</Button><Button variant="primary" disabled={!can('업무 배정')} onClick={() => setPick(r.m.name)}>배정하기</Button></div>
            </Panel>))}
          {recent.length > 0 && <Panel title="최근 배정"><ul className="x-list">{recent.map((g) => <li key={g.id} className="x-row between"><span>{g.name}</span><span className="x-muted x-small">{g.owner} · ~{md(g.end)}</span></li>)}</ul></Panel>}
        </div>
      </div>
      {dm && <Drawer title={`${dm.name}님의 근거`} badge={<Badge tone="ai">역량 프로필</Badge>} onClose={() => setDrawer(null)}>
        {dm.timeline.slice(0, 4).map((t) => <div className="source-original" key={t.id}><span>{t.type}{t.cap ? ` · ${t.cap}` : ''}</span><p>{t.title}</p><small>{t.source} · {ymd(t.date)}</small></div>)}
        <div className="privacy-note"><span>열람 기록은 개인정보 기록에 남아요. 원온원 메모는 포함되지 않아요.</span></div></Drawer>}
      {pick && <Confirm title={`${pick}님에게 배정할까요?`} text={<>“{task}” · 기한 {ymd(due)}</>} confirmLabel="배정" onClose={() => setPick(null)} onConfirm={() => assign(pick)} />}
    </Page>
  )
}

/* ───────── 원온원 ───────── */
const FACES = [['good', '😊', '좋아요'], ['soso', '😐', '보통'], ['hard', '😣', '힘들어요']] as const
export function OneOnOnePage() {
  const { s, set, toast, go, route, user } = useApp()
  const names = Object.keys(s.oneOnOnes)
  const [name, setName] = useState(route.params.member && s.oneOnOnes[route.params.member] ? route.params.member : names[0])
  const o = s.oneOnOnes[name]
  const m = memberOf(s, name)
  const [act, setAct] = useState('')
  const [noteDraft, setNoteDraft] = useState(o?.note ?? '')
  const [cond, setCond] = useState<'good' | 'soso' | 'hard'>('good')
  const [msg, setMsg] = useState('')
  const [fb, setFb] = useState(4)
  useEffect(() => { setNoteDraft(s.oneOnOnes[name]?.note ?? '') }, [name]) // eslint-disable-line
  if (!o) return <Page><Empty title="원온원 대상이 없어요" /></Page>
  const upd = (fn: (x: typeof o) => void) => set((d) => { fn(d.oneOnOnes[name]) })
  const cycleDays = o.cycle === '매주' ? 7 : o.cycle === '격주' ? 14 : 30
  const saveNote = () => upd((x) => { x.note = noteDraft })
  const emoji = (k: string) => FACES.find((f) => f[0] === k)?.[1]
  return (
    <Page>
      <Head title="원온원" sub="기록은 평가 점수에 자동 반영되지 않아요. 요약은 담당자가 확인한 뒤에만 프로필에 남아요." actions={<><Select value={name} onChange={setName} options={names} /><Select value="" placeholder="+ 구성원 추가" onChange={(n) => { set((d) => { if (!d.oneOnOnes[n]) d.oneOnOnes[n] = { cycle: '격주', prev: TODAY, next: addDays(TODAY, 14), cond: { p: 'good', o: 'good', w: 'good' }, note: '', summary: null, memo: '', actions: [], checkin: null, checkMsg: '', checkSent: false, fb: null, fbMsg: '', fbSent: false } }); setName(n) }} options={s.members.filter((m) => !s.oneOnOnes[m.name] && !/CEO/.test(m.role)).map((m) => m.name)} /></>} />
      <div className="x-split">
        <div className="x-stack">
          <Panel title={name} sub={m ? `${m.team} · ${m.role}` : ''} actions={<Button onClick={() => go('프로필', { name })}>프로필</Button>}>
            <div className="x-grid3" style={{ marginBottom: 14 }}>
              <Field label="주기"><Select value={o.cycle} onChange={(v) => upd((x) => { x.cycle = v })} options={['매주', '격주', '매월']} /></Field>
              <Field label="지난 원온원"><input className="x-input" type="date" value={o.prev} onChange={(e) => upd((x) => { x.prev = e.target.value })} /></Field>
              <Field label="다음 원온원"><input className="x-input" type="date" value={o.next} onChange={(e) => upd((x) => { x.next = e.target.value })} /></Field>
            </div>
            <div className="x-row" style={{ marginBottom: 12 }}><span className="x-muted x-small">컨디션 체크인</span>{o.checkin !== null ? <Badge tone="indigo">{emoji(o.cond.w)} 응답 완료 {o.checkMsg && `· “${o.checkMsg}”`}</Badge> : o.checkSent ? <Badge tone="warning">응답 대기</Badge> : <Badge>미요청</Badge>}<Button onClick={() => { upd((x) => { x.checkSent = true }); toast(`${name}님에게 체크인을 요청했어요.`) }}><Send size={13} />요청</Button></div>
            <Field label="대화 노트"><textarea className="x-textarea" style={{ minHeight: 180 }} value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} onBlur={saveNote} placeholder="이번 원온원에서 나눈 이야기를 적어요" /></Field>
            <div className="x-row" style={{ marginTop: 10 }}>
              <Button onClick={() => { saveNote(); upd((x) => { x.note = noteDraft; x.summary = summarizeNote(noteDraft) }); toast('요약을 만들었어요.') }} disabled={noteDraft.trim().length < 10}><Sparkles size={14} />AI 요약</Button>
              <Button variant="primary" disabled={!noteDraft.trim()} onClick={() => { upd((x) => { x.note = noteDraft; x.prev = TODAY; x.next = addDays(TODAY, cycleDays) }); toast(`기록을 완료했어요. 다음 원온원은 ${mdw(addDays(TODAY, cycleDays))}예요.`) }}><Check size={14} />기록 완료</Button>
            </div>
          </Panel>
          {o.summary && <Panel title="AI 요약" sub="확인 후 프로필에 남길 수 있어요" actions={<Button onClick={() => { if (!o.summary) return; set((d) => { memberOf(d, name)?.timeline.unshift({ id: uid('tl'), type: '원온원', date: TODAY, title: o.summary!.topics[0]?.p.slice(0, 40) || '원온원 기록', text: o.summary!.keywords.join(' · '), source: `원온원 기록 · ${user}`, cap: '관심 업무', by: `${user} 확인`, confirmed: true }) }); toast('프로필 타임라인에 기록했어요.') }}>프로필에 기록</Button>}>
            <div className="x-row wrap" style={{ marginBottom: 10 }}>{o.summary.keywords.map((k) => <Badge key={k} tone="ai">#{k}</Badge>)}</div>
            {o.summary.topics.map((t) => <div key={t.t} style={{ marginBottom: 8 }}><div className="x-strong x-small">{t.t}</div><div className="x-sub" style={{ lineHeight: 1.6 }}>{t.p}</div></div>)}
          </Panel>}
          <Panel title="후속 액션" actions={<span className="x-muted x-small">{o.actions.filter((a) => a.done).length}/{o.actions.length}</span>}>
            <ul className="x-list">{o.actions.map((a) => <li key={a.id} className="x-row between"><span className="x-row"><Checkbox checked={a.done} onChange={(v) => upd((x) => { x.actions.find((y) => y.id === a.id)!.done = v })} /><span style={{ textDecoration: a.done ? 'line-through' : 'none' }}>{a.text}</span></span><Button variant="ghost" onClick={() => upd((x) => { x.actions = x.actions.filter((y) => y.id !== a.id) })}><Trash2 size={14} /></Button></li>)}</ul>
            <div className="x-row"><input className="x-input" value={act} placeholder="후속 액션 추가" onChange={(e) => setAct(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && act.trim()) { upd((x) => { x.actions.push({ id: uid('a'), text: act.trim(), done: false }) }); setAct('') } }} /><Button disabled={!act.trim()} onClick={() => { upd((x) => { x.actions.push({ id: uid('a'), text: act.trim(), done: false }) }); setAct('') }}>추가</Button></div>
          </Panel>
          <Panel title="비공개 메모" sub="나만 볼 수 있어요"><textarea className="x-textarea" style={{ minHeight: 80 }} value={o.memo} onChange={(e) => upd((x) => { x.memo = e.target.value })} /></Panel>
        </div>
        <div className="x-stack">
          <div className="x-phone">
            <header><span className="x-muted x-small">구성원 화면 미리보기</span><div><strong>{name}님, 이번 주는 어때요?</strong></div></header>
            <div>
              <section><div className="x-strong" style={{ marginBottom: 10 }}>컨디션 체크인</div>
                <div className="x-emoji">{FACES.map(([k, e, l]) => <button type="button" key={k} className={cond === k ? 'on' : ''} onClick={() => setCond(k)}><i>{e}</i>{l}</button>)}</div>
                <textarea className="x-textarea" style={{ minHeight: 60, marginTop: 10 }} placeholder="남기고 싶은 말 (선택)" value={msg} onChange={(e) => setMsg(e.target.value)} />
                <Button variant="primary" className="" onClick={() => { upd((x) => { x.checkin = 1; x.cond = { p: cond, o: cond, w: cond }; x.checkMsg = msg }); toast('체크인을 보냈어요.') }}>보내기</Button></section>
              <section><div className="x-strong" style={{ marginBottom: 10 }}>원온원 피드백 (1–5)</div><div className="x-row">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} className={`x-chip ${fb === n ? 'on' : ''}`} style={{ flex: 1, justifyContent: 'center' }} onClick={() => setFb(n)}>{n}</button>)}</div>
                <Button onClick={() => { upd((x) => { x.fb = fb; x.fbSent = true }); toast('피드백을 보냈어요.') }}>{o.fbSent ? `제출됨 (${o.fb}점)` : '제출'}</Button></section>
            </div>
          </div>
        </div>
      </div>
    </Page>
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

export function MeetingsPage() {
  const { s, set, toast, route } = useApp()
  const [tab, setTab] = useState('예정')
  const [sel, setSel] = useState<string | undefined>(route.params.id ?? s.meetings[0]?.id)
  const [modal, setModal] = useState<null | 'new' | Meeting>(null)
  const [del, setDel] = useState<Meeting | null>(null)
  const [slots, setSlots] = useState<{ date: string; time: string }[] | null>(null)
  const list = s.meetings.filter((m) => tab === '예정' ? !m.unscheduled && m.date >= TODAY && !m.summary : tab === '지난' ? !m.unscheduled && (m.date < TODAY || !!m.summary) : !!m.unscheduled).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const cur = s.meetings.find((m) => m.id === sel)
  const upd = (fn: (m: Meeting) => void) => cur && set((d) => { fn(d.meetings.find((m) => m.id === cur.id)!) })
  const findSlots = (m: Meeting) => { const out: { date: string; time: string }[] = []; for (let i = 1; i <= 7 && out.length < 3; i++) { const dt = addDays(TODAY, i); const w = new Date(dt + 'T00:00:00').getDay(); if (w === 0 || w === 6) continue; for (const t of ['10:00', '14:00', '16:00']) { if (!s.meetings.some((x) => x.date === dt && x.time === t && x.attendees.some((a) => m.attendees.includes(a))) && out.length < 3) { out.push({ date: dt, time: t }); break } } } return out }
  return (
    <Page>
      <Head title="미팅" sub="미팅 노트를 정리하면 후속 업무를 제안하고, 다음 미팅 시간도 찾아줘요." actions={<Button variant="primary" onClick={() => setModal('new')}><Plus size={15} />미팅 만들기</Button>} />
      <Tabs value={tab} onChange={setTab} tabs={['예정', '지난', '일정 미정']} />
      <div className="x-split left">
        <div className="x-stack" style={{ gap: 8 }}>{list.length === 0 ? <Empty title="미팅이 없어요" /> : list.map((m) => <button type="button" key={m.id} className={`x-card-btn ${sel === m.id ? 'on' : ''}`} onClick={() => { setSel(m.id); setSlots(null) }}><div className="x-grow"><strong className="x-strong">{m.title}</strong><div className="x-muted x-small">{m.unscheduled ? '일정 조율 필요' : `${mdw(m.date)} ${m.time} · ${m.dur}분`}{m.repeat !== '없음' && ` · ${m.repeat}`}</div></div>{m.summary && <Badge tone="ai">요약</Badge>}</button>)}</div>
        {cur ? (
          <Panel title={cur.title} sub={cur.unscheduled ? '일정 미정' : `${mdw(cur.date)} ${cur.time} · ${cur.dur}분 · ${cur.attendees.join(', ')}`} actions={<MoreMenu items={[{ label: '수정', onClick: () => setModal(cur) }, { label: '삭제', danger: true, onClick: () => setDel(cur) }]} />}>
            {cur.unscheduled ? <><Notice>참석자 {cur.attendees.join(', ')}의 일정을 확인해 가능한 시간을 찾아요.</Notice><div className="x-row" style={{ marginTop: 12 }}><Button variant="primary" onClick={() => setSlots(findSlots(cur))}>가능한 시간 찾기</Button></div>
              {slots && <div className="x-stack" style={{ marginTop: 12, gap: 8 }}>{slots.map((sl) => <button type="button" className="x-card-btn" key={sl.date + sl.time} onClick={() => { upd((m) => { m.date = sl.date; m.time = sl.time; m.unscheduled = false }); toast('일정을 확정했어요.'); setSlots(null); setTab('예정') }}>{mdw(sl.date)} {sl.time}<span className="x-muted x-small" style={{ marginLeft: 'auto' }}>모두 가능</span></button>)}</div>}</> : <>
              <div className="x-row" style={{ marginBottom: 12 }}>
                {!cur.recording ? <Button onClick={() => { upd((m) => { m.recording = true }); toast('녹음을 시작했어요. (데모)') }}><Mic size={14} />녹음 시작</Button> : <Button variant="danger" onClick={() => { upd((m) => { m.recording = false; if (!m.notes.trim()) m.notes = '데모 녹취: 이번 주 지표 리뷰를 진행했습니다.\n담당자가 대시보드를 업데이트하기로 했습니다.\n다음 주까지 실험 결과를 정리해 공유합니다.' }); toast('녹음을 마치고 노트에 옮겼어요.') }}><Square size={14} />녹음 종료</Button>}
                {cur.recording && <Badge tone="danger">● 녹음 중</Badge>}
              </div>
              <Field label="미팅 노트"><textarea className="x-textarea" style={{ minHeight: 150 }} value={cur.notes} onChange={(e) => upd((m) => { m.notes = e.target.value })} /></Field>
              <div className="x-row" style={{ marginTop: 10 }}><Button disabled={cur.notes.trim().length < 10} onClick={() => { const acts = extractActions(cur.notes, cur.attendees); upd((m) => { m.summary = { text: cur.notes.split('\n').slice(0, 2).join(' '), actions: acts } }); toast(acts.length ? `후속 업무 ${acts.length}개를 찾았어요.` : '요약을 만들었어요.') }}><Sparkles size={14} />AI 요약·후속 업무</Button></div>
              {cur.summary && <div className="x-stack" style={{ marginTop: 16, gap: 10 }}>
                <Notice tone="ai">{cur.summary.text}</Notice>
                {cur.summary.actions.length === 0 ? <p className="x-muted">추출된 후속 업무가 없어요.</p> : cur.summary.actions.map((a) => <div key={a.id} className="x-panel" style={{ padding: 12 }}><div className="x-row between wrap"><div><div className="x-strong">{a.text}</div><div className="x-muted x-small">{a.owner} · ~{md(a.due)}</div></div>
                  {a.state === '제안' ? <div className="x-row"><Button onClick={() => { set((d) => { d.todos.unshift({ id: uid('td'), group: '높음', title: a.text, source: '미팅 기록', time: '오늘', kind: 'meeting', detail: `${cur.title}에서 나온 후속 업무예요.`, quote: `“${a.text}”`, status: '저장됨' }); d.meetings.find((x) => x.id === cur.id)!.summary!.actions.find((x) => x.id === a.id)!.state = 'todo' }); toast('할 일로 저장했어요.') }}>할 일로</Button><Button onClick={() => { set((d) => { d.goals.push({ id: uid('g'), parent: null, level: 'child', name: a.text, owner: a.owner, cycle: '2026 하반기', end: a.due, progress: 0, status: '진행 중 · 좋음', desc: `${cur.title}에서 만든 목표예요.`, files: [], approval: [], open: true }); d.meetings.find((x) => x.id === cur.id)!.summary!.actions.find((x) => x.id === a.id)!.state = 'goal' }); toast('목표로 추가했어요.') }}>목표로</Button></div> : <Badge tone="indigo">{a.state === 'todo' ? '할 일로 저장됨' : '목표로 추가됨'}</Badge>}</div></div>)}
              </div>}
              <div style={{ marginTop: 16 }}><div className="x-strong x-small" style={{ marginBottom: 6 }}>다음 미팅</div>
                {cur.next ? <div className="x-row between x-panel" style={{ padding: 12 }}><span>{mdw(cur.next.date)} {cur.next.time} <span className="x-muted x-small">{cur.next.note}</span></span>{cur.next.confirmed ? <Badge tone="indigo">확정</Badge> : <Button variant="primary" onClick={() => { set((d) => { const m = d.meetings.find((x) => x.id === cur.id)!; m.next!.confirmed = true; d.meetings.push({ ...structuredClone(m), id: uid('mt'), date: m.next!.date, time: m.next!.time, notes: '', summary: null, next: undefined, recording: false }) }); toast('다음 미팅을 만들었어요.') }}>확정</Button>}</div>
                  : <Button onClick={() => { const sl = findSlots(cur)[0]; if (!sl) return; upd((m) => { m.next = { ...sl, note: '모든 참석자 가능', confirmed: false } }); toast('가능한 시간을 제안했어요.') }}>다음 미팅 시간 제안</Button>}</div></>}
          </Panel>
        ) : <Empty title="미팅을 선택하세요" />}
      </div>
      {modal && <MeetingModal m={modal === 'new' ? undefined : modal} onClose={() => setModal(null)} />}
      {del && <Confirm tone="danger" title="미팅을 삭제할까요?" text="삭제하면 되돌릴 수 없어요." confirmLabel="삭제" onClose={() => setDel(null)} onConfirm={() => { set((d) => { d.meetings = d.meetings.filter((m) => m.id !== del.id) }); setSel(undefined); toast('삭제했어요.') }} />}
    </Page>
  )
}

/* ───────── 오늘의 할 일 ───────── */
export function TodosPage() {
  const { s, set, toast, go } = useApp()
  const [tab, setTab] = useState('제안')
  const [open, setOpen] = useState<string | null>(null)
  const [add, setAdd] = useState(false)
  const [nt, setNt] = useState({ title: '', group: '보통' })
  const list = s.todos.filter((t) => tab === '제안' ? t.status === '제안' : tab === '내 할 일' ? t.status === '저장됨' : t.status === '완료')
  const setSt = (id: string, st: Todo['status']) => set((d) => { d.todos.find((t) => t.id === id)!.status = st })
  const run = (t: Todo) => {
    if (t.kind === 'goal') go('목표'); else if (t.kind === 'oneonone') go('원온원')
    else { set((d) => { d.todos.find((x) => x.id === t.id)!.status = '완료'; if (t.kind === 'message') d.feed.unshift({ id: uid('f'), text: `메시지를 보냈어요: ${t.title}`, at: nowStamp() }); if (t.kind === 'approval') d.feed.unshift({ id: uid('f'), text: `결재를 승인했어요: ${t.title}`, at: nowStamp() }) }); toast(t.kind === 'message' ? '메시지를 보내고 완료 처리했어요.' : t.kind === 'approval' ? '승인하고 완료 처리했어요.' : '완료 처리했어요.') }
  }
  const verb = (k: string) => k === 'message' ? '메시지 보내기' : k === 'approval' ? '승인하기' : k === 'goal' ? '목표 열기' : k === 'oneonone' ? '원온원 열기' : '완료'
  return (
    <Page>
      <Head title="오늘의 할 일" sub="메신저·문서·미팅에서 놓치기 쉬운 일을 모아 제안해요. 저장하기 전까지는 제안일 뿐이에요." actions={<Button onClick={() => setAdd(true)}><Plus size={14} />직접 추가</Button>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: '제안', label: '제안', count: s.todos.filter((t) => t.status === '제안').length }, { id: '내 할 일', label: '내 할 일', count: s.todos.filter((t) => t.status === '저장됨').length }, { id: '완료', label: '완료', count: s.todos.filter((t) => t.status === '완료').length }]} />
      {list.length === 0 ? <Panel><Empty title={tab === '제안' ? '새로운 제안이 없어요' : tab === '내 할 일' ? '저장한 할 일이 없어요' : '완료한 일이 없어요'} /></Panel> : (['긴급', '높음', '보통'] as const).map((g) => { const items = list.filter((t) => t.group === g); return items.length ? (
        <Panel key={g} title={g} sub={`${items.length}건`} className=""><ul className="x-list">{items.map((t) => (
          <li key={t.id}><div className="x-row between wrap"><div className="x-grow"><div className="x-row"><Badge tone={t.group === '긴급' ? 'danger' : t.group === '높음' ? 'warning' : 'neutral'}>{t.source}</Badge><strong className="x-strong">{t.title}</strong></div><div className="x-muted x-small" style={{ marginTop: 4 }}>{t.time}{t.target ? ` · ${t.target}` : ''}</div></div>
            <div className="x-row"><Button variant="ghost" onClick={() => setOpen(open === t.id ? null : t.id)}>왜 제안했나요?</Button>
              {t.status === '제안' && <><Button variant="ghost" onClick={() => { set((d) => { d.todos = d.todos.filter((x) => x.id !== t.id) }); toast('제안을 숨겼어요.') }}>숨기기</Button><Button onClick={() => { setSt(t.id, '저장됨'); toast('내 할 일에 저장했어요.') }}>저장</Button></>}
              {t.status === '저장됨' && <><Button variant="primary" onClick={() => run(t)}>{verb(t.kind)}</Button><Button variant="ghost" onClick={() => setSt(t.id, '완료')}>완료</Button></>}
              {t.status === '완료' && <Button onClick={() => setSt(t.id, '저장됨')}>되돌리기</Button>}</div></div>
            {open === t.id && <div style={{ marginTop: 10 }}><div className="x-sub x-small" style={{ lineHeight: 1.6 }}>{t.detail}</div><div className="x-quote">{t.quote}</div></div>}</li>))}</ul></Panel>) : null })}
      {add && <Modal title="할 일 직접 추가" onClose={() => setAdd(false)} actions={<><Button onClick={() => setAdd(false)}>취소</Button><Button variant="primary" disabled={!nt.title.trim()} onClick={() => { set((d) => { d.todos.unshift({ id: uid('td'), group: nt.group as '보통', title: nt.title, source: '직접 추가', time: '오늘', kind: 'manual', detail: '직접 추가한 할 일이에요.', quote: '“직접 추가”', status: '저장됨' }) }); toast('추가했어요.'); setAdd(false); setNt({ title: '', group: '보통' }); setTab('내 할 일') }}>추가</Button></>}><Field label="할 일"><input value={nt.title} onChange={(e) => setNt({ ...nt, title: e.target.value })} /></Field><Field label="우선순위"><Select value={nt.group} onChange={(v) => setNt({ ...nt, group: v })} options={['긴급', '높음', '보통']} /></Field></Modal>}
    </Page>
  )
}

export default function WorkPage({ page }: { page: string }) {
  if (page === '업무 배정') return <AssignmentPage />
  if (page === '원온원') return <OneOnOnePage />
  if (page === '미팅') return <MeetingsPage />
  if (page === '오늘의 할 일') return <TodosPage />
  return <GoalsPage />
}

export const _u = { TagInput, Stat, Person, dow, activeGoalsOf }
