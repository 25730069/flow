import { STAGES, TODAY, addActivity, addDays, addRec, candOf, genFirstTasks, jobOf, mdw, nowStamp, uid, familyOf, type Cand, type Interview, type Joiner, type Member, type State } from './store'

export const TEAM_LEAD: Record<string, string> = { 플랫폼팀: '이준호', 그로스팀: '정하늘', 영업1팀: '한민재', 피플팀: '김하린' }
export const TEAM_BUDDY: Record<string, string> = { 플랫폼팀: '장예림', 그로스팀: '이소담', 영업1팀: '최유진', 피플팀: '박다은' }

export const nextStage = (stage: string) => { const i = STAGES.indexOf(stage); return STAGES[Math.min(STAGES.length - 1, i + 1)] }

/** 전형 단계 이동 (자동 메일 규칙·활동 기록 포함) */
export function moveCand(d: State, id: string, to: string, by = '담당자', opts?: { mail?: boolean; tpl?: string }) {
  const c = candOf(d, id); if (!c) return
  const from = c.stage
  if (from === to) return
  c.stage = to
  c.evalDone = 0; c.evals = c.evals.filter((e) => e.stage !== to)
  addActivity(c, '단계 이동', `${by}님이 ${from} → ${to} 단계로 옮겼어요.`)
  if (opts?.tpl) { const tp = d.mailTpls.find((t) => t.id === opts.tpl); d.feed.unshift({ id: uid('f'), text: `${c.name}님에게 “${tp?.name}” 메일을 보냈어요.`, at: nowStamp(), to: '메일' }); addActivity(c, '메일', `메일 발송: ${tp?.name}`) }
  const rule = opts?.mail === false || opts?.tpl ? undefined : d.mailRules.find((r) => r.on && r.from === from && (r.to === to || (r.to === '불합격' && to === '불합격')))
  if (rule) {
    const tpl = d.mailTpls.find((t) => t.id === rule.tpl)
    d.feed.unshift({ id: uid('f'), text: `${c.name}님에게 자동 메일 “${tpl?.name}”이 ${rule.delay ? `${rule.delay}시간 뒤` : '즉시'} 발송돼요.`, at: nowStamp(), to: '메일' })
    addActivity(c, '메일', `자동 메일 “${tpl?.name}” 예약`)
  }
}

export function endCand(d: State, id: string, result: '불합격' | '지원 철회' | '합격', reason: string, toPool = false) {
  const c = candOf(d, id); if (!c) return
  c.status = toPool ? 'pool' : 'ended'; c.result = result; c.endReason = reason; c.endDate = TODAY
  addActivity(c, '전형 종료', `${result} 처리 · ${reason}`)
  d.interviews = d.interviews.filter((i) => !(i.candId === id && !i.done))
}

export function restoreCand(d: State, id: string) {
  const c = candOf(d, id); if (!c) return
  c.status = 'active'; c.result = undefined; c.endReason = undefined; c.endDate = undefined
  addActivity(c, '복구', '전형을 다시 진행해요.')
}

export function addToPool(d: State, id: string, tags: string[], recontact: string, note: string) {
  const c = candOf(d, id); if (!c) return
  c.status = 'pool'; c.poolTags = tags; c.recontact = recontact; c.poolNote = note
  if (!c.result) c.result = '불합격'
  addActivity(c, '인재풀', '인재풀에 보관했어요.')
}

export type IvAuto = { mail?: boolean; gcal?: boolean }
/** 면접 확정: 구글 캘린더 일정 생성(참석자 초대) + 후보자 안내 메일을 한 번에 자동 처리 */
export function addInterview(d: State, iv: Omit<Interview, 'id'>, auto?: IvAuto) {
  const id = uid('iv')
  const cal = (auto?.gcal ?? d.gcal.autoInvite) && d.gcal.connected
  const mail = auto?.mail ?? d.gcal.autoMail
  const meet = /meet/i.test(iv.location) ? `meet.google.com/${id.slice(-3)}-${id.slice(-6, -3)}-flw` : undefined
  d.interviews.push({ ...iv, id, gcal: cal, mailed: mail, meet })
  const c = candOf(d, iv.candId)
  const label = iv.round ?? iv.stage
  if (c) {
    addActivity(c, '면접', `${label} 일정이 ${mdw(iv.date)} ${iv.time}에 잡혔어요.`)
    iv.interviewers.forEach((n) => { if (!c.evaluators.includes(n)) c.evaluators.push(n) })
    if (mail) addActivity(c, '메일', `면접 일정 안내 메일을 자동 발송했어요${cal ? ' (캘린더 초대 포함)' : ''}.`)
  }
  d.feed.unshift({ id: uid('f'), text: `${c?.name}님 ${label} 일정이 확정됐어요 (${mdw(iv.date)} ${iv.time}).`, at: nowStamp(), to: '면접 일정' })
  if (cal) d.feed.unshift({ id: uid('f'), text: `구글 캘린더에 “${c?.name} ${label}”을 등록하고 면접관 ${iv.interviewers.length}명을 초대했어요.`, at: nowStamp(), to: '면접 일정' })
  if (mail) d.feed.unshift({ id: uid('f'), text: `${c?.name}님에게 면접 일정 안내 메일을 보냈어요.`, at: nowStamp(), to: '메일' })
}
/** 일정 변경 시에도 캘린더·후보자 메일을 자동 갱신 */
export function updateInterview(d: State, id: string, patch: Partial<Interview>, auto?: IvAuto) {
  const i = d.interviews.find((x) => x.id === id); if (!i) return
  const moved = (patch.date && patch.date !== i.date) || (patch.time && patch.time !== i.time)
  Object.assign(i, patch)
  const c = candOf(d, i.candId)
  const mail = auto?.mail ?? d.gcal.autoMail
  if (moved && c) {
    if (i.gcal) d.feed.unshift({ id: uid('f'), text: `구글 캘린더 일정을 ${mdw(i.date)} ${i.time}로 변경했어요.`, at: nowStamp(), to: '면접 일정' })
    if (mail) { i.mailed = true; addActivity(c, '메일', `면접 일정 변경 안내 메일을 자동 발송했어요.`); d.feed.unshift({ id: uid('f'), text: `${c.name}님에게 일정 변경 안내 메일을 보냈어요.`, at: nowStamp(), to: '메일' }) }
  }
}
export function resendIvMail(d: State, id: string) {
  const i = d.interviews.find((x) => x.id === id); const c = i && candOf(d, i.candId); if (!i || !c) return
  i.mailed = true; addActivity(c, '메일', '면접 일정 안내 메일을 다시 보냈어요.')
  d.feed.unshift({ id: uid('f'), text: `${c.name}님에게 면접 일정 안내 메일을 다시 보냈어요.`, at: nowStamp(), to: '메일' })
}

