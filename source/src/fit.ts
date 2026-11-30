import { aiQuestions, candScore, resumeLines, type Cand, type Job, type State } from './store'

export type Status = '확인됨' | '일부 확인' | '추가 확인 필요'
export type Cell = { status: Status; source: string; text: string }
export type Req = { skill: string; tag: '필수' | '우대' }
export type Fit = { cand: Cand; cells: Cell[]; rank: number; order: number; reasons: string[]; gaps: string[]; questions: string[]; confirmed: number; reqConfirmed: number; avg: number | null }

const bigrams = (s: string) => { const r: string[] = []; for (let i = 0; i < s.length - 1; i++) r.push(s.slice(i, i + 2)); return r }
const related = (a: string, b: string) => a === b || a.includes(b) || b.includes(a) || bigrams(a).some((g) => b.includes(g))

/* 공고의 평가 역량 → 필수/우대 (앞의 둘은 필수) */
export const reqsOf = (job: Job): Req[] => job.skills.map((skill, i) => ({ skill, tag: i < 2 ? '필수' : '우대' }))

export const cellOf = (c: Cand, skill: string): Cell => {
  const ev = c.evidence.find((e) => related(e.tag, skill))
  if (ev && ev.picked && ev.confirmed) return { status: '확인됨', source: ev.source, text: ev.text }
  if (ev && ev.picked) return { status: '일부 확인', source: ev.source, text: ev.text }
  const rub = c.evals.flatMap((e) => e.rubric.filter((r) => related(r.label, skill)).map((r) => ({ ...r, by: e.evaluator })))
  if (rub.length) {
    const avg = rub.reduce((a, r) => a + r.score, 0) / rub.length
    const note = rub[0].note
    if (avg >= 4) return { status: '확인됨', source: `${rub[0].by} 면접 평가`, text: note }
    if (avg >= 3) return { status: '일부 확인', source: `${rub[0].by} 면접 평가`, text: note }
  }
  return { status: '추가 확인 필요', source: '', text: ev && !ev.picked ? '서류에서 직접 근거를 찾지 못했어요.' : '아직 근거가 없어요.' }
}

const pts = (st: Status) => st === '확인됨' ? 1 : st === '일부 확인' ? 0.5 : 0

export const analyze = (s: State, job: Job, cands: Cand[]): { reqs: Req[]; fits: Fit[]; summary: string } => {
  const reqs = reqsOf(job)
  const rows = cands.map((c) => {
    const cells = reqs.map((r) => cellOf(c, r.skill))
    const avg = candScore(c)
    let score = cells.reduce((a, cell, i) => a + pts(cell.status) * (reqs[i].tag === '필수' ? 2 : 1), 0)
    if (job.preset === '인턴형' && c.files?.some((f) => f.kind === '포트폴리오')) score += 0.5
    if (job.preset !== '인턴형' && avg) score += (avg - 3) * 0.6
    return { c, cells, score, avg }
  }).sort((a, b) => b.score - a.score)
  const fits: Fit[] = rows.map((r, i) => {
    const reqIdx = reqs.map((q, k) => (q.tag === '필수' ? k : -1)).filter((k) => k >= 0)
    const reqConfirmed = reqIdx.filter((k) => r.cells[k].status === '확인됨').length
    const confirmed = r.cells.filter((x) => x.status === '확인됨').length
    const reasons: string[] = []
    const strong = reqs.filter((_, k) => r.cells[k].status === '확인됨').map((q) => q.skill)
    if (strong.length) reasons.push(`${strong.join(', ')} 역량이 근거와 함께 확인됐어요.`)
    if (r.avg) reasons.push(`면접·서류 평가 평균이 ${r.avg}점이에요.`)
    if (job.preset === '인턴형' && r.c.files?.some((f) => f.kind === '포트폴리오')) reasons.push('포트폴리오가 있어 학습 가능성과 과제 수행을 확인할 수 있어요.')
    if (!reasons.length) reasons.push('아직 확인된 근거가 적어요. 서류 평가로 근거를 먼저 쌓아 주세요.')
    const gaps = reqs.filter((_, k) => r.cells[k].status !== '확인됨').map((q, ) => `${q.skill} · ${r.cells[reqs.indexOf(q)].status}`)
    const missing = reqs.filter((_, k) => r.cells[k].status === '추가 확인 필요').map((q) => q.skill)
    const questions = aiQuestions(r.c, job).slice(0, missing.length ? 2 : 1).concat(missing.map((m) => `${m}을(를) 보여줄 수 있는 구체적인 경험을 설명해 주세요.`)).slice(0, 3)
    return { cand: r.c, cells: r.cells, rank: i + 1, order: i, reasons, gaps, questions, confirmed, reqConfirmed, avg: r.avg }
  })
  const top = fits[0]
  const reqCount = reqs.filter((q) => q.tag === '필수').length
  const summary = !top ? '' : fits.length === 1 ? `${top.cand.name}님의 근거를 ${job.title} 기준으로 정리했어요.` : `${job.title} 직무에는 ${top.cand.name}님을 먼저 검토하는 것이 좋아 보여요. 필수 역량 ${reqCount}개 중 ${top.reqConfirmed}개가 확인됐고, ${top.reasons[0]}`
  return { reqs, fits, summary }
}

