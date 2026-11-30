import { useState } from 'react'
import { Check, ChevronRight, Plus, Send, Sparkles, Trash2, UserPlus } from 'lucide-react'
import { Badge, Button, Checkbox, Drawer, Empty, Field, Modal, MoreMenu, Select, Toggle } from './ui'
import { Chip, Crumb, Head, Meter, Notice, Page, Panel, Person, Stat, Tabs } from './kit'
import { TODAY, addActivity, addDays, addRec, candOf, diffDays, genFirstTasks, jobOf, joinerPhase, joinerProgress, md, mdw, memberOf, nowStamp, uid, useApp, ymd, type FirstTask, type Joiner } from './store'
import { TEAM_BUDDY, TEAM_LEAD } from './actions'

const useJoiner = () => {
  const { s, route } = useApp()
  const id = route.params.id
  const list = s.joiners
  const j = list.find((x) => x.id === id) ?? list.find((x) => !x.completed) ?? list[0]
  return { j, list }
}

function JoinerPicker({ page }: { page: string }) {
  const { go } = useApp()
  const { j, list } = useJoiner()
  return <Select value={j?.id ?? ''} onChange={(v) => go(page, { id: v })} options={list.map((x) => ({ value: x.id, label: `${x.name} · ${x.role}` }))} />
}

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