export function submitEval(d: State, candId: string, ev: Omit<Cand['evals'][number], 'id' | 'at'>) {
  const c = candOf(d, candId); if (!c) return
  c.evals = c.evals.filter((e) => !(e.evaluator === ev.evaluator && e.stage === ev.stage))
  c.evals.push({ ...ev, id: uid('ev'), at: TODAY })
  c.evalDone = c.evals.filter((e) => e.stage === c.stage).length
  if (!c.evaluators.includes(ev.evaluator)) c.evaluators.push(ev.evaluator)
  addActivity(c, '평가 제출', `${ev.evaluator}님이 ${ev.stage} 평가를 제출했어요.`)
  d.feed.unshift({ id: uid('f'), text: `${ev.evaluator}님이 ${c.name}님의 ${ev.stage} 평가를 제출했어요.`, at: nowStamp(), to: '지원자' })
}

const obTplFor = (title: string) => { const f = familyOf(title); return /디자이너/.test(title) ? 'ot3' : f === 'be' || f === 'fe' ? 'ot2' : 'ot1' }

/** 오퍼 수락 → 구성원 초대 : 입사자 + 구성원 프로필 + 첫 업무 + 체크리스트 한 번에 생성 */
export function convertToJoiner(d: State, candId: string, startDate: string, role: string): string | null {
  const c = candOf(d, candId); if (!c) return null
  if (c.converted) return c.converted
  const job = jobOf(d, c.jobId)
  const team = job?.team ?? '플랫폼팀'
  const manager = TEAM_LEAD[team] ?? '김하린'
  const tpl = d.obTpls.find((t) => t.id === obTplFor(job?.title ?? '')) ?? d.obTpls[0]
  const jid = uid('jn')
  const checklist = tpl.items.map((it, i) => ({
    id: uid('ck'), task: it.task, kind: it.kind, status: (i === 0 ? '진행 중' : '대기') as '진행 중' | '대기' | '완료',
    request: addDays(startDate, Math.min(it.offset, 0) - 5).slice(5).replace('-', '.'), due: addDays(startDate, Math.max(it.offset, 3)).slice(5).replace('-', '.'),
    owner: it.owner === '입사자' ? c.name : it.owner,
  }))
  const confirmed = c.evidence.filter((e) => e.confirmed)
  const j: Joiner = {
    id: jid, name: c.name, role, team, manager, buddy: TEAM_BUDDY[team] ?? '박다은', start: startDate, completed: false, candId: c.id, jobId: c.jobId, checklist,
    docs: Object.fromEntries(d.docSettings.filter((x) => x.required).map((x) => [x.name, false])), infoRequested: false, consent: true, tpl: tpl.name, generated: true,
    transferred: { evidence: confirmed.length, duties: job?.duties.length ?? 0, comments: c.evals.length },
  }
  d.joiners.unshift(j)
  d.tasks.push(...genFirstTasks(d, j))
  if (!d.members.some((m) => m.name === c.name)) {
    const m: Member = {
      name: c.name, role, team, group: job?.group ?? '', manager, email: `${c.email}`, joined: startDate, skills: job?.skills ?? [], langs: [['한국어', '원어민']], certs: [],
      comps: confirmed.slice(0, 4).map((e, i) => ({ name: e.tag, level: 3 + (i % 2), evidence: 1 })),
      timeline: [
        ...confirmed.map((e) => ({ id: uid('tl'), type: '채용 면접', date: TODAY, title: e.text, text: `${e.tag} 역량이 채용 과정에서 확인됐어요.`, source: e.source, cap: e.tag, by: `${d.role === 'HR 담당자' ? '김하린' : '담당자'} 확정`, confirmed: true })),
        { id: uid('tl'), type: '입사', date: startDate, title: `${team} 합류`, text: `${role}로 합류 예정이에요.`, source: '오퍼 레터', cap: '', by: '인사팀', confirmed: true },
      ],
      projects: [], career: [], evals: [], interest: '', motivation: [], strengths: '',
    }
    d.members.push(m)
  }
  c.converted = jid; c.status = 'ended'; c.result = '합격'; c.endReason = '후보자 최종 수락'; c.endDate = TODAY
  addActivity(c, '입사 확정', `구성원으로 초대했어요. (입사 ${mdw(startDate)})`)
  addRec(d, 'consent', c.name, '입사자 개인정보 수집', '동의 대기')
  d.feed.unshift({ id: uid('f'), text: `${c.name}님을 구성원으로 초대했어요. 온보딩·첫 업무가 자동 생성됐어요.`, at: nowStamp(), to: '입사자' })
  return jid
}