/* 공고별 추천 순서 (진행 중인 지원자 기준) */
export const rankByJob = (s: State, jobId: string): Record<string, number> => {
  const job = s.jobs.find((j) => j.id === jobId)
  if (!job) return {}
  const cands = s.cands.filter((c) => !c.deleted && c.status === 'active' && c.jobId === jobId)
  const out: Record<string, number> = {}
  analyze(s, job, cands).fits.forEach((f) => { out[f.cand.id] = f.rank })
  return out
}

/* ---------- 지원자 상세: AI 서류 요약 · 면접 질문 ---------- */
export type DocKind = '이력서' | '포트폴리오' | '자기소개서'
export type Q = { q: string; intent: string }
export type Claim = { id: string; tag: string; claim: string; source: string; doc: DocKind; level: '높음' | '보통' | '낮음'; state: '확인됨' | '근거 있음' | '근거 없음'; reason: string; questions: Q[]; good: string[]; flags: string[] }
export type Deep = { headline: string; keywords: string[]; highlights: { text: string; source: string; doc: DocKind }[]; gaps: string[]; claims: Claim[]; answerQs: { from: string; quote: string; q: string }[] }
const PROBE: [RegExp, string, string][] = [
  [/API/, 'API 에러 규약과 버전 관리는 어떻게 했고, 하위 호환은 어떻게 지켰나요?', '실제 설계 경험의 깊이'],
  [/문제|해결/, '같은 문제가 다시 생기지 않도록 어떤 장치(모니터링·테스트·문서)를 남겼나요?', '재발 방지까지 책임졌는지'],
  [/설계|구조/, '그 설계를 선택하지 않은 대안은 무엇이었고, 왜 접었나요?', '의사결정 근거'],
  [/협업|소통|커뮤니케이션/, '의견이 갈렸을 때 합의를 만든 구체적인 장면을 설명해 주세요.', '협업 방식의 진위'],
  [/데이터|분석|지표/, '그 분석에서 가장 의심했던 지표는 무엇이고 어떻게 검증했나요?', '분석의 엄밀함'],
  [/고객|사용자|리서치/, '사용자가 말한 것과 실제로 원한 것이 달랐던 경험을 설명해 주세요.', '사용자 이해의 깊이'],
  [/성장|학습/, '최근 1년간 의도적으로 학습한 것과 업무에 적용한 결과를 알려주세요.', '학습 태도의 실제성'],
]
const doc = (src: string): DocKind => src.includes('포트폴리오') ? '포트폴리오' : src.includes('자기소개서') ? '자기소개서' : '이력서'
const short = (t: string, n = 38) => { const x = t.replace(/\s+/g, ' ').trim(); return x.length > n ? x.slice(0, n) + '…' : x }