function JoinerDetail({ j }: { j: Joiner }) {
  const { s, set, toast, go, can } = useApp()
  const [tab, setTab] = useState('체크리스트')
  const [done, total] = joinerProgress(j)
  const cand = j.candId ? candOf(s, j.candId) : undefined
  const tasks = s.tasks.filter((t) => t.joinerId === j.id)
  const upd = (fn: (x: Joiner) => void) => set((d) => { const x = d.joiners.find((y) => y.id === j.id); if (x) fn(x) })
  const next = { 대기: '진행 중', '진행 중': '완료', 완료: '대기' } as const
  const allDone = done === total
  return (
    <Page>
      <Crumb items={[{ label: '입사자', onClick: () => go('입사자') }, { label: j.name }]} />
      <section className="x-panel" style={{ padding: 20, marginBottom: 16 }}>
        <div className="x-row between wrap">
          <div className="x-row" style={{ gap: 14 }}><Person name={j.name} sub={`${j.team} · ${j.role}`} /><Badge tone={joinerPhase(j) === '완료' ? 'neutral' : 'indigo'}>{joinerPhase(j)}</Badge><span className="x-muted x-small">입사 {mdw(j.start)} · 팀장 {j.manager} · 버디 {j.buddy}</span></div>
          <div className="x-row wrap">
            <Button onClick={() => go('프로필', { name: j.name })}>역량 프로필</Button>
            <Button onClick={() => go('첫 업무 추천', { id: j.id })}>첫 업무 추천</Button>
            <Button variant="primary" disabled={j.completed || !allDone} title={allDone ? '' : '모든 체크리스트를 완료해야 해요'} onClick={() => { set((d) => { const x = d.joiners.find((y) => y.id === j.id)!; x.completed = true; const m = memberOf(d, j.name); m?.timeline.unshift({ id: uid('tl'), type: '온보딩', date: TODAY, title: '온보딩을 마쳤어요', text: `체크리스트 ${total}개를 모두 완료했어요.`, source: '온보딩', cap: '', by: '인사팀', confirmed: true }); d.feed.unshift({ id: uid('f'), text: `${j.name}님의 온보딩이 완료됐어요.`, at: nowStamp(), to: '입사자' }) }); toast('온보딩을 완료 처리했어요.') }}><Check size={15} />온보딩 완료</Button>
          </div>
        </div>
        <div className="x-row" style={{ marginTop: 16 }}><div className="x-grow"><Meter value={total ? (done / total) * 100 : 0} /></div><span className="x-small x-sub">{done}/{total} 완료</span></div>
      </section>
      <Tabs value={tab} onChange={setTab} tabs={['체크리스트', '서류', '채용 근거 이관']} />
      {tab === '체크리스트' && <Panel flush title="체크리스트" sub={`템플릿: ${j.tpl}`} actions={<Button onClick={() => { upd((x) => { x.checklist.push({ id: uid('ck'), task: '새 항목', kind: 'admin', status: '대기', request: md(TODAY), due: md(addDays(TODAY, 7)), owner: x.manager }) }); toast('항목을 추가했어요.') }}><Plus size={14} />항목 추가</Button>}>
        <table className="x-table"><thead><tr><th>업무</th><th>구분</th><th>담당</th><th>요청일</th><th>기한</th><th>상태</th><th /></tr></thead><tbody>{j.checklist.map((c) => (
          <tr key={c.id}><td><input className="x-input" style={{ border: 0, padding: '4px 0' }} value={c.task} onChange={(e) => upd((x) => { x.checklist.find((k) => k.id === c.id)!.task = e.target.value })} /></td>
            <td><Badge tone={c.kind === 'duty' ? 'ai' : 'neutral'}>{c.kind === 'duty' ? '직무' : '행정'}</Badge></td><td>{c.owner}</td><td>{c.request}</td><td>{c.due}</td>
            <td><button type="button" className="x-chip" onClick={() => upd((x) => { const k = x.checklist.find((y) => y.id === c.id)!; k.status = next[k.status] })}>{c.status === '완료' && <Check size={12} />}{c.status}</button></td>
            <td><MoreMenu items={[{ label: '요청 알림 보내기', onClick: () => { set((d) => { d.feed.unshift({ id: uid('f'), text: `${c.owner}님에게 “${c.task}” 요청을 보냈어요.`, at: nowStamp(), to: '입사자' }) }); toast(`${c.owner}님에게 요청했어요.`) } }, { label: '삭제', danger: true, onClick: () => upd((x) => { x.checklist = x.checklist.filter((y) => y.id !== c.id) }) }]} /></td></tr>))}</tbody></table></Panel>}
      {tab === '서류' && <Panel title="필수 서류" sub="입사자가 모바일에서 제출하면 자동으로 체크돼요" actions={<Button onClick={() => { upd((x) => { x.infoRequested = true }); set((d) => { d.feed.unshift({ id: uid('f'), text: `${j.name}님에게 서류 제출을 요청했어요.`, at: nowStamp(), to: '입사 전 준비' }) }); toast('서류 제출 요청을 보냈어요.') }}><Send size={14} />{j.infoRequested ? '다시 요청' : '제출 요청'}</Button>}>
        <ul className="x-list">{Object.entries(j.docs).map(([name, ok]) => <li key={name} className="x-row between"><span className="x-row"><Checkbox checked={ok} onChange={(v) => upd((x) => { x.docs[name] = v })} />{name}</span><Badge tone={ok ? 'indigo' : 'warning'}>{ok ? '제출 완료' : '미제출'}</Badge></li>)}</ul></Panel>}
      {tab === '채용 근거 이관' && <div className="x-split"><Panel title="채용에서 이어진 근거" sub={cand ? `${cand.name} · ${jobOf(s, cand.jobId)?.title}` : '직접 등록한 입사자는 채용 근거가 없어요'}>
        {!cand ? <Empty title="연결된 채용 기록이 없어요" /> : !can('채용 근거 보기') ? <Notice tone="warn">채용 근거를 볼 권한이 없어요.</Notice> : cand.evidence.filter((e) => e.confirmed).map((e) => <div key={e.id} style={{ marginBottom: 10 }}><Badge tone="indigo">{e.tag}</Badge><div className="x-quote">{e.text}</div><span className="x-muted x-small">{e.source}</span></div>)}</Panel>
        <Panel title="이관 현황"><dl className="x-kv"><dt>확정 근거</dt><dd>{j.transferred?.evidence ?? 0}개</dd><dt>직무 업무</dt><dd>{j.transferred?.duties ?? 0}개</dd><dt>평가 코멘트</dt><dd>{j.transferred?.comments ?? 0}개</dd><dt>첫 업무 제안</dt><dd>{tasks.length}개</dd></dl>
          <div className="x-row between" style={{ marginTop: 16 }}><div><div className="x-strong">역량 프로필 활용 동의</div><div className="x-muted x-small">동의가 있어야 구성원 프로필에 반영돼요</div></div><Toggle on={j.consent} label="동의" onChange={(v) => { upd((x) => { x.consent = v }); set((d) => addRec(d, 'consent', j.name, '역량 프로필 활용', v ? '동의 완료' : '동의 철회')) ; toast(v ? '동의를 기록했어요.' : '동의를 철회했어요.') }} /></div></Panel></div>}
    </Page>
  )
}

