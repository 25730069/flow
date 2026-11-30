import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Avatar, Badge, Button, Empty, Field, Modal, Segmented, Select, toneOf } from './ui'
import { Notice } from './kit'
import { INTERVIEWERS } from './Candidates'
import { TODAY, activeGoalsOf, addDays, blocksOf, dow, leaveOn, md, memberOf, uid, useApp, weekStart, type Leave, type LeaveType } from './store'

const TYPES: LeaveType[] = ['연차', '반차', '재택', '외근', '교육']
const TONE: Record<string, { bg: string; fg: string }> = {
  연차: { bg: 'var(--warning-soft)', fg: 'var(--warning)' },
  반차: { bg: 'var(--warning-soft)', fg: 'var(--warning)' },
  재택: { bg: 'var(--teal-soft)', fg: 'var(--teal)' },
  외근: { bg: 'var(--primary-soft)', fg: 'var(--primary)' },
  교육: { bg: 'var(--primary-soft)', fg: 'var(--primary)' },
}
const dayCount = (l: Leave) => Math.round((new Date(l.to).getTime() - new Date(l.from).getTime()) / 86400000) + 1

function LeaveModal({ onClose }: { onClose: () => void }) {
  const { s, set, toast, user } = useApp()
  const [f, setF] = useState({ type: '연차' as LeaveType, from: addDays(TODAY, 7), to: addDays(TODAY, 7), note: '' })
  const bad = f.to < f.from
  return <Modal title="휴가·근무 신청" subtitle="팀장이 승인하면 팀 캘린더에 반영돼요" onClose={onClose}
    actions={<><Button onClick={onClose}>취소</Button><Button variant="primary" disabled={bad} onClick={() => { set((d) => { d.leaves.unshift({ id: uid('lv'), name: user, type: f.type, from: f.from, to: f.type === '반차' ? f.from : f.to, status: f.type === '재택' ? '승인' : '신청', note: f.note }) }); toast(f.type === '재택' ? '재택 근무를 등록했어요.' : '신청했어요. 팀장 승인을 기다려요.'); onClose() }}>신청</Button></>}>
    <div className="grid-two">
      <Field label="종류"><Select value={f.type} onChange={(v) => setF({ ...f, type: v as LeaveType })} options={TYPES} /></Field>
      <span />
      <Field label="시작일"><input type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value, to: e.target.value > f.to ? e.target.value : f.to })} /></Field>
      <Field label="종료일"><input type="date" value={f.type === '반차' ? f.from : f.to} disabled={f.type === '반차'} onChange={(e) => setF({ ...f, to: e.target.value })} /></Field>
    </div>
    <Field label="메모"><input value={f.note} placeholder="선택 입력" onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
    {bad && <Notice tone="warn">종료일이 시작일보다 빨라요.</Notice>}
  </Modal>
}

function DayModal({ name, date, onClose }: { name: string; date: string; onClose: () => void }) {
  const { s } = useApp()
  const lv = leaveOn(s, name, date)
  const bl = blocksOf(s, name, date).filter((b) => b.kind !== '휴가')
  return <Modal title={`${name} · ${md(date)}(${dow(date)})`} onClose={onClose} actions={<Button variant="primary" onClick={onClose}>닫기</Button>}>
    {lv && <div style={{ marginBottom: 8 }}><Badge tone="indigo">{lv.type}{lv.status === '신청' ? ' (승인 대기)' : ''}</Badge> {lv.note}</div>}
    {bl.length === 0 && !lv && <Empty title="등록된 일정이 없어요" />}
    {bl.sort((a, b) => a.from - b.from).map((b, i) => <div key={i} style={{ display: 'flex', gap: 10, padding: '6px 0', borderTop: '1px solid var(--border)', fontSize: 13 }}><Badge>{b.kind}</Badge><span>{String(Math.floor(b.from / 60)).padStart(2, '0')}:{String(b.from % 60).padStart(2, '0')}</span><strong>{b.title}</strong></div>)}
  </Modal>
}