export const deepAnalysis = (c: Cand, job: Job): Deep => {
  const lines = resumeLines(job.title)
  const claims: Claim[] = c.evidence.map((e) => {
    const raw = e.text?.trim() ?? ''
    const empty = !raw || /근거 없음/.test(raw)
    const claim = empty ? '' : raw
    const hasNum = /\d/.test(claim)
    let level: Claim['level'] = !e.picked ? '높음' : e.confirmed ? '낮음' : '보통'
    if (e.picked && !hasNum && level === '낮음') level = '보통'
    const state: Claim['state'] = !e.picked ? '근거 없음' : e.confirmed ? '확인됨' : '근거 있음'
    const reason = !e.picked ? '서류에서 직접 근거를 찾지 못했어요. 면접에서 반드시 확인해 주세요.' : e.confirmed ? '평가자가 근거를 확인했어요. 깊이만 가볍게 점검하면 돼요.' : hasNum ? '구체적인 수치가 있어요. 본인 기여분이 맞는지 확인해 보세요.' : '수치나 기간이 없어 얼마나 직접 했는지 알기 어려워요.'
    const probe = PROBE.find(([re]) => re.test(e.tag))
    const questions: Q[] = [
      empty ? { q: `${e.tag} 경험이 있다면 가장 대표적인 사례를 상황·본인 행동·결과 순서로 설명해 주세요.`, intent: '서류에 없는 역량의 실제 경험 확인' } : { q: `“${short(claim)}”라고 쓰셨는데, 이 일에서 본인이 직접 맡은 부분과 팀이 한 부분을 나눠서 설명해 주세요.`, intent: '본인 기여도 확인 (진위)' },
      { q: `${e.tag} 결과를 어떤 지표로 확인했고, 그 수치는 어떻게 측정했나요?`, intent: '수치·성과의 근거' },
      probe ? { q: probe[1], intent: probe[2] } : { q: `${e.tag}에서 가장 어려웠던 결정은 무엇이었고 다른 선택지는 무엇이었나요?`, intent: '의사결정 깊이' },
    ]
    return { id: e.id, tag: e.tag, claim, source: /이력서|포트폴리오|자기소개서/.test(e.source ?? '') ? e.source : '이력서', doc: doc(e.source || ''), level, state, reason, questions,
      good: ['본인 역할과 팀의 역할을 구분해서 설명해요', '수치·기간·도구가 서류와 답변에서 일치해요', '실패나 트레이드오프도 숨기지 않고 말해요'],
      flags: ['“저희가”로만 답하고 본인 기여가 불분명해요', '서류의 수치와 답변이 달라요', '도구·절차를 물으면 일반론으로만 답해요'] }
  }).sort((a, b) => ['높음', '보통', '낮음'].indexOf(a.level) - ['높음', '보통', '낮음'].indexOf(b.level))
  const gaps = claims.filter((x) => x.level === '높음').map((x) => `${x.tag}: 직접 근거 없음`)
  if (job.preset === '인턴형' && !c.files?.some((f) => f.kind === '포트폴리오')) gaps.push('포트폴리오가 없어요 · 과제 수행 경험을 직접 물어보세요')
  if (c.answers.length === 0) gaps.push('지원서 문항 답변이 없어요')
  const keywords = [...new Set([...c.evidence.filter((e) => e.picked).map((e) => e.tag), ...job.skills.slice(0, 2)])].slice(0, 6)
  const confirmed = claims.filter((x) => x.state !== '근거 없음').length
  return {
    headline: `${job.title} 요구 역량 ${claims.length}개 중 ${confirmed}개는 서류에서 근거가 보이고, ${claims.length - confirmed}개는 면접에서 확인이 필요해요.`,
    keywords,
    highlights: lines.slice(0, 3).map((t, i) => ({ text: t, source: i === 0 ? '이력서' : i === 1 ? '포트폴리오' : '자기소개서', doc: (i === 0 ? '이력서' : i === 1 ? '포트폴리오' : '자기소개서') as DocKind })),
    gaps, claims,
    answerQs: c.answers.slice(0, 3).map((a) => ({ from: a.q, quote: short(a.a, 44), q: `“${short(a.a, 44)}”라고 답하셨는데, 실제 사례 하나를 상황·본인 행동·결과 순서로 말씀해 주시겠어요?` })),
  }
}
export const _aq = aiQuestions