export function JoinersPage() {
  const { s, go, route } = useApp()
  const [tab, setTab] = useState('전체')
  const [add, setAdd] = useState(false)
  if (route.params.id) { const j = s.joiners.find((x) => x.id === route.params.id); if (j) return <JoinerDetail j={j} /> }
  const rows = s.joiners.filter((j) => tab === '전체' || joinerPhase(j) === tab)
  return (
    <Page>
      <Head title="입사자" sub="오퍼를 수락한 후보자는 자동으로 여기에 나타나요." actions={<Button variant="primary" onClick={() => setAdd(true)}><UserPlus size={15} />입사자 추가</Button>} />
      <div className="x-grid4" style={{ marginBottom: 20 }}><Stat label="입사 예정" value={s.joiners.filter((j) => joinerPhase(j) === '입사 전').length} unit="명" /><Stat label="온보딩 중" value={s.joiners.filter((j) => joinerPhase(j) === '온보딩 중').length} unit="명" /><Stat label="완료" value={s.joiners.filter((j) => j.completed).length} unit="명" /><Stat label="서류 미제출" value={s.joiners.filter((j) => !j.completed && Object.values(j.docs).some((v) => !v)).length} unit="명" /></div>
      <Tabs value={tab} onChange={setTab} tabs={['전체', '입사 전', '온보딩 중', '완료']} />
      <Panel flush>{rows.length === 0 ? <Empty title="입사자가 없어요" /> : <table className="x-table"><thead><tr><th>이름</th><th>팀</th><th>입사일</th><th>팀장</th><th>진행</th><th>상태</th><th /></tr></thead><tbody>{rows.map((j) => { const [d, t] = joinerProgress(j); return (
        <tr key={j.id} className="click" onClick={() => go('입사자', { id: j.id })}><td><Person name={j.name} sub={j.role} /></td><td>{j.team}</td><td>{ymd(j.start)}</td><td>{j.manager}</td><td style={{ width: 160 }}><Meter value={t ? (d / t) * 100 : 0} /><span className="x-muted x-small">{d}/{t}</span></td><td><Badge tone={joinerPhase(j) === '완료' ? 'neutral' : 'indigo'}>{joinerPhase(j)}</Badge></td><td><ChevronRight size={16} /></td></tr>) })}</tbody></table>}</Panel>
      {add && <AddJoinerModal onClose={() => setAdd(false)} />}
    </Page>
  )
}

