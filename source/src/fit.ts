import { aiQuestions, candScore, type Cand, type Job, type State } from './store'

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
