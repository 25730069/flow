import { useEffect, useState } from 'react'
import { Check, Copy, ExternalLink, GripVertical, Plus, Sparkles, Star, Trash2 } from 'lucide-react'
import { Badge, Button, Confirm, Empty, Field, Modal, MoreMenu, Select, TagInput, Toggle } from './ui'
import { Chip, Head, Notice, Page, Panel, SearchBox, Stat, Tabs } from './kit'
import { STAGES, TODAY, aiCopies, aiJd, addActivity, addDays, jobOf, mdw, nowStamp, uid, useApp, ymd, type EvalTemplate, type Job, type MailTpl } from './store'

/* ───────── 공고 ───────── */
function JobWizard({ job, onClose }: { job?: Job; onClose: () => void }) {
  const { s, set, toast, user } = useApp()
  const [step, setStep] = useState(0)
  const [f, setF] = useState<Job>(job ?? { id: uid('j'), title: '', team: '플랫폼팀', group: '엔지니어링', type: '정규직', owner: user, location: '서울 · 하이브리드', deadline: addDays(TODAY, 35), public: false, favorite: false, open: true, duties: [], skills: [], intro: '', stages: [...STAGES], })
  const [dutyText, setDutyText] = useState('')
  const labels = ['기본 정보', '직무 소개', '전형 단계', '검토·게시']
  const ok = [f.title.trim().length >= 2 && !!f.deadline, f.duties.length > 0 && f.intro.trim().length > 5, f.stages.length >= 2, true]
  const move = (i: number, dir: number) => { const a = [...f.stages]; const j = i + dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setF({ ...f, stages: a }) }
  const tpl = s.templates.find((t) => f.title && t.name === f.title)
  return (
    <Modal wide title={job ? '공고 수정' : '공고 만들기'} subtitle={`${step + 1}/4 · ${labels[step]}`} onClose={onClose}
      actions={<>
        {step > 0 && <Button onClick={() => setStep(step - 1)}>이전</Button>}
        {step < 3 ? <Button variant="primary" disabled={!ok[step]} onClick={() => setStep(step + 1)}>다음</Button>
          : <><Button onClick={() => { set((d) => { d.jobs = d.jobs.filter((j) => j.id !== f.id); d.jobs.unshift({ ...f, public: false }) }); toast('임시 저장했어요.'); onClose() }}>비공개로 저장</Button>
            <Button variant="primary" onClick={() => { set((d) => { d.jobs = d.jobs.filter((j) => j.id !== f.id); d.jobs.unshift({ ...f, public: true }); d.feed.unshift({ id: uid('f'), text: `공고 “${f.title}”를 게시했어요.`, at: nowStamp(), to: '공고' }) }); toast('공고를 게시했어요.'); onClose() }}>게시하기</Button></>}
      </>}>
      <div className="x-steps">{labels.map((l, i) => <div key={l} className={i === step ? 'on' : i < step ? 'done' : ''}>{i + 1}. {l}</div>)}</div>
      {step === 0 && <>
        <div className="grid-two">
          <Field label="공고명" span required><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="예: 백엔드 엔지니어" /></Field>
          <Field label="팀"><Select value={f.team} onChange={(v) => setF({ ...f, team: v })} options={['플랫폼팀', '그로스팀', '영업1팀', '피플팀']} /></Field>
          <Field label="고용 형태"><Select value={f.type} onChange={(v) => setF({ ...f, type: v })} options={['정규직', '계약직', '인턴']} /></Field>
          <Field label="근무지"><Select value={f.location} onChange={(v) => setF({ ...f, location: v })} options={['서울 · 하이브리드', '서울 · 출근', '원격']} /></Field>
          <Field label="마감일" required><input type="date" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} /></Field>
        </div>
      </>}
      {step === 1 && <>
        <div className="x-row between"><span className="x-strong">직무 소개와 주요 업무</span><Button onClick={() => { const a = aiJd(f.title || '직무', f.team); setF({ ...f, intro: a.intro, duties: a.duties, skills: a.skills }); toast('AI 초안을 채웠어요. 확인 후 수정해 주세요.') }}><Sparkles size={14} />AI 초안</Button></div>
        <Field label="팀 소개"><textarea value={f.intro} onChange={(e) => setF({ ...f, intro: e.target.value })} /></Field>
        <Field label="주요 업무 (첫 업무 추천의 기준이 돼요)">
          <div className="x-stack" style={{ gap: 8 }}>
            {f.duties.map((d, i) => <div key={i} className="x-row"><input value={d} onChange={(e) => setF({ ...f, duties: f.duties.map((x, k) => k === i ? e.target.value : x) })} /><Button variant="ghost" ariaLabel="삭제" onClick={() => setF({ ...f, duties: f.duties.filter((_, k) => k !== i) })}><Trash2 size={14} /></Button></div>)}
            <div className="x-row"><input value={dutyText} onChange={(e) => setDutyText(e.target.value)} placeholder="업무를 입력하고 Enter" onKeyDown={(e) => { if (e.key === 'Enter' && dutyText.trim()) { setF({ ...f, duties: [...f.duties, dutyText.trim()] }); setDutyText('') } }} /><Button onClick={() => { if (dutyText.trim()) { setF({ ...f, duties: [...f.duties, dutyText.trim()] }); setDutyText('') } }}>추가</Button></div>
          </div>
        </Field>
        <Field label="평가 역량"><TagInput values={f.skills} onChange={(skills) => setF({ ...f, skills })} placeholder="역량 입력 후 Enter" /></Field>
      </>}
      {step === 2 && <>
        <p className="hint" style={{ margin: 0 }}>순서를 바꾸거나 단계를 추가·삭제할 수 있어요. 평가 템플릿은 공고명과 같은 이름이면 자동 연결돼요 {tpl && <Badge tone="indigo">{tpl.name} 연결됨</Badge>}</p>
        <div className="x-stack" style={{ gap: 8 }}>
          {f.stages.map((st, i) => <div key={st} className="x-row x-panel" style={{ padding: '8px 12px' }}><GripVertical size={15} className="x-muted" /><span className="x-grow">{i + 1}. {st}</span><Button variant="ghost" onClick={() => move(i, -1)} disabled={i === 0}>↑</Button><Button variant="ghost" onClick={() => move(i, 1)} disabled={i === f.stages.length - 1}>↓</Button><Button variant="ghost" onClick={() => setF({ ...f, stages: f.stages.filter((x) => x !== st) })}><Trash2 size={14} /></Button></div>)}
        </div>
        <div className="x-pill-btns">{STAGES.filter((st) => !f.stages.includes(st)).map((st) => <Chip key={st} onClick={() => setF({ ...f, stages: [...f.stages, st] })}>+ {st}</Chip>)}</div>
      </>}
      {step === 3 && <>
        <Panel title={f.title} sub={`${f.team} · ${f.type} · ${f.location} · 마감 ${ymd(f.deadline)}`}>
          <p className="x-sub" style={{ marginTop: 0 }}>{f.intro}</p><div className="x-strong" style={{ marginBottom: 6 }}>주요 업무</div><ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8 }}>{f.duties.map((d) => <li key={d}>{d}</li>)}</ul>
          <div className="x-row wrap" style={{ marginTop: 12 }}>{f.skills.map((k) => <Badge key={k}>{k}</Badge>)}</div>
        </Panel>
        <Notice>전형 단계 {f.stages.length}개: {f.stages.join(' → ')}</Notice>
      </>}
    </Modal>
  )
}