/* ───────── 입사 전 준비 ───────── */
export function PreboardingPage() {
  const { s, set, toast, go } = useApp()
  const [sel, setSel] = useState(s.obTpls[0].id)
  const tpl = s.obTpls.find((t) => t.id === sel) ?? s.obTpls[0]
  const [applyTo, setApplyTo] = useState('')
  const [newDoc, setNewDoc] = useState('')
  const upd = (fn: (t: typeof tpl) => void) => set((d) => { fn(d.obTpls.find((t) => t.id === tpl.id)!) })
  const pre = s.joiners.filter((j) => !j.completed)
  return (
    <Page>
      <Head title="입사 전 준비" sub="템플릿으로 체크리스트를 만들고, 필수 서류를 수집해요." actions={<Button variant="primary" onClick={() => { const t = { id: uid('ot'), name: '새 템플릿', items: [{ task: '필수 서류 제출', kind: 'admin' as const, owner: '입사자', offset: -5 }] }; set((d) => { d.obTpls.push(t) }); setSel(t.id) }}><Plus size={15} />새 템플릿</Button>} />
      <div className="x-split left">
        <div className="x-stack" style={{ gap: 8 }}>{s.obTpls.map((t) => <button type="button" key={t.id} className={`x-card-btn ${sel === t.id ? 'on' : ''}`} onClick={() => setSel(t.id)}><div className="x-grow"><strong className="x-strong">{t.name}</strong><div className="x-muted x-small">항목 {t.items.length}개</div></div></button>)}</div>
        <div className="x-stack">
          <Panel title="템플릿 항목" actions={<><input className="x-input" style={{ width: 160 }} value={tpl.name} onChange={(e) => upd((t) => { t.name = e.target.value })} /><Button onClick={() => upd((t) => { t.items.push({ task: '새 항목', kind: 'admin', owner: '팀장', offset: 0 }) })}><Plus size={14} />항목</Button></>}>
            <ul className="x-list">{tpl.items.map((it, i) => <li key={i} className="x-row wrap"><input className="x-input x-grow" value={it.task} onChange={(e) => upd((t) => { t.items[i].task = e.target.value })} /><Select value={it.kind} onChange={(v) => upd((t) => { t.items[i].kind = v as 'admin' })} options={[{ value: 'admin', label: '행정' }, { value: 'duty', label: '직무' }]} /><input className="x-input" style={{ width: 110 }} value={it.owner} onChange={(e) => upd((t) => { t.items[i].owner = e.target.value })} /><span className="x-muted x-small">D{it.offset >= 0 ? '+' : ''}{it.offset}</span><input className="x-input" type="number" style={{ width: 70 }} value={it.offset} onChange={(e) => upd((t) => { t.items[i].offset = +e.target.value })} /><Button variant="ghost" onClick={() => upd((t) => { t.items.splice(i, 1) })}><Trash2 size={14} /></Button></li>)}</ul>
            <div className="x-row" style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}><Select value={applyTo} onChange={setApplyTo} placeholder="입사자에게 적용" options={pre.map((j) => ({ value: j.id, label: j.name }))} /><Button disabled={!applyTo} onClick={() => { set((d) => { const j = d.joiners.find((x) => x.id === applyTo)!; j.checklist = tpl.items.map((it, i) => ({ id: uid('ck'), task: it.task, kind: it.kind, status: i === 0 ? '진행 중' : '대기', request: md(addDays(j.start, Math.min(it.offset, 0) - 5)), due: md(addDays(j.start, Math.max(it.offset, 3))), owner: it.owner === '입사자' ? j.name : it.owner })); j.tpl = tpl.name }); toast('체크리스트를 새로 만들었어요.'); go('입사자', { id: applyTo }) }}>적용</Button></div>
          </Panel>
          <Panel title="필수 서류 설정" sub="필수로 지정한 서류만 입사자에게 요청돼요">
            <ul className="x-list">{s.docSettings.map((dc) => <li key={dc.name} className="x-row between"><span>{dc.name}</span><div className="x-row"><span className="x-muted x-small">필수</span><Toggle on={dc.required} label={dc.name} onChange={(v) => set((d) => { d.docSettings.find((x) => x.name === dc.name)!.required = v })} /></div></li>)}</ul>
            <div className="x-row" style={{ marginTop: 10 }}><input className="x-input" placeholder="서류 이름 추가" value={newDoc} onChange={(e) => setNewDoc(e.target.value)} /><Button disabled={!newDoc.trim()} onClick={() => { set((d) => { d.docSettings.push({ name: newDoc.trim(), required: false }) }); setNewDoc(''); toast('서류를 추가했어요.') }}>추가</Button></div>
          </Panel>
          <Panel flush title="서류 수집 현황" actions={<Button onClick={() => { set((d) => { d.joiners.filter((j) => !j.completed && Object.values(j.docs).some((v) => !v)).forEach((j) => { j.infoRequested = true }); d.feed.unshift({ id: uid('f'), text: '서류 미제출 입사자에게 일괄 요청을 보냈어요.', at: nowStamp(), to: '입사 전 준비' }) }); toast('미제출자에게 일괄 요청했어요.') }}><Send size={14} />미제출자 일괄 요청</Button>}>
            <table className="x-table"><thead><tr><th>입사자</th><th>입사일</th><th>제출</th><th>요청</th></tr></thead><tbody>{pre.map((j) => { const v = Object.values(j.docs); return <tr key={j.id} className="click" onClick={() => go('입사자', { id: j.id })}><td className="x-strong">{j.name}</td><td>{md(j.start)}</td><td>{v.filter(Boolean).length}/{v.length}</td><td>{j.infoRequested ? <Badge tone="indigo">요청함</Badge> : <Badge>미요청</Badge>}</td></tr> })}</tbody></table></Panel>
        </div>
      </div>
    </Page>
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
  const { s, set, toast, go, can, user } = useApp()
  const { j } = useJoiner()
  const [edit, setEdit] = useState<FirstTask | null>(null)
  const [src, setSrc] = useState<FirstTask | null>(null)
  const [add, setAdd] = useState(false)
  const [nt, setNt] = useState({ title: '', phase: '30일' })
  if (!j) return <Page><Empty title="입사자가 없어요" /></Page>
  const tasks = s.tasks.filter((t) => t.joinerId === j.id && t.state !== '제외')
  const excluded = s.tasks.filter((t) => t.joinerId === j.id && t.state === '제외')
  const confirmed = tasks.filter((t) => t.state === '확정').length
  const cand = j.candId ? candOf(s, j.candId) : undefined
  const setState = (t: FirstTask, st: FirstTask['state']) => set((d) => { d.tasks.find((x) => x.id === t.id)!.state = st; if (st === '확정') addRec(d, 'ai', user, `${j.name} · 첫 업무 추천`, '확정'); if (st === '확정' && d.tasks.filter((x) => x.joinerId === j.id && x.state === '제안').length === 0) d.feed.unshift({ id: uid('f'), text: `${j.name}님의 첫 업무 계획이 모두 확정됐어요.`, at: nowStamp(), to: '첫 업무 추천' }) })
  return (
    <Page>
      <Head title="첫 업무 추천" sub="채용 때 확인한 근거로 30·60·90일 업무를 제안해요. 확정은 담당자가 해요." actions={<><JoinerPicker page="첫 업무 추천" /><Button disabled={!can('AI 제안 확정')} onClick={() => { set((d) => { const jj = d.joiners.find((x) => x.id === j.id)!; const gen = genFirstTasks(d, jj); d.tasks = d.tasks.filter((x) => !(x.joinerId === j.id && x.state === '제안')).concat(gen.filter((g) => !d.tasks.some((x) => x.joinerId === j.id && x.state === '확정' && x.title === g.title))); jj.generated = true }); toast('AI가 첫 업무를 다시 제안했어요.') }}><Sparkles size={14} />다시 생성</Button><Button variant="primary" disabled={!can('AI 제안 확정') || tasks.every((t) => t.state === '확정')} onClick={() => { set((d) => { d.tasks.filter((x) => x.joinerId === j.id && x.state === '제안').forEach((x) => { x.state = '확정' }); addRec(d, 'ai', user, `${j.name} · 첫 업무 일괄 확정`, '확정') }); toast('모두 확정했어요.') }}>모두 확정</Button></>} />
      {!can('AI 제안 확정') && <Notice tone="warn">현재 역할은 AI 제안을 확정할 수 없어요. 확정 권한이 있는 담당자에게 요청하세요.</Notice>}
      <div className="x-row" style={{ margin: '14px 0' }}><Person name={j.name} sub={`${j.team} · ${j.role} · 입사 ${mdw(j.start)}`} /><Badge tone="indigo">{confirmed}/{tasks.length} 확정</Badge>{!cand && <Badge>직접 등록 · 근거 없음</Badge>}</div>
      {tasks.length === 0 ? <Panel><Empty title="아직 제안이 없어요" text="직무 업무와 확정된 채용 근거로 첫 업무를 만들어요." action={<Button variant="primary" onClick={() => { set((d) => { const jj = d.joiners.find((x) => x.id === j.id)!; d.tasks.push(...genFirstTasks(d, jj)) }); toast('제안을 만들었어요.') }}><Sparkles size={14} />제안 만들기</Button>} /></Panel> : (
        (['30일', '60일', '90일'] as const).map((ph) => { const list = tasks.filter((t) => t.phase === ph); return list.length ? (
          <Panel key={ph} title={`${ph} 안에`} sub={`${list.length}개`} className="" >
            <div className="x-stack" style={{ gap: 12 }}>{list.map((t) => (
              <div key={t.id} className="x-panel" style={{ padding: 14, background: t.state === '확정' ? 'var(--primary-soft)' : undefined }}>
                <div className="x-row between wrap"><div className="x-row"><strong className="x-strong" style={{ fontSize: 15 }}>{t.title}</strong>{t.state === '확정' ? <Badge tone="indigo">확정</Badge> : <Badge tone="ai">AI 제안</Badge>}{t.low && <Badge tone="warning">근거 약함</Badge>}</div><span className="x-muted x-small">{t.period}</span></div>
                <div className="x-quote">{t.evidence}</div>
                <div className="x-row wrap x-small"><span className="x-muted">출처</span>{t.source.map((x) => <Badge key={x}>{x}</Badge>)}<span className="x-muted" style={{ marginLeft: 8 }}>보완</span><span>{t.gap}</span></div>
                <div className="x-row wrap x-small" style={{ marginTop: 6 }}><span className="x-muted">지원</span>{t.support.map((x) => <Badge key={x} tone="indigo">{x}</Badge>)}</div>
                <div className="x-row" style={{ marginTop: 12, justifyContent: 'flex-end' }}>
                  <Button variant="ghost" onClick={() => setSrc(t)}>원문 보기</Button><Button variant="ghost" onClick={() => setEdit(t)}>수정</Button>
                  {t.state === '확정' ? <Button onClick={() => setState(t, '제안')}>확정 취소</Button> : <><Button variant="ghost" onClick={() => { setState(t, '제외'); toast('제외했어요.') }}>제외</Button><Button variant="primary" disabled={!can('AI 제안 확정')} onClick={() => { setState(t, '확정'); toast('확정했어요.') }}><Check size={15} />확정</Button></>}
                </div></div>))}</div>
          </Panel>) : null })
      )}
      <div className="x-row" style={{ marginTop: 16 }}><Button onClick={() => setAdd(true)}><Plus size={14} />직접 추가</Button><Button onClick={() => go('채용 약속 대조', { id: j.id })}>채용 약속 대조 보기 <ChevronRight size={14} /></Button></div>
      {excluded.length > 0 && <Panel title="제외한 제안" className="" ><ul className="x-list">{excluded.map((t) => <li key={t.id} className="x-row between"><span className="x-muted">{t.title}</span><Button onClick={() => setState(t, '제안')}>복구</Button></li>)}</ul></Panel>}
      {edit && <EditTaskModal t={edit} onClose={() => setEdit(null)} />}
      {src && <Drawer title="근거 원문" badge={<Badge tone="ai">AI 제안 근거</Badge>} onClose={() => setSrc(null)}><div className="source-original"><span>{src.source.join(' · ')}</span><p>{src.evidence}</p><small>{cand?.name ?? j.name} · 채용 기록</small></div><div className="privacy-note"><span>이 근거는 평가 점수에 자동 반영되지 않아요.</span></div></Drawer>}
      {add && <Modal title="첫 업무 직접 추가" onClose={() => setAdd(false)} actions={<><Button onClick={() => setAdd(false)}>취소</Button><Button variant="primary" disabled={!nt.title.trim()} onClick={() => { set((d) => { d.tasks.push({ id: uid('ft'), joinerId: j.id, phase: nt.phase as '30일', title: nt.title, period: '2주', evidence: '담당자가 직접 추가한 업무예요.', source: ['담당자 입력'], gap: '-', support: [`멘토 ${j.manager}`], state: '확정', manual: true }) }); toast('추가했어요.'); setAdd(false); setNt({ title: '', phase: '30일' }) }}>추가</Button></>}><Field label="업무"><input value={nt.title} onChange={(e) => setNt({ ...nt, title: e.target.value })} /></Field><Field label="단계"><Select value={nt.phase} onChange={(v) => setNt({ ...nt, phase: v })} options={['30일', '60일', '90일']} /></Field></Modal>}
    </Page>
  )
}