function CalendarTab() {
  const { s } = useApp()
  const [off, setOff] = useState(0)
  const [team, setTeam] = useState('전체')
  const [day, setDay] = useState<{ name: string; date: string } | null>(null)
  const start = addDays(weekStart(TODAY), off * 7)
  const days = [0, 1, 2, 3, 4].map((k) => addDays(start, k))
  const teamOf = (n: string) => memberOf(s, n)?.team ?? (INTERVIEWERS.includes(n) ? '인사팀·채용' : '기타')
  const names = [...new Set([...s.members.map((m) => m.name), ...INTERVIEWERS, ...s.leaves.map((l) => l.name)])].filter((n) => team === '전체' || teamOf(n) === team)
  const teams = ['전체', ...new Set([...s.members.map((m) => m.team), '인사팀·채용'])]
  return <section className="card" style={{ padding: 16 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
      <Button variant="secondary" onClick={() => setOff(off - 1)}><ChevronLeft size={14} /></Button>
      <strong>{md(days[0])} ~ {md(days[4])}</strong>
      <Button variant="secondary" onClick={() => setOff(off + 1)}><ChevronRight size={14} /></Button>
      {off !== 0 && <Button variant="ghost" onClick={() => setOff(0)}>이번 주</Button>}
      <span style={{ marginLeft: 'auto', minWidth: 160 }}><Select value={team} onChange={setTeam} options={teams} /></span>
    </div>
    <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 4, minWidth: 640 }}>
      <thead><tr><th style={{ textAlign: 'left', fontSize: 12, color: 'var(--text-muted)', width: 140 }}>구성원</th>{days.map((d) => <th key={d} style={{ fontSize: 12, color: d === TODAY ? 'var(--primary)' : 'var(--text-muted)' }}>{md(d)} ({dow(d)})</th>)}</tr></thead>
      <tbody>{names.map((n) => <tr key={n}>
        <td><span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}><Avatar name={n} tone={toneOf(n)} /><span><strong>{n}</strong><br /><small style={{ color: 'var(--text-muted)' }}>{teamOf(n)}</small></span></span></td>
        {days.map((d) => { const lv = leaveOn(s, n, d); const bl = blocksOf(s, n, d).filter((b) => b.kind !== '휴가'); const iv = bl.filter((b) => b.kind === '면접').length; const mt = bl.filter((b) => b.kind === '미팅').length; const t = lv ? TONE[lv.type] : null
          return <td key={d} style={{ padding: 0 }}><button type="button" onClick={() => setDay({ name: n, date: d })} style={{ width: '100%', minHeight: 44, borderRadius: 8, padding: '4px 6px', textAlign: 'left', fontSize: 11, background: t ? t.bg : 'var(--surface-muted, #f6f7f9)', border: lv?.status === '신청' ? '1px dashed var(--warning)' : '1px solid transparent' }}>
            {lv && <div style={{ color: t!.fg, fontWeight: 700 }}>{lv.type}{lv.status === '신청' ? ' · 대기' : ''}</div>}
            {iv > 0 && <div>면접 {iv}</div>}{mt > 0 && <div style={{ color: 'var(--text-muted)' }}>미팅 {mt}</div>}
          </button></td> })}
      </tr>)}</tbody></table></div>
    <div style={{ display: 'flex', gap: 12, fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>{Object.keys(TONE).map((k) => <span key={k}><i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: TONE[k].bg, border: `1px solid ${TONE[k].fg}`, marginRight: 4 }} />{k}</span>)}<span>점선 = 승인 대기</span></div>
    {day && <DayModal name={day.name} date={day.date} onClose={() => setDay(null)} />}
  </section>
}

function WorkloadTab() {
  const { s, go } = useApp()
  const ws = weekStart(TODAY), we = addDays(ws, 4)
  const rows = s.members.map((m) => {
    const goals = activeGoalsOf(s, m.name)
    const j = s.joiners.find((x) => x.name === m.name)
    const tasks = j ? s.tasks.filter((t) => t.joinerId === j.id && t.state === '확정') : []
    const wk = [0, 1, 2, 3, 4].map((k) => addDays(ws, k))
    const iv = s.interviews.filter((i) => !i.done && i.interviewers.includes(m.name) && i.date >= ws && i.date <= we).length
    const mt = s.meetings.filter((x) => x.attendees.includes(m.name) && x.date >= ws && x.date <= we).length
    const off = wk.filter((d) => { const l = leaveOn(s, m.name, d); return l && (l.type === '연차' || l.type === '교육') }).length
    return { m, goals, tasks, iv, mt, off }
  })
  return <section className="card" style={{ padding: 16 }}>
    <div className="wizard-section-title"><strong>팀원 업무 현황</strong><span>이번 주({md(ws)}~{md(we)}) 기준으로 맡은 목표·업무 배정과 일정을 모아 봐요.</span></div>
    {rows.length === 0 ? <Empty title="구성원이 없어요" /> : rows.map(({ m, goals, tasks, iv, mt, off }) => <div key={m.name} style={{ display: 'grid', gridTemplateColumns: '180px 1fr 220px', gap: 12, padding: '10px 0', borderTop: '1px solid var(--border)', alignItems: 'start', fontSize: 13 }}>
      <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Avatar name={m.name} tone={toneOf(m.name)} /><span><strong>{m.name}</strong><br /><small style={{ color: 'var(--text-muted)' }}>{m.role} · {m.team}</small></span></span>
      <div>{goals.length === 0 && tasks.length === 0 && <span style={{ color: 'var(--text-muted)' }}>진행 중인 목표·배정 업무가 없어요.</span>}
        {goals.slice(0, 3).map((g) => <div key={g.id}>· 목표 · {g.name} <small style={{ color: 'var(--text-muted)' }}>({g.progress}%)</small></div>)}
        {tasks.slice(0, 3).map((t) => <div key={t.id}>· 입사 업무 · {t.title} <small style={{ color: 'var(--text-muted)' }}>({t.phase})</small></div>)}</div>
      <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>면접 {iv}건 · 미팅 {mt}건{off > 0 ? ` · 휴가 ${off}일` : ''}<br /><Button variant="ghost" onClick={() => go('구성원 업무 배정')}>업무 배정하기</Button></div>
    </div>)}
  </section>
}