export function JobsPage() {
  const { s, set, toast, go, route } = useApp()
  const [q, setQ] = useState('')
  const [tab, setTab] = useState('open')
  const [wiz, setWiz] = useState<null | 'new' | Job>(null)
  const [del, setDel] = useState<Job | null>(null)
  useEffect(() => { if (route.params.new) { setWiz('new'); go('공고') } }, [route.params.new, go])
  const rows = s.jobs.filter((j) => (tab === 'open' ? j.open : !j.open) && (!q || j.title.includes(q) || j.team.includes(q)))
  const cnt = (id: string) => s.cands.filter((c) => c.jobId === id && c.status === 'active').length
  return (
    <Page>
      <Head title="공고" sub="공고를 만들고 게시하면 채용 사이트와 지원자 목록이 함께 연결돼요." actions={<Button variant="primary" onClick={() => setWiz('new')}><Plus size={15} />공고 만들기</Button>} />
      <div className="x-grid4" style={{ marginBottom: 20 }}>
        <Stat label="진행 중 공고" value={s.jobs.filter((j) => j.open).length} unit="개" />
        <Stat label="게시 중" value={s.jobs.filter((j) => j.open && j.public).length} unit="개" />
        <Stat label="진행 중 지원자" value={s.cands.filter((c) => c.status === 'active').length} unit="명" onClick={() => go('지원자')} />
        <Stat label="마감 임박 (7일)" value={s.jobs.filter((j) => j.open && j.deadline <= addDays(TODAY, 40)).length} unit="개" />
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'open', label: '진행 중', count: s.jobs.filter((j) => j.open).length }, { id: 'closed', label: '마감', count: s.jobs.filter((j) => !j.open).length }]} />
      <div className="x-toolbar"><SearchBox value={q} onChange={setQ} placeholder="공고·팀 검색" /></div>
      <Panel flush>
        {rows.length === 0 ? <Empty title="공고가 없어요" action={<Button variant="primary" onClick={() => setWiz('new')}>공고 만들기</Button>} /> : (
          <table className="x-table"><thead><tr><th style={{ width: 40 }} /><th>공고</th><th>팀</th><th>담당</th><th>지원자</th><th>마감</th><th>게시</th><th /></tr></thead>
            <tbody>{rows.map((j) => (
              <tr key={j.id} className="click" onClick={() => go('지원자', { job: j.id })}>
                <td onClick={(e) => e.stopPropagation()}><button type="button" aria-label="즐겨찾기" style={{ background: 'transparent', color: j.favorite ? 'var(--warning)' : 'var(--border-strong)' }} onClick={() => set((d) => { const x = jobOf(d, j.id)!; x.favorite = !x.favorite })}><Star size={17} fill={j.favorite ? 'currentColor' : 'none'} /></button></td>
                <td><strong className="x-strong">{j.title}</strong><div className="x-muted x-small">{j.type} · {j.location}</div></td>
                <td>{j.team}</td><td>{j.owner}</td><td>{cnt(j.id)}명</td><td>{ymd(j.deadline)}</td>
                <td onClick={(e) => e.stopPropagation()}><Toggle on={j.public} label="게시" onChange={(v) => { set((d) => { jobOf(d, j.id)!.public = v }); toast(v ? '공고를 게시했어요.' : '게시를 중단했어요.') }} /></td>
                <td onClick={(e) => e.stopPropagation()}><MoreMenu items={[
                  { label: '수정', onClick: () => setWiz(j) },
                  { label: '복제', onClick: () => { set((d) => { d.jobs.unshift({ ...structuredClone(j), id: uid('j'), title: j.title + ' (복사)', public: false, favorite: false }) }); toast('공고를 복제했어요.') } },
                  { label: j.open ? '마감' : '다시 열기', onClick: () => { set((d) => { jobOf(d, j.id)!.open = !j.open; if (j.open) jobOf(d, j.id)!.public = false }); toast(j.open ? '공고를 마감했어요.' : '공고를 다시 열었어요.') } },
                  { label: '삭제', danger: true, onClick: () => setDel(j) },
                ]} /></td>
              </tr>))}</tbody></table>)}
      </Panel>
      {wiz && <JobWizard job={wiz === 'new' ? undefined : wiz} onClose={() => setWiz(null)} />}
      {del && <Confirm tone="danger" title="공고를 삭제할까요?" text={cnt(del.id) ? `진행 중인 지원자 ${cnt(del.id)}명이 있어요. 삭제해도 지원자 기록은 유지돼요.` : '삭제하면 되돌릴 수 없어요.'} confirmLabel="삭제" onClose={() => setDel(null)} onConfirm={() => { set((d) => { d.jobs = d.jobs.filter((j) => j.id !== del.id) }); toast('공고를 삭제했어요.') }} />}
    </Page>
  )
}