/* ───────── 채용 약속 대조 ───────── */
export function PromisePage() {
  const { s, set, toast, go } = useApp()
  const { j } = useJoiner()
  if (!j) return <Page><Empty title="입사자가 없어요" /></Page>
  const job = j.jobId ? jobOf(s, j.jobId) : undefined
  const tasks = s.tasks.filter((t) => t.joinerId === j.id && t.state !== '제외')
  const rows = (job?.duties ?? []).map((d) => {
    const hit = tasks.filter((t) => t.duty === d || t.title === d)
    const state = hit.some((t) => t.state === '확정') ? (hit.some((t) => t.dutyKind === 'partial') ? '부분 반영' : '반영') : hit.length ? '검토 중' : '미반영'
    return { d, hit, state }
  })
  const ok = rows.filter((r) => r.state === '반영' || r.state === '부분 반영').length
  const pct = rows.length ? Math.round((ok / rows.length) * 100) : 0
  const tone = (st: string) => st === '반영' ? 'indigo' : st === '부분 반영' ? 'warning' : st === '검토 중' ? 'ai' : 'danger'
  return (
    <Page>
      <Head title="채용 약속 대조" sub="공고에서 약속한 업무가 입사 후 실제 업무에 반영되고 있는지 확인해요." actions={<JoinerPicker page="채용 약속 대조" />} />
      <div className="x-grid3" style={{ marginBottom: 20 }}><Stat label="약속 반영률" value={pct} unit="%" note={`${ok}/${rows.length} 업무`} /><Stat label="미반영" value={rows.filter((r) => r.state === '미반영').length} unit="개" /><Stat label="검토 중" value={rows.filter((r) => r.state === '검토 중').length} unit="개" /></div>
      {!job ? <Panel><Empty title="연결된 공고가 없어요" text="직접 등록한 입사자는 공고 약속이 없어요." /></Panel> : <Panel flush title={`${job.title} 공고의 업무`} sub={`${j.name} · 입사 ${md(j.start)}`}>
        <table className="x-table"><thead><tr><th>공고에서 약속한 업무</th><th>실제 배정 업무</th><th>상태</th><th /></tr></thead><tbody>{rows.map((r) => (
          <tr key={r.d}><td className="x-strong">{r.d}</td><td>{r.hit.length ? r.hit.map((t) => <div key={t.id}>{t.title} <span className="x-muted x-small">({t.phase})</span></div>) : <span className="x-muted">—</span>}</td><td><Badge tone={tone(r.state)}>{r.state}</Badge></td>
            <td>{r.state === '미반영' && <Button onClick={() => { set((d) => { d.tasks.push({ id: uid('ft'), joinerId: j.id, phase: '60일', title: r.d, period: '2주', evidence: `채용 공고에서 약속한 업무예요.`, source: ['채용 공고'], gap: '-', support: [`멘토 ${j.manager}`], state: '제안', duty: r.d, dutyKind: 'full' }) }); toast('첫 업무 제안에 추가했어요.') }}>첫 업무에 추가</Button>}{r.state === '검토 중' && <Button onClick={() => go('첫 업무 추천', { id: j.id })}>확정하러 가기</Button>}</td></tr>))}</tbody></table></Panel>}
    </Page>
  )
}