function LeaveTab() {
  const { s, set, toast, can, user } = useApp()
  const [modal, setModal] = useState(false)
  const pending = s.leaves.filter((l) => l.status === '신청')
  const mine = s.leaves.filter((l) => l.name === user)
  const decide = (id: string, st: '승인' | '반려') => { set((d) => { const l = d.leaves.find((x) => x.id === id)!; l.status = st; d.feed.unshift({ id: uid('f'), text: `${l.name}님의 ${l.type} 신청을 ${st}했어요.`, at: '방금 전', to: '근무·일정' }) }); toast(`${st}했어요.`) }
  const row = (l: Leave, act: boolean) => <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: '1px solid var(--border)', fontSize: 13 }}>
    <Avatar name={l.name} tone={toneOf(l.name)} /><strong style={{ minWidth: 56 }}>{l.name}</strong><Badge>{l.type}</Badge><span>{md(l.from)}{l.to !== l.from ? ` ~ ${md(l.to)}` : ''} ({dayCount(l)}일)</span><span style={{ color: 'var(--text-muted)' }}>{l.note}</span>
    <span style={{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>{act ? <><Button variant="secondary" onClick={() => decide(l.id, '반려')}>반려</Button><Button variant="primary" onClick={() => decide(l.id, '승인')}>승인</Button></> : <Badge tone={l.status === '승인' ? 'indigo' : l.status === '반려' ? 'danger' : 'neutral'}>{l.status}</Badge>}</span></div>
  return <div style={{ display: 'grid', gap: 14 }}>
    <section className="card" style={{ padding: 16 }}>
      <div className="wizard-section-title split"><div><strong>승인 대기 {pending.length}건</strong><span>{can('휴가 승인') ? '팀장·HR 담당자가 승인하면 캘린더에 반영돼요.' : '승인 권한이 없어요. 팀장 또는 HR 담당자가 처리해요.'}</span></div></div>
      {pending.length === 0 ? <Empty title="대기 중인 신청이 없어요" /> : pending.map((l) => row(l, can('휴가 승인')))}
    </section>
    <section className="card" style={{ padding: 16 }}>
      <div className="wizard-section-title split"><div><strong>내 신청 내역</strong><span>{user}</span></div><Button variant="primary" onClick={() => setModal(true)}><Plus size={14} /> 휴가·근무 신청</Button></div>
      {mine.length === 0 ? <Empty title="신청 내역이 없어요" /> : mine.map((l) => row(l, false))}
    </section>
    {modal && <LeaveModal onClose={() => setModal(false)} />}
  </div>
}

export default function SchedulePage() {
  const { route } = useApp()
  const [tab, setTab] = useState(route.params.tab ?? '팀 캘린더')
  return <main className="main-content">
    <div className="page-heading"><div><div className="greeting">근무·일정</div><div className="page-subtitle">팀원의 휴가·재택·면접·미팅을 한곳에서 보고, 맡은 업무와 함께 확인해요.</div></div><CalendarDays size={0} /></div>
    <div style={{ marginBottom: 12 }}><Segmented values={['팀 캘린더', '팀원 업무', '휴가 신청·승인']} selected={tab} onChange={setTab} /></div>
    {tab === '팀 캘린더' ? <CalendarTab /> : tab === '팀원 업무' ? <WorkloadTab /> : <LeaveTab />}
  </main>
}