/* ───────── 평가 템플릿 ───────── */
export function TemplatesPage() {
  const { s, set, toast } = useApp()
  const [sel, setSel] = useState(s.templates[0]?.id ?? '')
  const [draft, setDraft] = useState<EvalTemplate | null>(null)
  const cur = s.templates.find((t) => t.id === sel)
  useEffect(() => { setDraft(cur ? structuredClone(cur) : null) }, [sel, cur?.id]) // eslint-disable-line
  const dirty = draft && cur && JSON.stringify(draft) !== JSON.stringify(cur)
  return (
    <Page>
      <Head title="평가 템플릿" sub="직무별 평가 기준을 정의하면 평가 작성과 역량 근거에 그대로 쓰여요." actions={<Button variant="primary" onClick={() => { const t: EvalTemplate = { id: uid('t'), name: '새 템플릿', used: false, items: [{ id: uid('i'), name: '평가 항목', desc: '' }] }; set((d) => { d.templates.push(t) }); setSel(t.id) }}><Plus size={15} />새 템플릿</Button>} />
      <div className="x-split left">
        <div className="x-stack" style={{ gap: 8 }}>
          {s.templates.map((t) => <button type="button" key={t.id} className={`x-card-btn ${sel === t.id ? 'on' : ''}`} onClick={() => setSel(t.id)}><div className="x-grow"><strong className="x-strong">{t.name}</strong><div className="x-muted x-small">항목 {t.items.length}개{t.used && ' · 사용 중'}</div></div></button>)}
        </div>
        {draft && cur ? (
          <Panel title="템플릿 편집" actions={<>
            <MoreMenu items={[{ label: '복제', onClick: () => { const t = { ...structuredClone(cur), id: uid('t'), name: cur.name + ' (복사)', used: false }; set((d) => { d.templates.push(t) }); setSel(t.id); toast('복제했어요.') } }, { label: '삭제', danger: true, onClick: () => { if (cur.used) toast('사용 중인 템플릿은 삭제할 수 없어요.'); else { set((d) => { d.templates = d.templates.filter((t) => t.id !== cur.id) }); setSel(s.templates.find((t) => t.id !== cur.id)?.id ?? ''); toast('삭제했어요.') } } }]} />
            <Button variant="primary" disabled={!dirty} onClick={() => { set((d) => { const i = d.templates.findIndex((t) => t.id === draft.id); d.templates[i] = draft }); toast('저장했어요.') }}>저장</Button></>}>
            <Field label="템플릿 이름"><input className="x-input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
            <div className="x-stack" style={{ marginTop: 16, gap: 10 }}>
              {draft.items.map((it, i) => (
                <div key={it.id} className="x-panel" style={{ padding: 12 }}>
                  <div className="x-row"><span className="x-muted">{i + 1}</span><input className="x-input" value={it.name} onChange={(e) => setDraft({ ...draft, items: draft.items.map((x) => x.id === it.id ? { ...x, name: e.target.value } : x) })} /><Button variant="ghost" onClick={() => setDraft({ ...draft, items: draft.items.filter((x) => x.id !== it.id) })} disabled={draft.items.length <= 1}><Trash2 size={14} /></Button></div>
                  <textarea className="x-textarea" style={{ minHeight: 60, marginTop: 8 }} value={it.desc} placeholder="평가 가이드" onChange={(e) => setDraft({ ...draft, items: draft.items.map((x) => x.id === it.id ? { ...x, desc: e.target.value } : x) })} />
                </div>))}
              <Button onClick={() => setDraft({ ...draft, items: [...draft.items, { id: uid('i'), name: '', desc: '' }] })}><Plus size={14} />항목 추가</Button>
            </div>
          </Panel>
        ) : <Empty title="템플릿을 선택하세요" />}
      </div>
    </Page>
  )
}

