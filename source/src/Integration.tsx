import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, CircleAlert, FileText, Loader2, Plus, RefreshCw, Upload } from 'lucide-react'
import { Badge, Button, Checkbox, Empty, Field, Modal, Select, Toggle } from './ui'
import { SEED_INBOX, TODAY, importIncoming, jobOf, newApplicant, uid, useApp, type FileKind, type Incoming } from './store'

const KINDS: FileKind[] = ['이력서', '포트폴리오', '자기소개서']
const STEPS = ['서류 수신', '서류 읽기', '항목 추출', '프로필 생성']

function ImportRun({ items, onClose, onDone }: { items: Incoming[]; onClose: () => void; onDone: () => void }) {
  const { set, toast, go } = useApp()
  const [stage, setStage] = useState(0)
  const done = stage >= STEPS.length
  const ran = useRef(false)
  useEffect(() => {
    if (done) { if (!ran.current) { ran.current = true; set((d) => { items.forEach((inc) => { const cur = d.inbox.find((x) => x.id === inc.id) ?? inc; importIncoming(d, cur) }) }); toast(`${items.length}건의 지원서를 가져왔어요.`); onDone() } return }
    const t = setTimeout(() => setStage((x) => x + 1), 650)
    return () => clearTimeout(t)
  }, [stage]) // eslint-disable-line
  return (
    <Modal title={done ? '가져오기를 마쳤어요' : '지원서를 가져오는 중이에요'} subtitle="외부에서 받은 서류를 읽어 지원자 프로필을 만들어요" onClose={done ? onClose : () => undefined}
      actions={done ? <><Button variant="secondary" onClick={onClose}>닫기</Button><Button variant="primary" onClick={() => { onClose(); go('지원자') }}>지원자 보기</Button></> : <Button variant="secondary" disabled>진행 중…</Button>}>
      <div style={{ display: 'grid', gap: 10 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '120px repeat(4, 1fr)', gap: 6, fontSize: 11, color: 'var(--text-muted)' }}><span /> {STEPS.map((x) => <span key={x} style={{ textAlign: 'center' }}>{x}</span>)}</div>
        {items.map((it) => <div key={it.id} style={{ display: 'grid', gridTemplateColumns: '120px repeat(4, 1fr)', gap: 6, alignItems: 'center', fontSize: 13 }}><strong>{it.name}</strong>{STEPS.map((_, i) => <span key={i} style={{ display: 'grid', placeItems: 'center', color: i < stage ? 'var(--primary)' : 'var(--text-faint)' }}>{i < stage ? <CheckCircle2 size={16} /> : i === stage ? <Loader2 size={16} className="spin" /> : '·'}</span>)}</div>)}
      </div>
      {done && <div className="ai-principle" style={{ marginTop: 12 }}><CircleAlert size={14} /> 추출된 항목은 ‘확인 필요’ 상태로 들어와요. 담당자가 근거를 보고 확정해 주세요. (시연용 규칙 기반 추출)</div>}
    </Modal>
  )
}

function UploadModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (inc: Incoming) => void }) {
  const { s } = useApp()
  const jobs = s.jobs.filter((j) => j.status === '접수 중' || j.status === '접수 마감')
  const [f, setF] = useState({ name: '', email: '', jobId: jobs[0]?.id ?? '', consent: false })
  const [files, setFiles] = useState<Record<FileKind, string>>({ 이력서: '', 포트폴리오: '', 자기소개서: '' })
  const pick = (k: FileKind) => setFiles((x) => ({ ...x, [k]: x[k] ? '' : `${f.name || '지원자'}_${k}.pdf` }))
  const ok = f.name.trim() && /\S+@\S+/.test(f.email) && f.jobId && files.이력서 && f.consent
  return (
    <Modal title="서류 직접 올리기" subtitle="메일 등으로 받은 지원서를 담당자가 직접 등록해요" onClose={onClose}
      actions={<><Button variant="secondary" onClick={onClose}>취소</Button><Button variant="primary" disabled={!ok} onClick={() => { onSubmit({ id: uid('in'), name: f.name.trim(), email: f.email.trim(), jobId: f.jobId, source: '파일 직접 업로드', files: KINDS.filter((k) => files[k]).map((k) => ({ kind: k, name: files[k] })), consent: true, receivedAt: `${TODAY} ${new Date().toTimeString().slice(0, 5)}` }); onClose() }}>올리고 가져오기</Button></>}>
      <Field label="이름" required><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="이메일" required><input value={f.email} placeholder="name@email.com" onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <Field label="지원 공고" required><Select value={f.jobId} onChange={(v) => setF({ ...f, jobId: v })} options={jobs.map((j) => ({ value: j.id, label: `${j.title} (${j.status})` }))} /></Field>
      <Field label="서류 (시연에서는 샘플 파일이 붙어요)" required>
        <div style={{ display: 'grid', gap: 8 }}>{KINDS.map((k) => <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 10, border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px' }}><FileText size={15} /><span style={{ width: 80, fontWeight: 600 }}>{k}{k === '이력서' && <em style={{ color: 'var(--danger)' }}> *</em>}</span><span style={{ flex: 1, color: files[k] ? 'var(--text)' : 'var(--text-muted)', fontSize: 12 }}>{files[k] || '선택된 파일 없음'}</span><Button variant="secondary" onClick={() => pick(k)}>{files[k] ? '제거' : '샘플 선택'}</Button></div>)}</div>
      </Field>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><Checkbox checked={f.consent} onChange={(v) => setF({ ...f, consent: v })} /> 지원자에게 개인정보 수집·이용 동의를 받았어요.</label>
    </Modal>
  )
}

export default function IntegrationPage() {
  const { s, set, toast } = useApp()
  const [sel, setSel] = useState<string[]>([])
  const [run, setRun] = useState<Incoming[] | null>(null)
  const [upload, setUpload] = useState(false)
  const srcOn = (name: string) => s.sources.find((x) => x.name === name)?.on ?? false
  const flags = (it: Incoming) => {
    const job = jobOf(s, it.jobId)
    const dup = s.cands.some((c) => !c.deleted && c.email.toLowerCase() === it.email.toLowerCase() && c.jobId === it.jobId)
    const late = !!job && (job.status === '접수 마감' || job.status === '종료' || it.receivedAt.slice(0, 10) > job.deadline)
    return { dup, late, off: !srcOn(it.source), noConsent: !it.consent }
  }
  const ready = s.inbox.filter((it) => { const f = flags(it); return !f.off && !f.noConsent })
  const toggle = (id: string) => setSel((x) => x.includes(id) ? x.filter((y) => y !== id) : [...x, id])
  const start = (items: Incoming[]) => { if (items.length) { setRun(items); setSel([]) } else toast('가져올 지원서를 선택해 주세요.') }
  const history = s.feed.filter((f) => f.text.includes('지원서를 가져왔어요')).slice(0, 5)
  return (
    <main className="main-content recruitment-page">
      <div className="recruit-heading"><div><div className="greeting">채용 연동</div><div className="page-subtitle">지원서는 외부 채용 홈페이지와 채용 사이트에서 받고, flow는 그 서류를 가져와 읽고 분석해요.</div></div>
        <div style={{ display: 'flex', gap: 8 }}><Button variant="secondary" onClick={() => setUpload(true)}><Upload size={15} /> 서류 직접 올리기</Button><Button variant="primary" disabled={ready.length === 0} onClick={() => start(ready)}><RefreshCw size={15} /> 지금 가져오기 {ready.length > 0 && `(${ready.length})`}</Button></div></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 14, marginBottom: 18 }}>
        {s.sources.map((src) => <section className="card" style={{ padding: 16 }} key={src.id}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><strong>{src.name}</strong><Toggle on={src.on} onChange={(v) => { set((d) => { d.sources.find((x) => x.id === src.id)!.on = v }); toast(v ? `${src.name} 연동을 켰어요.` : `${src.name} 연동을 껐어요.`) }} label={`${src.name} 연동`} /></div>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '8px 0 12px' }}>{src.desc}</p>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}><span>마지막 확인 {src.last}</span><span>대기 <strong>{s.inbox.filter((i) => i.source === src.name).length}건</strong></span></div>
          <div style={{ marginTop: 8 }}><Badge tone={src.on ? 'indigo' : 'neutral'}>{src.on ? '연결됨 (시연용)' : '꺼짐'}</Badge></div>
        </section>)}
      </div>
      <section className="card" style={{ padding: 18 }}>
        <div className="wizard-section-title split"><div><strong>가져오기 대기 {s.inbox.length}건</strong><span>외부에서 접수된 지원서예요. 가져오면 ‘지원 접수’ 단계의 지원자가 돼요.</span></div>
          <div style={{ display: 'flex', gap: 8 }}><Button variant="secondary" onClick={() => { const open = s.jobs.filter((j) => j.status === '접수 중'); const job = open[Math.floor(Math.random() * Math.max(1, open.length))]; if (!job) return; const a = newApplicant(Math.floor(Math.random() * 90), job.id); set((d) => { d.inbox.unshift(a) }); toast(`${a.name}님의 지원서가 외부에서 도착했어요. (시연)`) }}><Plus size={14} /> 새 지원서 도착 (시연)</Button><Button variant="primary" disabled={sel.length === 0} onClick={() => start(s.inbox.filter((i) => sel.includes(i.id)))}>선택 가져오기 {sel.length > 0 && `(${sel.length})`}</Button></div></div>
        {s.inbox.length === 0 ? <Empty title="가져올 지원서가 없어요" text="외부에서 새 지원서가 오면 여기에 표시돼요." action={<Button variant="secondary" onClick={() => set((d) => { d.inbox = SEED_INBOX.map((x) => ({ ...x, id: uid('in') })) })}>샘플 지원서 다시 받기</Button>} /> : <div style={{ display: 'grid' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '28px 1.1fr 1.5fr 1.2fr 1.6fr 1.3fr', gap: 10, padding: '8px 4px', fontSize: 11, color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}><span /><span>지원자</span><span>지원 공고</span><span>경로 · 접수</span><span>서류</span><span>확인할 점</span></div>
          {s.inbox.map((it) => { const f = flags(it); const blocked = f.off || f.noConsent; const job = jobOf(s, it.jobId); return (
            <div key={it.id} style={{ display: 'grid', gridTemplateColumns: '28px 1.1fr 1.5fr 1.2fr 1.6fr 1.3fr', gap: 10, alignItems: 'center', padding: '12px 4px', borderBottom: '1px solid var(--border)', opacity: blocked ? .6 : 1, fontSize: 13 }}>
              <span>{blocked ? null : <Checkbox checked={sel.includes(it.id)} onChange={() => toggle(it.id)} />}</span>
              <span><strong>{it.name}</strong><br /><small style={{ color: 'var(--text-muted)' }}>{it.email}</small></span>
              <span>{job?.title ?? '(삭제된 공고)'}<br /><small style={{ color: 'var(--text-muted)' }}>{job?.status}</small></span>
              <span>{it.source}<br /><small style={{ color: 'var(--text-muted)' }}>{it.receivedAt}</small></span>
              <span style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>{KINDS.map((k) => <Badge key={k} tone={it.files.some((x) => x.kind === k) ? 'indigo' : 'neutral'}>{k}{it.files.some((x) => x.kind === k) ? '' : ' 없음'}</Badge>)}</span>
              <span style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>{f.noConsent && <Badge tone="danger">동의 미확인 · 가져올 수 없음</Badge>}{f.off && <Badge>연동 꺼짐</Badge>}{f.dup && <Badge tone="warning">중복 지원 · 기존에 합침</Badge>}{f.late && <Badge tone="warning">마감 후 접수</Badge>}{!f.noConsent && !f.off && !f.dup && !f.late && <small style={{ color: 'var(--text-muted)' }}>이상 없음</small>}</span>
            </div>) })}
        </div>}
      </section>
      <section className="card" style={{ padding: 18, marginTop: 18 }}>
        <div className="wizard-section-title"><strong>최근 가져오기</strong><span>누가 언제 어떤 경로로 가져왔는지 기록돼요.</span></div>
        {history.length === 0 ? <Empty title="아직 가져온 기록이 없어요" /> : history.map((h) => <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}><span>{h.text}</span><span style={{ color: 'var(--text-muted)' }}>{h.at}</span></div>)}
      </section>
      {run && <ImportRun items={run} onClose={() => setRun(null)} onDone={() => undefined} />}
      {upload && <UploadModal onClose={() => setUpload(false)} onSubmit={(inc) => { set((d) => { d.inbox.unshift(inc) }); setRun([inc]) }} />}
    </main>
  )
}