/* ───────── 입사자 모바일 ───────── */
export function JoinerMobile() {
  const { s, set, toast } = useApp()
  const { j } = useJoiner()
  const [tab, setTab] = useState('오늘')
  if (!j) return <Page><Empty title="입사자가 없어요" /></Page>
  const mine = j.checklist.filter((c) => c.owner === j.name)
  const tasks = s.tasks.filter((t) => t.joinerId === j.id && t.state === '확정')
  const upd = (fn: (x: Joiner) => void) => set((d) => { const x = d.joiners.find((y) => y.id === j.id); if (x) fn(x) })
  return (
    <Page>
      <Head title="입사자 모바일" sub="입사자가 보는 화면이에요. 여기서 하는 동작은 입사자·온보딩 화면에 바로 반영돼요." actions={<JoinerPicker page="입사자 모바일" />} />
      <div className="x-phone">
        <header><span className="x-muted x-small">{j.team}</span><div><strong>안녕하세요, {j.name}님 👋</strong></div><div className="x-muted x-small">입사 {j.start > TODAY ? `${diffDays(j.start, TODAY)}일 전` : `${diffDays(TODAY, j.start) + 1}일차`} · 팀장 {j.manager}</div></header>
        <div>
          <div className="segmented" style={{ width: '100%' }}>{['오늘', '서류', '첫 업무'].map((t) => <button key={t} type="button" style={{ flex: 1 }} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
          {tab === '오늘' && <section><strong>내가 할 일</strong>{mine.length === 0 ? <p className="x-muted">할 일이 없어요.</p> : mine.map((c) => <div key={c.id} className="x-row between" style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}><span className="x-row"><Checkbox checked={c.status === '완료'} onChange={(v) => upd((x) => { x.checklist.find((k) => k.id === c.id)!.status = v ? '완료' : '대기' })} />{c.task}</span><span className="x-muted x-small">~{c.due}</span></div>)}
            <div className="x-row between" style={{ marginTop: 14 }}><span>프로필 활용 동의</span><Toggle on={j.consent} label="동의" onChange={(v) => { upd((x) => { x.consent = v }); toast(v ? '동의했어요.' : '동의를 철회했어요.') }} /></div></section>}
          {tab === '서류' && <section><strong>제출할 서류</strong>{Object.entries(j.docs).map(([n, ok]) => <div key={n} className="x-row between" style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}><span>{n}</span>{ok ? <Badge tone="indigo">제출 완료</Badge> : <Button variant="primary" onClick={() => { upd((x) => { x.docs[n] = true }); set((d) => { d.feed.unshift({ id: uid('f'), text: `${j.name}님이 “${n}”을 제출했어요.`, at: nowStamp(), to: '입사 전 준비' }) }); toast('제출했어요.') }}>촬영·제출</Button>}</div>)}</section>}
          {tab === '첫 업무' && (tasks.length === 0 ? <section><p className="x-muted" style={{ margin: 0 }}>팀장이 첫 업무를 확정하면 여기에 나타나요.</p></section> : (['30일', '60일', '90일'] as const).map((ph) => tasks.filter((t) => t.phase === ph).length ? <section key={ph}><strong>{ph}</strong>{tasks.filter((t) => t.phase === ph).map((t) => <div key={t.id} style={{ marginTop: 10 }}><div className="x-strong">{t.title}</div><div className="x-muted x-small">{t.period} · 지원: {t.support.join(', ')}</div></div>)}</section> : null))}
        </div>
      </div>
    </Page>
  )
}

export default function OnboardPage({ page }: { page: string }) {
  if (page === '입사 전 준비') return <PreboardingPage />
  if (page === '첫 업무 추천') return <FirstTasksPage />
  if (page === '채용 약속 대조') return <PromisePage />
  if (page === '입사자 모바일') return <JoinerMobile />
  return <JoinersPage />
}

export const _u = { addActivity, Chip }