/* ───────── 메일 ───────── */
const VARS = ['#후보자', '#회사', '#채용공고', '#전형단계']
export function MailPage() {
  const { s, set, toast } = useApp()
  const [tab, setTab] = useState('템플릿')
  const [sel, setSel] = useState(s.mailTpls[0]?.id ?? '')
  const cur = s.mailTpls.find((t) => t.id === sel)
  const [d, setD] = useState<MailTpl | null>(cur ? { ...cur } : null)
  useEffect(() => { setD(cur ? { ...cur } : null) }, [sel]) // eslint-disable-line
  const fill = (t: string) => t.replaceAll('#후보자', '김서윤').replaceAll('#회사', 'TALENT FLOW').replaceAll('#채용공고', '백엔드 엔지니어').replaceAll('#전형단계', '테크 인터뷰')
  const sent = s.feed.filter((f) => f.to === '메일')
  return (
    <Page>
      <Head title="메일" sub="전형 단계가 바뀔 때 자동으로 보낼 메일을 설정해요." actions={tab === '템플릿' && <Button variant="primary" onClick={() => { const t: MailTpl = { id: uid('m'), name: '새 템플릿', subject: '', body: '' }; set((x) => { x.mailTpls.push(t) }); setSel(t.id) }}><Plus size={15} />새 템플릿</Button>} />
      <Tabs value={tab} onChange={setTab} tabs={['템플릿', '자동 발송 규칙', '발송 내역']} />
      {tab === '템플릿' && <div className="x-split left">
        <div className="x-stack" style={{ gap: 8 }}>{s.mailTpls.map((t) => <button key={t.id} type="button" className={`x-card-btn ${sel === t.id ? 'on' : ''}`} onClick={() => setSel(t.id)}><strong className="x-strong">{t.name}</strong></button>)}</div>
        {d && cur ? (
          <div className="x-grid2" style={{ alignItems: 'start' }}>
            <Panel title="편집" actions={<><Button variant="ghost" onClick={() => { if (s.mailRules.some((r) => r.tpl === d.id)) toast('규칙에서 사용 중이라 삭제할 수 없어요.'); else { set((x) => { x.mailTpls = x.mailTpls.filter((t) => t.id !== d.id) }); setSel(s.mailTpls.find((t) => t.id !== d.id)?.id ?? ''); toast('삭제했어요.') } }}>삭제</Button><Button variant="primary" disabled={JSON.stringify(d) === JSON.stringify(cur)} onClick={() => { set((x) => { x.mailTpls[x.mailTpls.findIndex((t) => t.id === d.id)] = d }); toast('저장했어요.') }}>저장</Button></>}>
              <Field label="이름"><input className="x-input" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></Field>
              <div style={{ height: 10 }} /><Field label="제목"><input className="x-input" value={d.subject} onChange={(e) => setD({ ...d, subject: e.target.value })} /></Field>
              <div style={{ height: 10 }} /><Field label="본문"><textarea className="x-textarea" style={{ minHeight: 200 }} value={d.body} onChange={(e) => setD({ ...d, body: e.target.value })} /></Field>
              <div className="x-pill-btns" style={{ marginTop: 10 }}>{VARS.map((v) => <Chip key={v} onClick={() => setD({ ...d, body: d.body + v })}>{v}</Chip>)}</div>
            </Panel>
            <Panel title="미리보기" actions={<Button onClick={() => toast('테스트 메일을 내 이메일로 보냈어요.')}>테스트 발송</Button>}>
              <div className="x-strong" style={{ marginBottom: 10 }}>{fill(d.subject) || '(제목 없음)'}</div><div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }} className="x-sub">{fill(d.body) || '본문을 입력해 주세요.'}</div>
            </Panel>
          </div>) : <Empty title="템플릿을 선택하세요" />}
      </div>}
      {tab === '자동 발송 규칙' && <Panel flush title="자동 발송 규칙" sub="단계 이동 시 조건에 맞으면 메일이 예약돼요" actions={<Button onClick={() => set((d) => { d.mailRules.push({ id: uid('r'), from: '서류 평가', to: '온라인 코딩 테스트', tpl: d.mailTpls[0]?.id ?? '', delay: 0, on: true }) })}><Plus size={14} />규칙 추가</Button>}>
        <table className="x-table"><thead><tr><th>시작 단계</th><th>→ 이동 단계</th><th>메일</th><th>지연(시간)</th><th>사용</th><th /></tr></thead><tbody>
          {s.mailRules.map((r) => <tr key={r.id}>
            <td><Select value={r.from} onChange={(v) => set((d) => { d.mailRules.find((x) => x.id === r.id)!.from = v })} options={STAGES} /></td>
            <td><Select value={r.to} onChange={(v) => set((d) => { d.mailRules.find((x) => x.id === r.id)!.to = v })} options={[...STAGES, '불합격']} /></td>
            <td><Select value={r.tpl} onChange={(v) => set((d) => { d.mailRules.find((x) => x.id === r.id)!.tpl = v })} options={s.mailTpls.map((t) => ({ value: t.id, label: t.name }))} /></td>
            <td><input className="x-input" style={{ width: 70 }} type="number" min={0} value={r.delay} onChange={(e) => set((d) => { d.mailRules.find((x) => x.id === r.id)!.delay = +e.target.value })} /></td>
            <td><Toggle on={r.on} label="사용" onChange={(v) => set((d) => { d.mailRules.find((x) => x.id === r.id)!.on = v })} /></td>
            <td><Button variant="ghost" onClick={() => set((d) => { d.mailRules = d.mailRules.filter((x) => x.id !== r.id) })}><Trash2 size={14} /></Button></td></tr>)}
        </tbody></table></Panel>}
      {tab === '발송 내역' && <Panel title="발송 내역" sub="지원자 상세·자동 규칙에서 발생한 메일">{sent.length === 0 ? <Empty title="아직 발송된 메일이 없어요" /> : <ul className="x-list">{sent.map((f) => <li key={f.id} className="x-row between"><span>{f.text}</span><span className="x-muted x-small">{f.at}</span></li>)}</ul>}</Panel>}
    </Page>
  )
}

/* ───────── 채용 사이트 ───────── */
export function SitePage() {
  const { s, set, toast } = useApp()
  const site = s.site
  const [intro, setIntro] = useState(site.intro)
  const [apply, setApply] = useState<Job | null>(null)
  const [form, setForm] = useState({ name: '', email: '', why: '' })
  const [copies, setCopies] = useState(site.copies)
  const open = s.jobs.filter((j) => j.open && j.public)
  return (
    <Page>
      <Head title="채용 사이트" sub="공고를 게시하면 사이트에 바로 노출돼요. 지원서는 지원자 목록으로 들어와요."
        actions={<><Button onClick={() => { navigator.clipboard?.writeText(`https://${site.url}`); toast('주소를 복사했어요.') }}><Copy size={14} />{site.url}</Button><div className="x-row"><span className="x-small x-sub">{site.published ? '공개 중' : '비공개'}</span><Toggle on={site.published} label="공개" onChange={(v) => { set((d) => { d.site.published = v }); toast(v ? '채용 사이트를 공개했어요.' : '채용 사이트를 비공개로 전환했어요.') }} /></div></>} />
      <div className="x-split">
        <div className="x-stack">
          <div className="x-hero"><span className="x-muted x-small">TALENT FLOW 채용</span><h2>{copies[site.copyIdx] ?? copies[0]}</h2><p className="x-sub" style={{ margin: 0 }}>{site.intro}</p></div>
          <Panel title="공개 중인 포지션" sub={`${open.length}개`}>
            {!site.published ? <Notice tone="warn">사이트가 비공개 상태라 지원자에게 보이지 않아요.</Notice> : open.length === 0 ? <Empty title="게시 중인 공고가 없어요" /> : (
              <div className="x-grid2">{open.map((j) => <div key={j.id} className="x-sitecard"><strong className="x-strong">{j.title}</strong><div className="x-muted x-small" style={{ margin: '4px 0 10px' }}>{j.team} · {j.type} · {j.location} · ~{mdw(j.deadline)}</div><Button variant="primary" onClick={() => { setApply(j); setForm({ name: '', email: '', why: '' }) }}>지원하기</Button></div>)}</div>)}
          </Panel>
        </div>
        <div className="x-stack">
          <Panel title="소개 문구" actions={<Button variant="primary" disabled={intro === site.intro} onClick={() => { set((d) => { d.site.intro = intro }); toast('저장했어요.') }}>저장</Button>}>
            <textarea className="x-textarea" value={intro} onChange={(e) => setIntro(e.target.value)} />
          </Panel>
          <Panel title="대표 문구" actions={<Button onClick={() => { const c = aiCopies(intro); setCopies(c); set((d) => { d.site.copies = c; d.site.copyIdx = 0 }); toast('AI가 새 문구를 제안했어요.') }}><Sparkles size={14} />AI 제안</Button>}>
            <div className="x-stack" style={{ gap: 8 }}>{copies.map((c, i) => <button type="button" key={c} className={`x-card-btn ${site.copyIdx === i ? 'on' : ''}`} onClick={() => set((d) => { d.site.copyIdx = i })}>{site.copyIdx === i && <Check size={15} />}<span>{c}</span></button>)}</div>
          </Panel>
          <Panel title="게시 관리"><ul className="x-list">{s.jobs.filter((j) => j.open).map((j) => <li key={j.id} className="x-row between"><span>{j.title}</span><Toggle on={j.public} label={j.title} onChange={(v) => set((d) => { jobOf(d, j.id)!.public = v })} /></li>)}</ul></Panel>
        </div>
      </div>
      {apply && (
        <Modal title={`${apply.title} 지원`} subtitle="지원서는 지원자 목록의 ‘지원 접수’로 들어가요" onClose={() => setApply(null)}
          actions={<><Button onClick={() => setApply(null)}>취소</Button><Button variant="primary" disabled={!form.name || !/\S+@\S+/.test(form.email)} onClick={() => {
            set((d) => { const id = uid('c-'); d.cands.unshift({ id, name: form.name, jobId: apply.id, stage: '지원 접수', status: 'active', email: form.email, evaluators: [], evals: [], seedScore: null, evalDone: 0, memo: 0, appliedAt: TODAY, evidence: [], guided: apply.duties[0], activity: [{ at: nowStamp(), type: '지원', text: `${apply.title} 공고에 지원했어요.` }], resumeFile: `${form.name}_이력서.pdf`, answers: [{ q: '지원 동기가 무엇인가요?', a: form.why || '(미작성)' }], portfolio: 'https://example.com', poolTags: [], recontact: '', poolNote: '' }); d.feed.unshift({ id: uid('f'), text: `${form.name}님이 ${apply.title} 공고에 지원했어요.`, at: nowStamp(), to: '지원자' }) })
            toast('지원서를 제출했어요. 지원자 목록에서 확인해 보세요.'); setApply(null)
          }}>제출</Button></>}>
          <Field label="이름" required><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="이메일" required><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@email.com" /></Field>
          <Field label="지원 동기"><textarea value={form.why} onChange={(e) => setForm({ ...form, why: e.target.value })} /></Field>
        </Modal>)}
    </Page>
  )
}

export const _u = { ExternalLink, addActivity }
