import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Toasts, toneOf } from './ui'

/* ───────────── 날짜 도우미 (데모 기준일 2026-11-12) ───────────── */
export const TODAY = '2026-11-12'
const DOW = ['일', '월', '화', '수', '목', '금', '토']
const pd = (iso: string) => new Date(iso + 'T00:00:00')
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const addDays = (s: string, n: number) => { const d = pd(s); d.setDate(d.getDate() + n); return iso(d) }
export const dow = (s: string) => DOW[pd(s).getDay()]
export const md = (s: string) => s.slice(5).replace('-', '.')
export const ymd = (s: string) => s.replaceAll('-', '.')
export const mdw = (s: string) => `${md(s)} (${dow(s)})`
export const weekStart = (s: string) => { const d = pd(s); const k = (d.getDay() + 6) % 7; return addDays(s, -k) }
export const diffDays = (a: string, b: string) => Math.round((pd(a).getTime() - pd(b).getTime()) / 86400000)
export const uid = (p = 'x') => p + Math.random().toString(36).slice(2, 8)
export const nowStamp = () => `${md(TODAY)} ${new Date().toTimeString().slice(0, 5)}`

/* ───────────── 타입 ───────────── */
export type Role = 'HR 담당자' | '채용 담당자' | '팀장' | '구성원'
export const ROLES: Role[] = ['HR 담당자', '채용 담당자', '팀장', '구성원']
export const ROLE_USER: Record<Role, string> = { 'HR 담당자': '김하린', '채용 담당자': '박다은', 팀장: '정하늘', 구성원: '최유진' }
export const STAGES = ['지원 접수', '서류 평가', '면접', '처우 협의', '최종 합격']
export const mapStage = (st: string) => /코딩|인터뷰|컬처핏/.test(st) ? '면접' : st
export const ROUNDS = ['코딩 테스트', '1차 면접', '2차 면접', '최종 면접']

export type JobStatus = '승인 대기' | '공고 준비' | '접수 중' | '접수 마감' | '종료'
export const JOB_STATUS: JobStatus[] = ['승인 대기', '공고 준비', '접수 중', '접수 마감', '종료']
export type Preset = '인턴형' | '신입형' | '경력형'
export const PRESETS: Record<Preset, { desc: string; weights: [string, number][] }> = {
  인턴형: { desc: '경력보다 학습 가능성과 과제 수행을 더 봅니다.', weights: [['학습 가능성', 40], ['과제·포트폴리오', 40], ['협업 태도', 20]] },
  신입형: { desc: '기본기와 성장 가능성을 균형 있게 봅니다.', weights: [['직무 기본기', 40], ['프로젝트 경험', 35], ['성장 가능성', 25]] },
  경력형: { desc: '실제 수행한 업무와 성과의 근거를 가장 크게 봅니다.', weights: [['수행 경험·성과', 50], ['문제 해결', 30], ['협업·리딩', 20]] },
}
export type JobHist = { at: string; text: string; by: string }
export type Job = {
  id: string; title: string; team: string; type: string; owner: string; location: string; deadline: string; public: boolean; favorite: boolean; open: boolean; duties: string[]; skills: string[]; intro: string; stages: string[]; group: string
  status: JobStatus; preset: Preset; period: string; need: string; months: number; internStart: string; headcount: number; reason: string; requestedBy: string; approvedBy: string
  posting: string; postingConfirmed: boolean; channels: string[]; link: string; startAt: string; history: JobHist[]
}
export const addMonths = (s: string, n: number) => { const d = new Date(s + 'T00:00:00'); const day = d.getDate(); d.setMonth(d.getMonth() + n); if (d.getDate() !== day) d.setDate(0); return iso(d) }
export const internPeriod = (j: { type: string; months: number; internStart: string }) => j.type === '인턴' && j.internStart ? `${ymd(j.internStart)} ~ ${ymd(addDays(addMonths(j.internStart, j.months), -1))} (${j.months}개월)` : ''
export const syncJob = (j: Job) => { j.public = j.status === '접수 중'; j.open = j.status !== '종료' }
export const addJobHist = (j: Job, text: string, by: string) => { j.history.unshift({ at: nowStamp(), text, by }) }
export type FileKind = '이력서' | '포트폴리오' | '자기소개서'
export type CandFile = { kind: FileKind; name: string }
export type Incoming = { id: string; name: string; email: string; jobId: string; source: string; files: CandFile[]; consent: boolean; receivedAt: string }
export type Source = { id: string; name: string; on: boolean; last: string; desc: string }
export type Rubric = { label: string; score: number; note: string }
export type Evaluation = { id: string; evaluator: string; role: string; verdict: '추천' | '보류' | '비추천'; score: number; comment: string; rubric: Rubric[]; stage: string; at: string }
export type Evidence = { id: string; tag: string; text: string; source: string; confirmed: boolean; picked: boolean }
export type Activity = { at: string; type: string; text: string }
export type Cand = {
  id: string; name: string; jobId: string; stage: string; status: 'active' | 'ended' | 'pool'; result?: string; endReason?: string; endDate?: string
  email: string; evaluators: string[]; evals: Evaluation[]; seedScore: number | null; evalDone: number; memo: number; appliedAt: string
  evidence: Evidence[]; guided: string; activity: Activity[]; resumeFile: string; answers: { q: string; a: string }[]; portfolio: string
  poolTags: string[]; recontact: string; poolNote: string; converted?: string; deleted?: boolean; sentFirstMail?: boolean; picks?: string[]
  files?: CandFile[]; source?: string; consent?: boolean; late?: boolean; dup?: boolean
}
export type Interview = { id: string; candId: string; stage: string; round?: string; date: string; time: string; dur: number; interviewers: string[]; location: string; done?: boolean; mailed?: boolean; meet?: string }
export type Offer = { id: string; candId: string; salary: number; startDate: string; level: string; probation: string; letter: string; approvals: { team: '대기' | '승인'; hr: '대기' | '승인' }; status: '작성' | '승인 대기' | '승인 완료' | '발송됨' | '열람' | '수락' | '거절' | '만료'; sentAt?: string; acceptedAt?: string }
export type TplItem = { id: string; name: string; desc: string; questions?: string[] }
export type EvalTemplate = { id: string; name: string; items: TplItem[]; used: boolean }
export type MailTpl = { id: string; name: string; subject: string; body: string }
export type MailRule = { id: string; from: string; to: string; tpl: string; delay: number; on: boolean }
export type Check = { id: string; task: string; kind: 'admin' | 'duty'; status: '대기' | '진행 중' | '완료'; request: string; due: string; owner: string }
export type Joiner = { id: string; name: string; role: string; team: string; manager: string; buddy: string; start: string; completed: boolean; candId?: string; jobId?: string; checklist: Check[]; docs: Record<string, boolean>; infoRequested: boolean; transferred?: { evidence: number; duties: number; comments: number }; consent: boolean; tpl: string; generated: boolean }
export type FirstTask = { id: string; joinerId: string; phase: '즉시 수행' | '지도하 수행' | '교육 후 수행'; title: string; period: string; evidence: string; source: string[]; gap: string; support: string[]; state: '제안' | '확정' | '제외'; low?: boolean; duty?: string; dutyKind?: 'full' | 'partial'; manual?: boolean }
export type ObTpl = { id: string; name: string; items: { task: string; kind: 'admin' | 'duty'; owner: string; offset: number }[] }
export type TL = { id: string; type: string; date: string; title: string; text: string; source: string; cap: string; by: string; confirmed: boolean }
export type Member = {
  name: string; role: string; team: string; group: string; manager: string; email: string; joined: string; sub?: string
  skills: string[]; langs: [string, string][]; certs: { name: string; sub: string }[]; comps: { name: string; level: number; evidence: number }[]
  timeline: TL[]; projects: { id: string; name: string; period: string; role: string; result: string; file: string }[]
  career: { company: string; title: string; period: string; note: string }[]; evals: { period: string; comp: string; perf: string; overall: string; comment: string }[]
  interest: string; motivation: string[]; strengths: string
}
export type Goal = { id: string; parent: string | null; level: 'objective' | 'kr' | 'child'; name: string; owner: string; cycle: string; end: string; progress: number; status: string; desc: string; files: string[]; approval: string[]; open: boolean; source?: string }
export type OneOnOne = {
  cycle: string; prev: string; next: string; cond: { p: string; o: string; w: string }; note: string; summary: null | { keywords: string[]; topics: { t: string; p: string }[] }
  memo: string; actions: { id: string; text: string; done: boolean }[]; checkin: number | null; checkMsg: string; checkSent: boolean; fb: number | null; fbMsg: string; fbSent: boolean
}
export type LeaveType = '연차' | '반차' | '재택' | '외근' | '교육'
export type Leave = { id: string; name: string; type: LeaveType; from: string; to: string; status: '신청' | '승인' | '반려'; note: string }
export type Meeting = { id: string; title: string; date: string; time: string; dur: number; repeat: '없음' | '매일' | '매주' | '매월'; days: string[]; attendees: string[]; notes: string; recording: boolean; summary: null | { text: string; actions: { id: string; text: string; owner: string; due: string; state: '제안' | 'todo' | 'goal' }[] }; next?: { date: string; time: string; note: string; confirmed: boolean }; unscheduled?: boolean }
export type Todo = { id: string; group: '긴급' | '높음' | '보통'; title: string; source: string; time: string; kind: string; detail: string; quote: string; status: '제안' | '저장됨' | '완료'; target?: string }
export type OrgNode = { id: string; name: string; leader: string; headcount: number; rate: number; children: OrgNode[] }
export type OrgChange = { id: string; type: '팀 신설' | '구성원 이동' | '겸직'; parent: string; name: string; member: string; date: string; status: '예약' | '적용'; text: string }
export type Rec = { id: string; who: string; what: string; at: string; state: string }
export type Feed = { id: string; text: string; at: string; to?: string }
export type SiteCfg = { published: boolean; url: string; intro: string; copyIdx: number; copies: string[] }

export type State = {
  v: number; role: Role
  jobs: Job[]; cands: Cand[]; interviews: Interview[]; offers: Offer[]; templates: EvalTemplate[]; mailTpls: MailTpl[]; mailRules: MailRule[]; site: SiteCfg; inbox: Incoming[]; sources: Source[]
  joiners: Joiner[]; tasks: FirstTask[]; obTpls: ObTpl[]; docSettings: { name: string; required: boolean }[]
  members: Member[]; goals: Goal[]; oneOnOnes: Record<string, OneOnOne>; meetings: Meeting[]; todos: Todo[]
  org: OrgNode; orgChanges: OrgChange[]; perms: boolean[][]
  rec: { consent: Rec[]; view: Rec[]; del: Rec[]; ai: Rec[] }
  feed: Feed[]; feedRead: number; snoozed: string[]; viewed: string[]
}

/* ───────────── 시드 데이터 ───────────── */
const FAMILY = (t: string) => /백엔드/.test(t) ? 'be' : /프론트|Product Engineer/.test(t) ? 'fe' : /디자이너/.test(t) ? 'de' : /세일즈|영업/.test(t) ? 'sa' : 'da'
const RUBRIC: Record<string, string[]> = { be: ['문제 해결', 'API 설계', '협업'], fe: ['문제 해결', '사용자 경험', '협업'], de: ['문제 정의', '시각 완성도', '협업'], sa: ['고객 이해', '협상력', '관계 형성'], da: ['분석 설계', '데이터 해석', '협업'] }
const RESUME: Record<string, string[]> = {
  be: ['6년간 결제 및 커머스 도메인에서 확장 가능한 백엔드 시스템을 설계하고 운영했습니다.', '피크 트래픽 구간을 분리하고 큐 기반 비동기 처리로 응답 시간을 42% 개선했습니다.', '주문 API의 장애 격리 구조를 설계하고 관측 가능성을 높였습니다.', 'Kotlin · Spring Boot · Kafka · PostgreSQL · AWS'],
  fe: ['5년간 B2B SaaS 제품의 웹 프런트엔드를 개발하고 디자인 시스템을 운영했습니다.', '렌더링 병목을 분석해 초기 로딩 시간을 38% 단축했습니다.', '디자이너와 함께 컴포넌트 설계 원칙을 정의하고 팀에 확산했습니다.', 'TypeScript · React · Next.js · Storybook'],
  de: ['5년간 프로덕트 디자이너로 가입 퍼널과 온보딩 경험을 개선했습니다.', '사용자 인터뷰와 정량 지표를 연결해 개선 우선순위를 제안했습니다.', '일관된 인터페이스 원칙을 정의하고 디자인 시스템을 확산했습니다.', 'Figma · Amplitude · 사용자 리서치'],
  sa: ['4년간 B2B 세일즈에서 엔터프라이즈 고객의 계약을 이끌었습니다.', '여러 이해관계자의 의사결정 구조를 파악해 제안 전환율을 12% 개선했습니다.', '고객 온보딩 가이드를 만들어 초기 활성화를 높였습니다.', 'Salesforce · HubSpot · 협상'],
  da: ['4년간 제품 데이터를 분석해 성장 지표 개선 과제를 도출했습니다.', 'A/B 테스트 설계와 결과 해석 프로세스를 정착시켰습니다.', '의사결정자가 이해할 수 있는 대시보드를 설계했습니다.', 'SQL · Python · Amplitude · Looker'],
}
const CAP_KEYS: Record<string, string[][]> = {
  be: [['문제 구조화', '병목 지점을 단계적으로 분리해 설명함'], ['API 설계', '장애 격리와 정합성을 함께 고려함'], ['협업', '']],
  fe: [['문제 구조화', '성능 병목의 원인을 가설로 나눠 검증함'], ['사용자 경험', '사용자 흐름을 기준으로 설계 결정을 설명함'], ['협업', '']],
  de: [['문제 정의', '복잡한 사용자 흐름을 빠르게 구조화함'], ['데이터 활용', '정량 지표와 인터뷰를 연결해 우선순위를 제안함'], ['협업', '']],
  sa: [['고객 문제 발견', '이해관계자 구조를 구분해 핵심 과제를 설명함'], ['협상', '조건 충돌 상황에서 합의 방안을 제시함'], ['협업', '']],
  da: [['분석 설계', '가설과 지표를 연결해 분석 계획을 설명함'], ['데이터 해석', '결과의 한계와 의사결정 영향을 구분함'], ['협업', '']],
}
export const familyOf = FAMILY
export const rubricLabels = (jobTitle: string) => RUBRIC[FAMILY(jobTitle)]
export const resumeLines = (jobTitle: string) => RESUME[FAMILY(jobTitle)]
const EVALR = [['이준호', '플랫폼팀 리드'], ['정하늘', '그로스팀 리드'], ['한민재', '영업1팀 리드'], ['박다은', '피플팀'], ['강도윤', 'Product Group 리더']]

const mkEval = (i: number, stage: string, job: string, score: number, d = '2026-11-10'): Evaluation => {
  const [name, role] = EVALR[i % EVALR.length]
  const labels = RUBRIC[FAMILY(job)]
  const verdict = score >= 4 ? '추천' : score >= 3.5 ? '보류' : '비추천'
  return {
    id: uid('ev'), evaluator: name, role, verdict, score, stage, at: d,
    comment: score >= 4 ? '문제 상황을 구조화하고 선택한 기술의 트레이드오프를 명확히 설명했습니다.' : '기본기는 충분하지만 협업 상황에 대한 답변은 추가 확인이 필요합니다.',
    rubric: labels.map((l, k) => ({ label: l, score: Math.max(1, Math.min(5, Math.round(score + (k === 2 ? -0.8 : k === 0 ? 0.6 : 0)))), note: k === 0 ? '복잡한 문제를 단계별로 구조화합니다.' : k === 1 ? '의사결정 근거를 명확히 설명합니다.' : '갈등 조율 사례는 추가 확인이 필요합니다.' })),
  }
}
const mkCand = (id: string, name: string, jobId: string, stageIn: string, score: number | null, done: number, total: number, extra: Partial<Cand> = {}): Cand => {
  const stage = mapStage(stageIn)
  const job = SEED_JOBS.find((j) => j.id === jobId)!
  const ev = Array.from({ length: done }, (_, i) => mkEval(i, stage, job.title, Math.round(((score ?? 4) + (i % 2 ? -0.2 : 0.2)) * 10) / 10))
  return {
    id, name, jobId, stage, status: 'active', email: `${id.replace('c-', '')}@email.com`, evaluators: EVALR.slice(0, total).map((e) => e[0]), evals: ev, seedScore: score, evalDone: done, memo: Math.floor(done * 1.5), appliedAt: '2026-11-02',
    evidence: [], guided: job.duties[0], activity: [{ at: '2026-11-02 09:18', type: '지원', text: `${job.title} 공고에 지원했어요.` }],
    resumeFile: `${name}_이력서.pdf`, answers: [{ q: '지원 동기가 무엇인가요?', a: '제품의 성장 단계에서 기술과 고객 경험을 함께 개선하는 역할에 매력을 느꼈습니다.' }, { q: '가장 어려웠던 문제는?', a: '트래픽 급증 상황에서 데이터 정합성과 응답 성능을 함께 지킨 경험입니다.' }],
    portfolio: 'https://example.com', poolTags: [], recontact: '', poolNote: '', ...extra,
  }
}

const DUTIES: Record<string, string[]> = {
  be: ['대용량 트래픽을 고려한 API 설계 및 개발', '결제 시스템 안정성과 관측 가능성 개선', '제품·디자인 팀과 함께 기술 요구사항 구체화', '코드 리뷰와 기술 문서화를 통한 팀 생산성 향상'],
  fe: ['제품 화면의 성능과 접근성 개선', '디자인 시스템 컴포넌트 개발', '백엔드와 API 계약 협의', '프런트엔드 테스트 자동화'],
  de: ['가입 전환 퍼널 UX 개선', '데이터 기반 제품 실험 설계', '디자인 시스템 운영', '사용자 리서치 주도', '주니어 디자이너 멘토링'],
  sa: ['엔터프라이즈 신규 고객 발굴', '제안·협상 및 계약 체결', '고객 온보딩 가이드 개선'],
  da: ['제품 성장 지표 분석', '실험 설계와 결과 해석', '의사결정용 대시보드 구축'],
}
const mkJob = (id: string, title: string, team: string, group: string, owner: string, pub: boolean, fav: boolean, x: Partial<Job> = {}): Job => {
  const type = x.type ?? '정규직'
  const j: Job = {
    id, title, team, group, type, owner, location: '서울 · 하이브리드', deadline: '2026-12-20', public: pub, favorite: fav, open: true, duties: DUTIES[FAMILY(title)], skills: RUBRIC[FAMILY(title)].slice(0, 2),
    intro: `${team}은 안정적이고 확장 가능한 제품 기반을 만들어 고객과 동료의 성장을 돕습니다.`, stages: [...STAGES],
    status: '접수 중', preset: type === '인턴' ? '인턴형' : '경력형', period: '', need: DUTIES[FAMILY(title)][0], months: 2, internStart: '', headcount: 1, reason: '충원', requestedBy: owner, approvedBy: '정하늘',
    posting: `${title}_공고.png`, postingConfirmed: true, channels: ['자사 홈페이지 채용', '채용 사이트'], link: `https://careers.our-team.example/jobs/${id}`, startAt: '2026-10-26',
    history: [{ at: '10.20 10:00', text: '채용 요청을 승인했어요.', by: '정하늘' }, { at: '10.26 09:30', text: '외부 채널 게시를 확인하고 접수를 시작했어요.', by: owner }], ...x,
  }
  syncJob(j); return j
}
const SEED_JOBS: Job[] = [
  mkJob('j-be', '백엔드 엔지니어', '플랫폼팀', '엔지니어링', '김하린', true, true),
  mkJob('j-pe', 'Product Engineer', '플랫폼팀', '엔지니어링', '박다은', true, false),
  mkJob('j-de', '프로덕트 디자이너', '그로스팀', '디자인', '박다은', true, false),
  mkJob('j-sa', 'B2B 세일즈 매니저', '영업1팀', '세일즈', '한민재', false, false, { status: '공고 준비', posting: '', postingConfirmed: false, channels: [], link: '', history: [{ at: '11.10 14:20', text: '채용 요청을 승인했어요.', by: '정하늘' }] }),
  mkJob('j-fe', '프론트엔드 엔지니어', '플랫폼팀', '엔지니어링', '김하린', true, false),
  mkJob('j-da', '데이터 분석가', '플랫폼팀', '데이터', '김하린', true, false, { status: '접수 마감', deadline: '2026-11-05', history: [{ at: '11.06 00:00', text: '마감일이 지나 접수를 자동으로 마감했어요.', by: '시스템' }, { at: '10.26 09:30', text: '외부 채널 게시를 확인하고 접수를 시작했어요.', by: '김하린' }, { at: '10.20 10:00', text: '채용 요청을 승인했어요.', by: '정하늘' }] }),
  mkJob('j-in', '프로덕트 디자이너 인턴', '그로스팀', '디자인', '박다은', true, false, { type: '인턴', deadline: '2026-12-06', months: 2, internStart: '2027-01-04', need: '그로스팀 화면 디자인과 사용자 리서치 보조', headcount: 2, reason: '겨울 인턴십 · 정규 전환 검토', startAt: '2026-11-09', history: [{ at: '11.09 09:10', text: '외부 채널 게시를 확인하고 접수를 시작했어요.', by: '박다은' }, { at: '11.04 16:00', text: '채용 요청을 승인했어요.', by: '정하늘' }] }),
  mkJob('j-ds', '데이터 엔지니어', '플랫폼팀', '데이터', '김하린', false, false, { status: '승인 대기', posting: '', postingConfirmed: false, channels: [], link: '', startAt: '', approvedBy: '', headcount: 1, reason: '데이터 파이프라인 확장', history: [{ at: '11.11 17:40', text: '채용 요청을 제출했어요.', by: '김하린' }] }),
]

const NEW_APPLICANTS = ['서하은', '정민규', '윤채아', '강태오', '조예린', '송유진', '배도현']
export const SEED_INBOX: Incoming[] = [
  { id: 'in1', name: '한소율', email: 'hansoyul@email.com', jobId: 'j-in', source: '자사 홈페이지 채용', files: [{ kind: '이력서', name: '한소율_이력서.pdf' }, { kind: '포트폴리오', name: '한소율_포트폴리오.pdf' }, { kind: '자기소개서', name: '한소율_자기소개서.pdf' }], consent: true, receivedAt: '2026-11-12 08:40' },
  { id: 'in2', name: '임도윤', email: 'imdoyun@email.com', jobId: 'j-in', source: '자사 홈페이지 채용', files: [{ kind: '이력서', name: '임도윤_이력서.pdf' }, { kind: '포트폴리오', name: '임도윤_포트폴리오.pdf' }], consent: true, receivedAt: '2026-11-12 09:05' },
  { id: 'in3', name: '오지안', email: 'ojian@email.com', jobId: 'j-de', source: '채용 사이트', files: [{ kind: '이력서', name: '오지안_이력서.pdf' }, { kind: '포트폴리오', name: '오지안_포트폴리오.pdf' }, { kind: '자기소개서', name: '오지안_자기소개서.pdf' }], consent: true, receivedAt: '2026-11-12 09:22' },
  { id: 'in4', name: '김서윤', email: 'seoyun.kim@email.com', jobId: 'j-be', source: '채용 사이트', files: [{ kind: '이력서', name: '김서윤_이력서_최신.pdf' }], consent: true, receivedAt: '2026-11-12 07:58' },
  { id: 'in5', name: '백승호', email: 'baekseungho@email.com', jobId: 'j-da', source: '자사 홈페이지 채용', files: [{ kind: '이력서', name: '백승호_이력서.pdf' }, { kind: '자기소개서', name: '백승호_자기소개서.pdf' }], consent: true, receivedAt: '2026-11-12 08:12' },
  { id: 'in6', name: '문지후', email: 'moonjihoo@email.com', jobId: 'j-de', source: '채용 사이트', files: [{ kind: '이력서', name: '문지후_이력서.pdf' }, { kind: '포트폴리오', name: '문지후_포트폴리오.pdf' }], consent: false, receivedAt: '2026-11-12 09:40' },
]
export const SEED_SOURCES: Source[] = [
  { id: 'sr1', name: '자사 홈페이지 채용', on: true, last: '11.12 09:30', desc: '회사 채용 홈페이지에서 접수된 지원서를 가져옵니다.' },
  { id: 'sr2', name: '채용 사이트', on: true, last: '11.12 09:30', desc: '외부 채용 플랫폼의 지원서를 가져옵니다.' },
  { id: 'sr3', name: '파일 직접 업로드', on: true, last: '-', desc: '메일 등으로 받은 서류를 담당자가 직접 올립니다.' },
]
export const newApplicant = (i: number, jobId: string): Incoming => { const name = NEW_APPLICANTS[i % NEW_APPLICANTS.length]; return { id: uid('in'), name, email: `${name}${i}@email.com`, jobId, source: i % 2 ? '채용 사이트' : '자사 홈페이지 채용', files: [{ kind: '이력서', name: `${name}_이력서.pdf` }, { kind: '포트폴리오', name: `${name}_포트폴리오.pdf` }, { kind: '자기소개서', name: `${name}_자기소개서.pdf` }], consent: true, receivedAt: `${TODAY} ${new Date().toTimeString().slice(0, 5)}`} }

const capEvidence = (job: Job, c: Pick<Cand, 'evals'>): Evidence[] => {
  const keys = CAP_KEYS[FAMILY(job.title)]
  const src = c.evals[0] ? `${c.evals[0].evaluator} 평가 · ${keys[0][0]}` : '서류 평가'
  return keys.map(([tag, text], i) => ({ id: uid('e'), tag, text: text || '근거 없음 · 확인 필요', source: i === 0 ? src : c.evals[i % Math.max(1, c.evals.length)] ? `${c.evals[i % c.evals.length].evaluator} 평가` : '이력서', confirmed: false, picked: !!text }))
}

const SEED_CANDS = (): Cand[] => {
  const jb = (id: string) => SEED_JOBS.find((j) => j.id === id)!
  const list: Cand[] = [
    mkCand('c-ohjihun', '오지훈', 'j-be', '지원 접수', null, 0, 0, { memo: 1, evaluators: [] }),
    mkCand('c-baeksoyeon', '백소연', 'j-pe', '지원 접수', null, 0, 0, { evaluators: [], memo: 0 }),
    mkCand('c-kimtaeyun', '김태윤', 'j-be', '서류 평가', 4.1, 2, 3, { memo: 3 }),
    mkCand('c-jangyuna', '장유나', 'j-be', '서류 평가', null, 0, 0, { evaluators: [], memo: 2 }),
    mkCand('c-kwonminseok', '권민석', 'j-pe', '서류 평가', 4.4, 2, 2, { memo: 1 }),
    mkCand('c-yundohyun', '윤도현', 'j-be', '온라인 코딩 테스트', 4.0, 1, 1, { memo: 2 }),
    mkCand('c-leesubin', '이수빈', 'j-pe', '온라인 코딩 테스트', 3.6, 1, 1, { memo: 0 }),
    mkCand('c-kimseoyun', '김서윤', 'j-be', '테크 인터뷰', 4.2, 2, 3, { memo: 5, guided: '결제 시스템 고도화와 트래픽 증가에 대응하는 서버 구조 개선', email: 'seoyun.kim@email.com' }),
    mkCand('c-leedohyun', '이도현', 'j-fe', '피어 인터뷰', 3.9, 2, 3, { memo: 4 }),
    mkCand('c-moonchaewon', '문채원', 'j-pe', '피어 인터뷰', 4.5, 3, 3, { memo: 2 }),
    mkCand('c-choihayoon', '최하윤', 'j-de', '컬처핏', 4.0, 1, 2, { memo: 1 }),
    mkCand('c-handoyun', '한도윤', 'j-be', '처우 협의', 4.3, 5, 5, { memo: 7 }),
    mkCand('c-shinyuna', '신유나', 'j-de', '최종 합격', 4.6, 5, 5, { memo: 6, email: 'yuna.shin@email.com' }),
    mkCand('c-seojunho', '서준호', 'j-be', '최종 합격', 4.4, 5, 5, { memo: 3 }),
    mkCand('c-johaeun', '조하은', 'j-be', '최종 합격', 4.3, 5, 5, { status: 'ended', result: '합격', endReason: '후보자 최종 수락', endDate: '2026-11-08', memo: 4 }),
    mkCand('c-shinminjae', '신민재', 'j-pe', '서류 평가', 3.0, 2, 2, { status: 'ended', result: '불합격', endReason: '직무 역량 기준 미충족', endDate: '2026-11-06', memo: 1 }),
    mkCand('c-yunseojin', '윤서진', 'j-de', '처우 협의', 4.1, 4, 4, { status: 'ended', result: '지원 철회', endReason: '타사 오퍼 수락', endDate: '2026-11-03', memo: 2 }),
    mkCand('c-parkjimin', '박지민', 'j-de', '최종 합격', 4.6, 5, 5, { status: 'ended', result: '합격', endReason: '후보자 최종 수락', endDate: '2026-10-20', memo: 6, converted: 'jn-park', email: 'jimin.park@email.com' }),
    mkCand('c-jungyuri', '정유리', 'j-be', '최종 합격', 4.4, 4, 4, { status: 'pool', result: '불합격', endDate: '2026-08-10', poolTags: ['백엔드', '5년+'], recontact: '2027-01-10', poolNote: '시스템 설계와 문제 구조화 강점. 연봉 협의 불발.', memo: 4 }),
    mkCand('c-kanghyunsu', '강현수', 'j-pe', '피어 인터뷰', 4.0, 3, 3, { status: 'pool', result: '불합격', endDate: '2026-09-12', poolTags: ['Product', '3년+'], recontact: '2026-12-15', poolNote: '다음 분기 재연락 요청', memo: 2 }),
    mkCand('c-leechaerin', '이채린', 'j-de', '컬처핏', 4.2, 3, 3, { status: 'pool', result: '불합격', endDate: '2026-07-20', poolTags: ['디자인', 'B2B'], recontact: '2027-02-01', poolNote: 'B2B 경험 풍부', memo: 5 }),
  ]
  list.forEach((c) => {
    c.evidence = capEvidence(jb(c.jobId), c)
    if (c.stage === '최종 합격' || c.converted) c.evidence.forEach((e) => { e.confirmed = e.picked })
    c.activity.unshift(...c.evals.map((e) => ({ at: `${e.at} 10:24`, type: '평가 제출', text: `${e.evaluator}님이 ${e.stage} 평가를 제출했어요.` })))
  })
  return list
}

const SEED_INTERVIEWS: Interview[] = [
  { id: 'iv1', candId: 'c-yundohyun', stage: '면접', round: '1차 면접', date: '2026-11-10', time: '14:00', dur: 60, interviewers: ['이준호', '정하늘'], location: 'Google Meet', done: true },
  { id: 'iv2', candId: 'c-kimseoyun', stage: '면접', round: '1차 면접', date: '2026-11-12', time: '10:30', dur: 60, interviewers: ['이준호', '정하늘', '한민재'], location: 'Google Meet', done: true },
  { id: 'iv3', candId: 'c-leedohyun', stage: '면접', round: '2차 면접', date: '2026-11-12', time: '16:00', dur: 60, interviewers: ['이준호', '서지원'], location: '본사 8층 라운지' },
  { id: 'iv4', candId: 'c-kimtaeyun', stage: '서류 평가', date: '2026-11-13', time: '11:00', dur: 30, interviewers: ['박다은'], location: '온라인' },
  { id: 'iv5', candId: 'c-kimseoyun', stage: '면접', round: '2차 면접', date: '2026-11-13', time: '14:00', dur: 60, interviewers: ['정하늘', '이준호', '서지원'], location: 'Google Meet' },
  { id: 'iv6', candId: 'c-moonchaewon', stage: '면접', round: '최종 면접', date: '2026-11-16', time: '11:00', dur: 60, interviewers: ['김하린', '박다은'], location: '본사 7층 회의실' },
]

const SEED_OFFERS: Offer[] = [
  { id: 'of1', candId: 'c-shinyuna', salary: 72000000, startDate: '2026-12-01', level: 'Senior', probation: '3개월 적용', letter: '', approvals: { team: '승인', hr: '승인' }, status: '수락', sentAt: '2026-11-10 11:30', acceptedAt: '2026-11-12 09:14' },
  { id: 'of2', candId: 'c-seojunho', salary: 68000000, startDate: '2026-12-07', level: 'Senior', probation: '3개월 적용', letter: '', approvals: { team: '승인', hr: '승인' }, status: '열람', sentAt: '2026-11-11 15:00' },
]

const TPL_Q: Record<string, string[]> = {
  '문제 해결': ['가장 복잡했던 장애·문제를 어떻게 구조화해서 풀었는지 단계별로 설명해 주세요.', '해결한 뒤 재발을 막기 위해 무엇을 남겼나요?'],
  'API 설계': ['API 에러 규약과 버전 관리는 어떻게 했나요?', '확장성과 안정성이 충돌했을 때 무엇을 먼저 택했나요?'],
  '협업': ['의견이 갈렸을 때 합의를 만든 장면을 구체적으로 설명해 주세요.', '의사결정 근거를 팀에 어떻게 공유했나요?'],
  '문제 정의': ['사용자 문제를 정의한 과정과 그 근거(리서치·데이터)를 설명해 주세요.', '처음 정의한 문제가 틀렸다고 느꼈던 적이 있나요?'],
  '시각 완성도': ['디자인 원칙을 팀과 일관되게 지키기 위해 한 일은 무엇인가요?'],
  '투명한 커뮤니케이션': ['불리한 정보를 팀에 공유해야 했던 경험을 설명해 주세요.'],
  '목표 지향': ['목표를 수치로 정의하고 달성 여부를 확인한 사례를 알려주세요.'],
}
const SEED_TEMPLATES_RAW: EvalTemplate[] = [
  { id: 't1', name: 'Product Engineer', used: true, items: [{ id: 'a', name: '투명한 커뮤니케이션', desc: '정보와 맥락을 숨김없이 공유하고 명확하게 소통합니다.' }, { id: 'b', name: '높은 수준에 대한 집요함', desc: '더 나은 결과를 위해 기준을 높이고 끝까지 파고듭니다.' }, { id: 'c', name: '목표 지향', desc: '일의 목적과 측정 가능한 결과를 중심으로 실행합니다.' }, { id: 'd', name: '기술적 문제 해결', desc: '복잡한 문제를 구조화하고 적합한 기술로 해결합니다.' }] },
  { id: 't2', name: '백엔드 엔지니어', used: true, items: [{ id: 'a', name: '문제 해결', desc: '복잡한 문제를 구조화하고 해결책을 검증하는가?' }, { id: 'b', name: 'API 설계', desc: '확장성과 안정성을 고려해 API를 설계하는가?' }, { id: 'c', name: '협업', desc: '의사결정 근거를 투명하게 공유하는가?' }] },
  { id: 't3', name: '프로덕트 디자이너', used: false, items: [{ id: 'a', name: '문제 정의', desc: '사용자 문제를 구조화하고 정의하는가?' }, { id: 'b', name: '시각 완성도', desc: '일관된 인터페이스 원칙으로 설계하는가?' }, { id: 'c', name: '협업', desc: '개발·기획과 효과적으로 협업하는가?' }] },
  { id: 't4', name: 'B2B 세일즈', used: false, items: [{ id: 'a', name: '고객 이해', desc: '고객의 의사결정 구조를 파악하는가?' }, { id: 'b', name: '협상력', desc: '이해관계를 조율해 합의를 이끄는가?' }, { id: 'c', name: '관계 형성', desc: '신뢰를 바탕으로 장기 관계를 만드는가?' }] },
]
const SEED_TEMPLATES: EvalTemplate[] = SEED_TEMPLATES_RAW.map((t) => ({ ...t, items: t.items.map((it) => ({ ...it, questions: it.questions ?? TPL_Q[it.name] ?? [`${it.name}을(를) 보여줄 수 있는 대표 경험을 상황·행동·결과 순서로 설명해 주세요.`] })) }))

const SEED_MAIL_TPLS: MailTpl[] = [
  { id: 'm1', name: '면접 일정 안내', subject: '[flow] #후보자님, #전형단계 일정을 안내드립니다', body: '안녕하세요, #후보자님.\n#회사의 #채용공고에 지원해 주셔서 감사합니다.\n다음 #전형단계 일정을 조율하고자 합니다. 아래 링크에서 가능한 시간을 선택해 주세요.\n\n궁금한 점이 있다면 이 메일에 회신해 주세요.\n감사합니다.' },
  { id: 'm2', name: '불합격 안내', subject: '[flow] #채용공고 전형 결과 안내', body: '안녕하세요, #후보자님.\n#회사의 #채용공고에 관심을 가져 주셔서 감사합니다.\n아쉽게도 이번에는 함께하지 못하게 되었습니다. 소중한 시간 내주셔서 감사드립니다.' },
  { id: 'm4', name: '서류 평가 안내', subject: '[flow] #후보자님, 서류 평가가 시작되었습니다', body: '안녕하세요, #후보자님.\n#회사 #채용공고에 지원해 주셔서 감사합니다.\n지원서가 정상적으로 접수되어 서류 평가를 진행하고 있어요. 결과는 영업일 기준 5일 이내에 안내드릴게요.' },
  { id: 'm5', name: '처우 협의 안내', subject: '[flow] #후보자님, 처우 협의를 안내드립니다', body: '안녕하세요, #후보자님.\n#회사 #채용공고 전형에 함께하고 싶어 처우 협의를 시작하려고 해요.\n가능한 시간대를 회신해 주시면 담당자가 연락드릴게요.' },
  { id: 'm3', name: '합격 안내', subject: '[flow] #후보자님, 최종 합격을 축하드립니다', body: '안녕하세요, #후보자님.\n#회사 #채용공고 전형에 최종 합격하셨습니다. 곧 오퍼 레터를 보내드리겠습니다.' },
]
/** 전형 단계로 이동할 때 자동으로 나가는 안내 메일 */
export const STAGE_TPL: Record<string, string> = { '서류 평가': 'm4', 면접: 'm1', '처우 협의': 'm5', '최종 합격': 'm3' }
const SEED_MAIL_RULES: MailRule[] = [
  { id: 'r1', from: '서류 평가', to: '불합격', tpl: 'm2', delay: 24, on: true },
  { id: 'r2', from: '서류 평가', to: '면접', tpl: 'm1', delay: 0, on: true },
  { id: 'r3', from: '처우 협의', to: '최종 합격', tpl: 'm3', delay: 0, on: false },
]

const OB_TPLS: ObTpl[] = [
  { id: 'ot1', name: '기본', items: [{ task: '필수 서류 제출', kind: 'admin', owner: '입사자', offset: -5 }, { task: '업무 장비 수령', kind: 'admin', owner: '강민준', offset: 0 }, { task: '핵심 계정 권한 설정', kind: 'admin', owner: 'IT 지원', offset: 0 }, { task: '팀원과 커피챗', kind: 'admin', owner: '팀장', offset: 7 }] },
  { id: 'ot2', name: '엔지니어', items: [{ task: '필수 서류 제출', kind: 'admin', owner: '입사자', offset: -5 }, { task: '개발 환경 설정', kind: 'admin', owner: 'IT 지원', offset: 0 }, { task: '코드베이스 온보딩 세션', kind: 'duty', owner: '팀장', offset: 3 }, { task: '첫 PR 머지', kind: 'duty', owner: '입사자', offset: 14 }] },
  { id: 'ot3', name: '디자이너', items: [{ task: '필수 서류 제출', kind: 'admin', owner: '입사자', offset: -5 }, { task: '업무 장비 수령', kind: 'admin', owner: '강민준', offset: 0 }, { task: '디자인 도구 권한 설정', kind: 'admin', owner: 'IT 지원', offset: 0 }, { task: '가입 퍼널 UX 문제 정의', kind: 'duty', owner: '팀장', offset: 30 }, { task: '디자인 시스템 개선안 제안', kind: 'duty', owner: '팀장', offset: 60 }] },
  { id: 'ot4', name: '서포팅 그룹', items: [{ task: '필수 서류 제출', kind: 'admin', owner: '입사자', offset: -5 }, { task: '명함 신청', kind: 'admin', owner: '피플팀', offset: 0 }, { task: '업무 시스템 교육', kind: 'admin', owner: '팀장', offset: 5 }] },
]

const mkChecks = (tpl: ObTpl, start: string, owner: string, doneN: number): Check[] =>
  tpl.items.map((it, i) => ({ id: uid('ck'), task: it.task, kind: it.kind, status: i < doneN ? '완료' : i === doneN ? '진행 중' : '대기', request: md(addDays(start, Math.min(it.offset, 0) - 5)), due: md(addDays(start, Math.max(it.offset, 3))), owner: it.owner === '입사자' ? owner : it.owner }))

const DOCS = ['주민등록등본', '가족관계증명서', '건강보험 자격득실 확인서', '장애인 증명서', '국가유공자 증명서']

const SEED_JOINERS = (): Joiner[] => [
  { id: 'jn-park', name: '박지민', role: '프로덕트 디자이너', team: '그로스팀', manager: '정하늘', buddy: '이소담', start: '2026-10-30', completed: false, candId: 'c-parkjimin', jobId: 'j-de', checklist: mkChecks(OB_TPLS[2], '2026-10-30', '박지민', 2), docs: { 주민등록등본: true, 가족관계증명서: true, '건강보험 자격득실 확인서': false }, infoRequested: false, transferred: { evidence: 5, duties: 5, comments: 8 }, consent: true, tpl: '디자이너', generated: true },
  { id: 'jn-yun', name: '윤가은', role: '데이터 분석가', team: '플랫폼팀', manager: '이준호', buddy: '장예림', start: '2026-11-04', completed: false, jobId: 'j-da', checklist: mkChecks(OB_TPLS[0], '2026-11-04', '윤가은', 3), docs: { 주민등록등본: true, 가족관계증명서: true, '건강보험 자격득실 확인서': true }, infoRequested: true, consent: true, tpl: '기본', generated: false },
  { id: 'jn-jung', name: '정우진', role: '세일즈 매니저', team: '영업1팀', manager: '한민재', buddy: '최유진', start: '2026-11-10', completed: false, jobId: 'j-sa', checklist: mkChecks(OB_TPLS[0], '2026-11-10', '정우진', 1), docs: { 주민등록등본: true, 가족관계증명서: false, '건강보험 자격득실 확인서': false }, infoRequested: false, consent: true, tpl: '기본', generated: false },
  { id: 'jn-so', name: '이소담', role: '프로덕트 디자이너', team: '그로스팀', manager: '정하늘', buddy: '박지민', start: '2026-06-01', completed: true, jobId: 'j-de', checklist: mkChecks(OB_TPLS[2], '2026-06-01', '이소담', 9), docs: { 주민등록등본: true, 가족관계증명서: true, '건강보험 자격득실 확인서': true }, infoRequested: false, consent: true, tpl: '디자이너', generated: true },
]

const SEED_TASKS = (): FirstTask[] => {
  const t = (joinerId: string, phase: FirstTask['phase'], title: string, period: string, evidence: string, source: string[], gap: string, support: string[], state: FirstTask['state'], extra: Partial<FirstTask> = {}): FirstTask => ({ id: uid('ft'), joinerId, phase, title, period, evidence, source, gap, support, state, ...extra })
  return [
    t('jn-park', '즉시 수행', '가입 전환 퍼널의 사용자 이탈 원인 분석', '2주 · 11.16–11.27', '“복잡한 사용자 흐름을 빠르게 구조화하고 핵심 문제를 시각화하는 역량이 강점.”', ['포트폴리오 평가', '최종 면접'], '도메인 데이터와 기존 실험 맥락 이해', ['멘토 정하늘', 'Amplitude 권한', '기존 리서치 자료'], '확정', { duty: '가입 전환 퍼널 UX 개선', dutyKind: 'full' }),
    t('jn-park', '즉시 수행', '그로스팀 디자인 리뷰 참여', '4주 · 매주 목요일', '협업 과정의 피드백 수용성과 논리적인 의사소통이 확인됨.', ['컬처핏 인터뷰'], '팀의 의사결정 방식 익히기', ['디자인 원칙 문서'], '제안', { low: true }),
    t('jn-park', '지도하 수행', '가입 퍼널 개선안 설계 및 실험', '3주 · 12.01–12.18', '사용자 인터뷰와 정량 지표를 연결해 개선 우선순위를 제안한 경험이 있음.', ['포트폴리오 평가', '과제 평가'], '실험 설계와 결과 측정 경험 보완', ['데이터 분석 멘토', '실험 대시보드'], '확정', { duty: '데이터 기반 제품 실험 설계', dutyKind: 'full' }),
    t('jn-park', '지도하 수행', '디자인 시스템 컴포넌트 개선', '2주 · 12.14–12.24', '일관된 인터페이스 원칙을 정의하고 팀에 확산한 경험을 확인함.', ['경력 기술서', '직무 인터뷰'], '현재 시스템의 기술 제약 이해', ['프론트엔드 페어', 'Storybook 권한'], '제안', { duty: '디자인 시스템 운영', dutyKind: 'partial' }),
    t('jn-park', '교육 후 수행', '핵심 활성화 지표 개선 프로젝트 리드', '4주 · 01.04–01.29', '문제 정의부터 협업 조율, 결과 검증까지 프로젝트를 주도한 경험이 강점.', ['레퍼런스 체크', '최종 면접'], '조직 간 우선순위 조율', ['PM 코칭', '실험 예산 권한'], '제안'),
    t('jn-yun', '즉시 수행', '제품 핵심 지표 정의서 작성', '2주 · 11.18–11.30', '지표 설계와 데이터 해석 역량이 서류 평가에서 확인됨.', ['서류 평가'], '현재 데이터 구조 이해', ['데이터 카탈로그'], '제안'),
    t('jn-jung', '즉시 수행', '기존 고객 계정 인수인계 미팅', '2주 · 11.12–11.25', '고객 관계 형성 경험이 면접에서 확인됨.', ['직무 면접'], '제품 이해', ['세일즈 플레이북'], '제안', { low: true }),
  ]
}

const emptyMember = (name: string, role: string, team: string, group: string, manager: string, joined: string, over: Partial<Member> = {}): Member => ({
  name, role, team, group, manager, email: `${name === '최유진' ? 'yujin.choi' : name === '박지민' ? 'jimin.park' : name === '정하늘' ? 'haneul.jung' : name === '김하린' ? 'harin.kim' : `m${[...name].reduce((a, c) => a + c.charCodeAt(0), 0)}`}@flow.co`, joined,
  skills: [], langs: [['한국어', '원어민']], certs: [], comps: [], timeline: [{ id: uid('tl'), type: '입사', date: joined, title: `${team} 합류`, text: `${role}로 합류했어요.`, source: '인사 기록', cap: '', by: '인사팀', confirmed: true }], projects: [], career: [], evals: [], interest: '', motivation: [], strengths: '', ...over,
})
const SEED_MEMBERS = (): Member[] => [
  emptyMember('최유진', 'B2B 세일즈', '영업1팀', 'Business Group', '한민재', '2025-11-03', {
    sub: 'Growth TF', skills: ['Salesforce', 'HubSpot', 'SQL 기초', '고객 인터뷰'], langs: [['한국어', '원어민'], ['영어', '비즈니스'], ['일본어', '기초']], certs: [{ name: 'Salesforce Certified', sub: 'Administrator · 2025.06' }],
    comps: [{ name: '고객 문제 발견', level: 4, evidence: 8 }, { name: 'B2B 협상', level: 4, evidence: 6 }, { name: '관계 형성', level: 5, evidence: 11 }, { name: '데이터 기반 의사결정', level: 3, evidence: 4 }, { name: '고객 온보딩', level: 4, evidence: 7 }],
    interest: '고객 온보딩 경험 설계, 제품 활성화, 세일즈 프로세스 개선', motivation: ['고객 반응', '주도권', '명확한 목표'], strengths: '고객 맥락 파악 · 신뢰 관계 형성 · 실행력',
    timeline: [
      { id: 'tl1', type: '채용 면접', date: '2025-10-08', title: '복잡한 고객 상황에서 핵심 과제를 구조화함', text: '엔터프라이즈 고객의 여러 이해관계자를 구분하고 의사결정 구조를 명확히 설명했어요.', source: '최종 인터뷰 · 김하린', cap: '고객 문제 발견', by: '김하린 확정', confirmed: true },
      { id: 'tl2', type: '온보딩 첫 업무', date: '2025-11-24', title: '신규 고객 인터뷰 가이드 완성', text: '채용 때 확인한 고객 이해 역량을 바탕으로 첫 30일 업무를 완료했어요.', source: '첫 업무 결과 · 한민재', cap: '고객 온보딩', by: '한민재 확정', confirmed: true },
      { id: 'tl3', type: '프로젝트 결과', date: '2026-08-21', title: '첫 30일 내 고객 활성화율 18% 개선', text: '온보딩 가이드를 재설계하고 세일즈·CS 협업 프로세스를 정착시켰어요.', source: 'B2B 온보딩 개선 프로젝트', cap: '고객 온보딩', by: '한민재 확정', confirmed: true },
      { id: 'tl4', type: '원온원', date: '2026-10-24', title: '제품 활성화 업무에 관심을 밝힘', text: '고객이 제품을 처음 만나는 경험과 초기 성공을 만드는 업무를 더 맡고 싶다고 공유했어요.', source: '원온원 기록 · 정하늘', cap: '관심 업무', by: '최유진 확인', confirmed: true },
    ],
    projects: [{ id: 'p1', name: 'B2B 고객 온보딩 개선', period: '2026.06–08', role: '프로젝트 리드', result: '첫 30일 활성화율 18% 개선', file: '결과 보고서.pdf' }, { id: 'p2', name: '엔터프라이즈 세일즈 플레이북', period: '2026.01–03', role: '기여자', result: '제안→계약 전환율 12% 개선', file: '세일즈 플레이북.pdf' }],
    career: [{ company: 'flow', title: 'B2B 세일즈', period: '2025.11 –', note: '엔터프라이즈 신규 고객 담당' }, { company: '클라우드웍스', title: '세일즈 어소시에이트', period: '2022.03 – 2025.10', note: 'SaaS 인바운드 세일즈, 연 매출 목표 120% 달성' }],
    evals: [{ period: '2026 상반기', comp: 'A', perf: 'A', overall: 'Exceeds Expectations', comment: '고객 맥락 파악과 협업이 뛰어나며 온보딩 프로젝트를 성공적으로 이끌었어요.' }, { period: '2025 하반기', comp: 'B', perf: 'A', overall: 'Meets Expectations', comment: '입사 후 빠르게 적응하고 첫 업무를 기대 이상으로 완료했어요.' }],
  }),
  emptyMember('박지민', '프로덕트 디자이너', '그로스팀', 'Growth Group', '정하늘', '2026-10-30', {
    skills: ['Figma', 'Amplitude', '사용자 리서치'], comps: [{ name: '문제 정의', level: 4, evidence: 5 }, { name: '데이터 활용', level: 3, evidence: 3 }, { name: '협업', level: 4, evidence: 2 }],
    interest: '가입 퍼널 개선, 디자인 시스템 운영', motivation: ['성장 기회', '명확한 목표'], strengths: '문제 구조화 · 사용자 관점 · 시각화',
    timeline: [{ id: 'tl-p1', type: '채용 면접', date: '2026-10-12', title: '복잡한 사용자 흐름을 빠르게 구조화함', text: '문제 구조화와 사용자 관점이 강점이라는 평가가 확정됐어요.', source: '최종 면접 · 정하늘', cap: '문제 정의', by: '정하늘 확정', confirmed: true }],
    career: [{ company: '스텝업', title: '프로덕트 디자이너', period: '2021.04 – 2026.09', note: '가입·온보딩 퍼널 개선' }],
  }),
  emptyMember('정하늘', 'Group Lead', '그로스팀', 'Growth Group', '김태호', '2022-03-02', { comps: [{ name: '조직 운영', level: 5, evidence: 12 }, { name: '코칭', level: 4, evidence: 9 }], interest: '팀 성장 지표 설계', skills: ['OKR', '코칭'] }),
  emptyMember('이준호', '플랫폼팀 리드', '플랫폼팀', 'Product Group', '강도윤', '2021-08-16', { comps: [{ name: '시스템 설계', level: 5, evidence: 14 }, { name: '코드 리뷰', level: 4, evidence: 10 }], skills: ['Kotlin', 'Kafka', 'AWS'], interest: '플랫폼 안정성' }),
  emptyMember('한민재', '영업1팀 팀장', '영업1팀', 'Business Group', '김태호', '2020-05-11', { comps: [{ name: '세일즈 전략', level: 5, evidence: 15 }] }),
  emptyMember('김하린', 'HR 매니저', '피플팀', 'Business Group', '김태호', '2022-09-05', { comps: [{ name: '채용 설계', level: 4, evidence: 9 }] }),
  emptyMember('박다은', '채용 담당자', '피플팀', 'Business Group', '김하린', '2023-02-13'),
  emptyMember('강민준', 'HR 매니저', '피플팀', 'Business Group', '김하린', '2023-06-01'),
  emptyMember('서현우', '콘텐츠 마케터', 'Marketing Team', 'Growth Group', '오세진', '2024-03-04', { skills: ['고객 콘텐츠', '데이터 분석', 'SEO'], comps: [{ name: '고객 콘텐츠', level: 4, evidence: 6 }, { name: '데이터 분석', level: 3, evidence: 4 }], interest: '고객 교육 콘텐츠와 데이터 기반 개선 업무', motivation: ['학습', '고객 반응'], strengths: '글쓰기 · 데이터 해석' }),
  emptyMember('장예림', 'QA 엔지니어', '플랫폼팀', 'Product Group', '이준호', '2024-07-01', { comps: [{ name: '품질 전략', level: 4, evidence: 5 }] }),
  emptyMember('윤가은', '데이터 분석가', '플랫폼팀', 'Product Group', '이준호', '2026-11-04', { skills: ['SQL', 'Python'], comps: [{ name: '분석 설계', level: 4, evidence: 3 }] }),
  emptyMember('정우진', '세일즈 매니저', '영업1팀', 'Business Group', '한민재', '2026-11-10', { skills: ['협상'], comps: [{ name: '고객 관계', level: 3, evidence: 2 }] }),
  emptyMember('이소담', '프로덕트 디자이너', '그로스팀', 'Growth Group', '정하늘', '2026-06-01', { comps: [{ name: '시각 완성도', level: 4, evidence: 4 }] }),
  emptyMember('오세진', 'Marketing Team 리더', 'Marketing Team', 'Growth Group', '정하늘', '2022-01-10'),
  emptyMember('서지원', 'Platform Tribe 리더', 'Platform Tribe', 'Product Group', '강도윤', '2021-05-03'),
  emptyMember('강도윤', 'Product Group 리더', 'Product Group', 'Product Group', '김태호', '2020-02-03'),
  emptyMember('윤소희', 'Customer Success 리더', 'Customer Success', 'Business Group', '한민재', '2021-10-04'),
  emptyMember('김태호', 'CEO', '경영', 'flow', '-', '2019-01-02'),
]

const SEED_GOALS: Goal[] = [
  { id: 'g1', parent: null, level: 'objective', name: '신규 고객의 첫 가치 도달 시간을 절반으로 줄인다', owner: '그로스팀', cycle: '2026 상반기', end: '2026-06-30', progress: 65, status: '진행 중 · 좋음', desc: '고객이 제품의 핵심 가치를 더 빠르게 경험하도록 가입 이후 여정을 개선합니다.', files: ['2026_Growth_strategy.pdf'], approval: ['최유진 요청', '정하늘 승인', 'CEO 확인'], open: true },
  { id: 'g2', parent: 'g1', level: 'kr', name: '가입 7일 내 핵심 기능 사용률 42% 달성', owner: '그로스팀', cycle: '2026 상반기', end: '2026-03-31', progress: 72, status: '진행 중 · 좋음', desc: '가입 7일 안에 핵심 기능을 한 번 이상 사용한 고객 비율.', files: [], approval: ['정하늘 요청', '정하늘 승인', 'CEO 확인'], open: true },
  { id: 'g3', parent: 'g2', level: 'child', name: '온보딩 퍼널 이탈 구간 개선', owner: '박지민', cycle: 'Q1', end: '2026-02-28', progress: 58, status: '진행 중 · 어려움', desc: '가입 퍼널의 이탈이 큰 구간을 찾아 개선안을 실험합니다.', files: [], approval: ['박지민 요청', '정하늘 승인', 'CEO 확인'], open: true },
  { id: 'g4', parent: 'g2', level: 'child', name: '첫 프로젝트 생성 가이드 실험', owner: '최유진', cycle: 'Q1', end: '2026-03-15', progress: 40, status: '진행 중 · 위험', desc: '첫 프로젝트 생성 구간에 가이드를 넣고 전환을 측정합니다.', files: [], approval: ['최유진 요청', '정하늘 승인', 'CEO 확인'], open: true },
  { id: 'g5', parent: 'g1', level: 'kr', name: '활성화 고객 인터뷰 30건 완료', owner: 'Marketing Team', cycle: '2026 상반기', end: '2026-04-15', progress: 80, status: '진행 중 · 좋음', desc: '활성화된 고객 30명을 인터뷰해 가치 도달 요인을 정리합니다.', files: [], approval: ['오세진 요청', '정하늘 승인', 'CEO 확인'], open: true },
  { id: 'g6', parent: null, level: 'objective', name: '엔터프라이즈 세일즈 파이프라인을 두 배로 키운다', owner: '영업1팀', cycle: '2026 하반기', end: '2026-12-31', progress: 55, status: '진행 중 · 좋음', desc: '대형 고객 계약 파이프라인을 확대합니다.', files: [], approval: ['한민재 요청', '김태호 승인'], open: true },
  { id: 'g7', parent: 'g6', level: 'kr', name: '제안→계약 전환율 12% 개선', owner: '한민재', cycle: '2026 하반기', end: '2026-12-31', progress: 61, status: '진행 중 · 좋음', desc: '제안 단계 이후 전환율을 개선합니다.', files: [], approval: ['한민재 요청', '김태호 승인'], open: true },
]

const mkOne = (cycle: string, prev: string, next: string, over: Partial<OneOnOne> = {}): OneOnOne => ({ cycle, prev, next, cond: { p: 'good', o: 'good', w: 'good' }, note: '', summary: null, memo: '', actions: [], checkin: null, checkMsg: '', checkSent: false, fb: null, fbMsg: '', fbSent: false, ...over })
const SEED_ONE: Record<string, OneOnOne> = {
  최유진: mkOne('매주', '2026-11-05', '2026-11-12', { cond: { p: 'good', o: 'good', w: 'hard' }, note: '이번 주 업무와 컨디션에 대해 이야기합니다.\n• 신규 목표에 대한 기대와 걱정\n• 기존 고객 대응 업무 우선순위\n• 그로스팀 협업에서 필요한 지원', checkin: 1 }),
  박지민: mkOne('격주', '2026-10-29', '2026-11-19', { note: '' }),
  서현우: mkOne('매주', '2026-11-06', '2026-11-13'),
  장예림: mkOne('매주', '2026-11-05', '2026-11-13'),
  윤가은: mkOne('격주', '2026-10-29', '2026-11-19'),
}

const SEED_LEAVES: Leave[] = [
  { id: 'lv1', name: '이준호', type: '연차', from: '2026-11-16', to: '2026-11-17', status: '승인', note: '가족 행사' },
  { id: 'lv2', name: '정하늘', type: '재택', from: '2026-11-13', to: '2026-11-13', status: '승인', note: '' },
  { id: 'lv3', name: '한민재', type: '반차', from: '2026-11-18', to: '2026-11-18', status: '신청', note: '오전 병원 방문' },
  { id: 'lv4', name: '박다은', type: '교육', from: '2026-11-19', to: '2026-11-19', status: '승인', note: '채용 인터뷰 교육' },
  { id: 'lv5', name: '서지원', type: '연차', from: '2026-11-20', to: '2026-11-20', status: '신청', note: '' },
  { id: 'lv6', name: '김하린', type: '외근', from: '2026-11-17', to: '2026-11-17', status: '승인', note: '파트너사 미팅' },
  { id: 'lv7', name: '박지민', type: '재택', from: '2026-11-12', to: '2026-11-12', status: '승인', note: '' },
]
const SEED_MEETINGS: Meeting[] = [
  { id: 'mt1', title: '그로스팀 주간 회의', date: '2026-11-12', time: '10:00', dur: 60, repeat: '매주', days: ['목'], attendees: ['정하늘', '박지민', '서현우'], notes: '', recording: false, summary: null },
  { id: 'mt2', title: '최유진 원온원', date: '2026-11-12', time: '16:30', dur: 30, repeat: '매주', days: ['목'], attendees: ['최유진', '정하늘'], notes: '', recording: false, summary: null },
  { id: 'mt3', title: '채용 현황 점검', date: '2026-11-13', time: '15:00', dur: 30, repeat: '매주', days: ['금'], attendees: ['김하린', '박다은'], notes: '', recording: false, summary: null },
  { id: 'mt4', title: '플랫폼팀 스프린트 회고', date: '2026-11-09', time: '11:00', dur: 60, repeat: '격주' as never, days: ['월'], attendees: ['이준호', '장예림', '윤가은'], notes: '배포 자동화 이슈를 정리했습니다.\n장예림이 테스트 자동화 계획을 작성하기로 했습니다.', recording: true, summary: { text: '배포 자동화 이슈를 정리하고 테스트 자동화 계획을 공유했습니다.', actions: [{ id: 'a1', text: '테스트 자동화 계획 작성', owner: '장예림', due: '2026-11-20', state: 'todo' }] }, next: { date: '2026-11-23', time: '11:00', note: '모든 참여자 참석 가능', confirmed: true } },
  { id: 'mt5', title: '데이터 리뷰 (일정 미정)', date: '', time: '', dur: 60, repeat: '없음', days: [], attendees: ['윤가은', '정하늘'], notes: '', recording: false, summary: null, unscheduled: true },
]

const SEED_TODOS: Todo[] = [
  { id: 'td1', group: '긴급', title: '신규 고객 계약 할인 결재 승인', source: '미팅 기록', time: '오늘 11:00', kind: 'approval', detail: '오늘 오전 영업 미팅에서 요청된 할인 결재가 고객 계약 일정에 영향을 줄 수 있어 우선 확인을 제안해요.', quote: '“할인 조건을 오늘 중 확인해 주시면 고객과 최종 계약 일정을 확정하겠습니다.”', status: '제안', target: '최유진 · 영업1팀' },
  { id: 'td2', group: '긴급', title: '최유진에게 인터뷰 일정 확인 메시지', source: '메신저', time: '오늘 14:00', kind: 'message', detail: '고객 인터뷰 일정 회신이 24시간째 없어 확인 메시지를 제안해요.', quote: '“인터뷰 일정은 이번 주 안에 확정해 주세요.”', status: '제안', target: '#growth-team' },
  { id: 'td3', group: '높음', title: '가입 퍼널 실험 결과 리뷰', source: '문서', time: '1시간', kind: 'doc', detail: '관련 기록의 마감 시간과 현재 목표 우선순위를 고려해 오늘 처리할 일로 제안했어요.', quote: '“실험 결과 문서가 공유되었습니다.”', status: '제안' },
  { id: 'td4', group: '높음', title: '그로스팀 목표 진행률 업데이트', source: '목표', time: '30분', kind: 'goal', detail: '지난 업데이트 후 7일이 지나 진행률 갱신을 제안해요.', quote: '“진행률 업데이트가 필요합니다.”', status: '제안' },
  { id: 'td5', group: '보통', title: '다음 주 원온원 질문 준비', source: '원온원', time: '20분', kind: 'oneonone', detail: '다음 원온원 전에 질문을 준비하면 대화가 한결 쉬워져요.', quote: '“최근 담당 목표가 새로 생겼어요.”', status: '제안' },
]

const SEED_ORG: OrgNode = {
  id: 'o0', name: 'flow', leader: 'CEO 김태호', headcount: 148, rate: 71, children: [
    { id: 'o1', name: 'Product Group', leader: '강도윤', headcount: 52, rate: 72, children: [{ id: 'o11', name: 'Rocket Tribe', leader: '이준호', headcount: 18, rate: 76, children: [] }, { id: 'o12', name: 'Platform Tribe', leader: '서지원', headcount: 22, rate: 69, children: [] }] },
    { id: 'o2', name: 'Growth Group', leader: '정하늘', headcount: 31, rate: 68, children: [{ id: 'o21', name: 'Growth Team', leader: '정하늘', headcount: 14, rate: 74, children: [] }, { id: 'o22', name: 'Marketing Team', leader: '오세진', headcount: 12, rate: 63, children: [] }] },
    { id: 'o3', name: 'Business Group', leader: '한민재', headcount: 43, rate: 75, children: [{ id: 'o31', name: '영업1팀', leader: '한민재', headcount: 16, rate: 78, children: [] }, { id: 'o32', name: 'Customer Success', leader: '윤소희', headcount: 19, rate: 73, children: [] }] },
  ],
}
const SEED_ORG_CHANGES: OrgChange[] = [
  { id: 'oc1', type: '겸직', parent: '', name: '', member: '최유진', date: '2026-11-01', status: '적용', text: '영업1팀 → 영업1팀 · Growth TF' },
  { id: 'oc2', type: '팀 신설', parent: 'Product Group', name: 'Rocket Tribe', member: '', date: '2026-10-15', status: '적용', text: '플랫폼팀 일부 인원 18명 이동' },
  { id: 'oc3', type: '구성원 이동', parent: 'Growth Group', name: '', member: '박지민', date: '2026-09-01', status: '적용', text: 'Product Group → Growth Group' },
]

const PERMS = ['채용 근거 보기', 'AI 제안 확정', '원온원 메모 보기', '업무 배정', '구성원 평가 보기', '조직 설정 변경', '채용 요청 승인', '공고 마감·재오픈', '휴가 승인']
export const PERM_NAMES = PERMS
const SEED_PERMS = [[true, true, true, false], [true, true, true, false], [true, false, true, false], [true, false, true, false], [true, false, true, true], [true, false, false, false], [true, false, true, false], [true, true, false, false], [true, false, true, false]]

const SEED_REC = () => ({
  consent: [{ id: 'rc1', who: '박지민', what: '입사자 개인정보 수집', at: '2026-10-20 14:32', state: '동의 완료' }, { id: 'rc2', who: '김서윤', what: '지원자 채용 자료 보관', at: '2026-11-02 09:18', state: '동의 완료' }, { id: 'rc3', who: '최유진', what: '역량 프로필 활용', at: '2026-06-12 16:40', state: '동의 완료' }],
  view: [{ id: 'rv1', who: '김하린', what: '김서윤 · 최종 면접 평가', at: '2026-11-12 10:24', state: '상세 열람' }, { id: 'rv2', who: '정하늘', what: '박지민 · 채용 근거', at: '2026-11-12 09:51', state: '업무 배정' }, { id: 'rv3', who: '한민재', what: '최유진 · 역량 프로필', at: '2026-11-11 17:20', state: '업무 배정' }],
  del: [{ id: 'rd1', who: '이도현', what: '지원자 전체 데이터', at: '2026-11-10 13:05', state: '처리 중' }, { id: 'rd2', who: '문채원', what: '첨부 포트폴리오', at: '2026-11-08 10:42', state: '삭제 완료' }],
  ai: [{ id: 'ra1', who: '정하늘', what: '박지민 · 업무 배정', at: '2026-11-12 11:03', state: '확정' }, { id: 'ra2', who: '한민재', what: '최유진 · 담당자 추천', at: '2026-11-12 10:11', state: '확정' }, { id: 'ra3', who: '김하린', what: '김서윤 · 역량 근거', at: '2026-11-11 16:24', state: '수정 후 확정' }],
})

export const SEED_STATE = (): State => ({
  v: 8, role: 'HR 담당자', jobs: SEED_JOBS.map((j) => ({ ...j })), cands: SEED_CANDS(), interviews: SEED_INTERVIEWS, offers: SEED_OFFERS, templates: SEED_TEMPLATES, mailTpls: SEED_MAIL_TPLS, mailRules: SEED_MAIL_RULES,
  inbox: SEED_INBOX.map((x) => ({ ...x })), sources: SEED_SOURCES.map((x) => ({ ...x })),
  site: { published: true, url: 'our-team.careers', intro: '우리는 복잡한 업무를 더 단순하고 즐겁게 만드는 팀입니다.', copyIdx: 0, copies: ['좋은 동료와 함께, 일의 다음 장을 만듭니다.', '당신의 가능성이 팀의 성장이 되는 곳.', '더 나은 일의 방식을 함께 설계해요.'] },
  joiners: SEED_JOINERS(), tasks: SEED_TASKS(), obTpls: OB_TPLS, docSettings: DOCS.map((name, i) => ({ name, required: i < 3 })),
  members: SEED_MEMBERS(), goals: SEED_GOALS, oneOnOnes: SEED_ONE, meetings: SEED_MEETINGS, todos: SEED_TODOS, org: SEED_ORG, orgChanges: SEED_ORG_CHANGES, perms: SEED_PERMS.map((r) => [...r]),
  rec: SEED_REC(), feed: [
    { id: 'f1', text: '신유나님이 오퍼를 수락했어요. 구성원 초대를 진행해 주세요.', at: '2026-11-12 09:14', to: '지원자' },
    { id: 'f2', text: '이준호님이 김서윤님의 면접 평가를 제출했어요.', at: '2026-11-12 10:24', to: '지원자' },
    { id: 'f3', text: '정우진님의 첫 업무 계획 확정이 필요해요.', at: '2026-11-12 08:30', to: '업무 배정' },
  ], feedRead: 0, snoozed: [], viewed: [],
})

/* ───────────── 파생 값 도우미 ───────────── */
export const candScore = (c: Cand) => c.evals.length ? Math.round((c.evals.reduce((a, e) => a + e.score, 0) / c.evals.length) * 10) / 10 : c.seedScore
export const jobOf = (s: State, id: string) => s.jobs.find((j) => j.id === id)
export const candOf = (s: State, id: string) => s.cands.find((c) => c.id === id)
export const nextInterview = (s: State, c: Cand) => s.interviews.filter((i) => i.candId === c.id && !i.done && i.date >= TODAY).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0]
export const memberOf = (s: State, name: string) => s.members.find((m) => m.name === name)
export const joinerPhase = (j: Joiner) => j.completed ? '완료' : j.start > TODAY ? '입사 전' : '온보딩 중'
export const joinerProgress = (j: Joiner) => { const d = j.checklist.filter((c) => c.status === '완료').length; return [d, j.checklist.length] as const }
export const goalProgress = (goals: Goal[], g: Goal): number => { const kids = goals.filter((x) => x.parent === g.id); return kids.length ? Math.round(kids.reduce((a, k) => a + goalProgress(goals, k), 0) / kids.length) : g.progress }
export const healthOf = (status: string) => status.includes('위험') ? '위험' : status.includes('어려움') ? '어려움' : status.includes('완료') ? '완료' : '좋음'
export const activeGoalsOf = (s: State, name: string) => s.goals.filter((g) => g.owner === name && !g.status.startsWith('완료'))

/* 홈 · 확인할 일 파생 */
export type TaskKey = '평가자 지정' | '면접 일정 만들기' | '전형 단계 변경' | '업무 배정 미확정' | '원온원 미작성'
export const taskRows = (s: State, key: TaskKey): { id: string; name: string; meta: string; status: string; kind: 'cand' | 'joiner' | 'member' }[] => {
  const act = s.cands.filter((c) => c.status === 'active' && !s.snoozed.includes(key + c.id))
  const jt = (c: Cand) => jobOf(s, c.jobId)?.title ?? ''
  if (key === '평가자 지정') return act.filter((c) => c.stage !== '지원 접수' && c.stage !== '최종 합격' && c.evaluators.length === 0).map((c) => ({ id: c.id, name: c.name, meta: `${jt(c)} · ${c.stage}`, status: '평가자 미지정', kind: 'cand' as const }))
  if (key === '면접 일정 만들기') return act.filter((c) => c.stage === '면접' && !nextInterview(s, c) && !s.interviews.some((i) => i.candId === c.id && i.stage === c.stage)).map((c) => ({ id: c.id, name: c.name, meta: `${jt(c)} · ${c.stage}`, status: '일정 조율 중', kind: 'cand' as const }))
  if (key === '전형 단계 변경') return act.filter((c) => c.evalDone > 0 && c.evalDone >= c.evaluators.length && c.stage !== '최종 합격' && c.stage !== '처우 협의' && c.stage !== '지원 접수').map((c) => ({ id: c.id, name: c.name, meta: `${jt(c)} · ${c.stage}`, status: '평가 완료', kind: 'cand' as const }))
  if (key === '업무 배정 미확정') return s.joiners.filter((j) => !j.completed && !s.snoozed.includes(key + j.id)).filter((j) => { const t = s.tasks.filter((x) => x.joinerId === j.id && x.state !== '제외'); return t.length === 0 || t.some((x) => x.state === '제안') }).map((j) => ({ id: j.id, name: j.name, meta: `${j.team} · ${j.role}`, status: j.start > TODAY ? `입사 ${diffDays(j.start, TODAY)}일 전` : `입사 ${diffDays(TODAY, j.start)}일차`, kind: 'joiner' as const }))
  return Object.entries(s.oneOnOnes).filter(([n, o]) => !o.note.trim() && o.next <= TODAY && !s.snoozed.includes(key + n)).concat(Object.entries(s.oneOnOnes).filter(([n, o]) => o.note.trim() === '' && o.next > TODAY && diffDays(TODAY, o.prev) >= 7 && !s.snoozed.includes(key + n))).filter(([n], i, a) => a.findIndex((x) => x[0] === n) === i).map(([n, o]) => { const m = memberOf(s, n); return { id: n, name: n, meta: `${m?.team ?? ''} · ${m?.role ?? ''}`, status: `${diffDays(TODAY, o.prev)}일 경과`, kind: 'member' as const } })
}
export const TASK_KEYS: TaskKey[] = ['평가자 지정', '면접 일정 만들기', '전형 단계 변경', '업무 배정 미확정', '원온원 미작성']

/* ───────────── 라우팅(hash) ───────────── */
export type Route = { page: string; params: Record<string, string> }
const parseHash = (): Route => {
  const h = decodeURIComponent(window.location.hash.replace(/^#\/?/, ''))
  const [page, q] = h.split('?')
  const params: Record<string, string> = {}
  new URLSearchParams(q ?? '').forEach((v, k) => { params[k] = v })
  return { page: page || '홈', params }
}

/* ───────────── 컨텍스트 ───────────── */
type Ctx = {
  s: State; set: (fn: (d: State) => void) => void; toast: (t: string) => void; route: Route; go: (page: string, params?: Record<string, string>) => void
  reset: () => void; can: (feature: string) => boolean; user: string; log: (text: string, to?: string) => void
}
const AppCtx = createContext<Ctx>(null as unknown as Ctx)
export const useApp = () => useContext(AppCtx)
const KEY = 'flow-demo-v8'

export function Provider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(() => { try { const raw = localStorage.getItem(KEY); if (raw) { const p = JSON.parse(raw); if (p.v === 8) return p } } catch { /* ignore */ } return SEED_STATE() })
  const [route, setRoute] = useState<Route>(parseHash)
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([])
  const sRef = useRef(s); sRef.current = s
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } }, [s])
  useEffect(() => { const h = () => setRoute(parseHash()); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h) }, [])
  const set = useCallback((fn: (d: State) => void) => { const d = structuredClone(sRef.current); fn(d); sRef.current = d; setS(d) }, [])
  const toast = useCallback((text: string) => { const id = Date.now() + Math.random(); setToasts((t) => [...t, { id, text }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800) }, [])
  const go = useCallback((page: string, params: Record<string, string> = {}) => {
    const q = new URLSearchParams(params).toString()
    window.location.hash = '/' + encodeURIComponent(page) + (q ? '?' + q : '')
    window.scrollTo({ top: 0 })
  }, [])
  const reset = useCallback(() => { const d = SEED_STATE(); sRef.current = d; setS(d); go('홈'); toast('데모 데이터를 초기화했어요.') }, [go, toast])
  const log = useCallback((text: string, to?: string) => set((d) => { d.feed.unshift({ id: uid('f'), text, at: nowStamp(), to }) }), [set])
  const can = useCallback((feature: string) => { const i = PERMS.indexOf(feature); const r = ROLES.indexOf(s.role); return i < 0 ? true : !!s.perms[i][r] }, [s.perms, s.role])
  const value = useMemo(() => ({ s, set, toast, route, go, reset, can, user: ROLE_USER[s.role], log }), [s, set, toast, route, go, reset, can, log])
  return <AppCtx.Provider value={value}>{children}<Toasts items={toasts} /></AppCtx.Provider>
}

/* ───────────── 변경 도우미 (draft 직접 수정) ───────────── */
export const addRec = (d: State, kind: keyof State['rec'], who: string, what: string, state: string) => { d.rec[kind].unshift({ id: uid('r'), who, what, at: nowStamp(), state }) }
export const addActivity = (c: Cand, type: string, text: string) => { c.activity.unshift({ at: nowStamp(), type, text }) }
export { toneOf }

/* ───────────── "AI" 도우미 (규칙 기반, 오프라인) ───────────── */
export const aiJd = (title: string, team: string) => ({ intro: `${team}은 ${title} 포지션과 함께 안정적이고 확장 가능한 제품 기반을 만듭니다.`, duties: DUTIES[FAMILY(title)] ?? DUTIES.da, skills: RUBRIC[FAMILY(title)] ?? RUBRIC.da })

/* 외부에서 받은 지원서 → 지원자 프로필 (서류를 읽어 항목을 뽑는 과정은 시연용 규칙 기반) */
export const parseEvidence = (job: Job, c: { name: string; files: CandFile[] }): Evidence[] => {
  const keys = CAP_KEYS[FAMILY(job.title)]
  const has = (k: FileKind) => c.files.find((f) => f.kind === k)?.name
  const src = [has('포트폴리오') ?? has('이력서'), has('이력서'), has('자기소개서')]
  return keys.map(([tag, text], i) => {
    const file = src[i] ?? has('이력서') ?? '서류'
    const ok = !!text && !!file && (i !== 1 || !!has('포트폴리오'))
    return { id: uid('e'), tag, text: ok ? text : '', source: `${file} · p.${i + 1}`, confirmed: false, picked: ok }
  })
}
export const importIncoming = (d: State, inc: Incoming) => {
  const job = jobOf(d, inc.jobId)
  if (!job) return null
  const dup = d.cands.find((c) => !c.deleted && c.email.toLowerCase() === inc.email.toLowerCase() && c.jobId === inc.jobId)
  if (dup) { dup.files = inc.files; addActivity(dup, '지원', `${inc.source}에서 서류를 다시 받았어요. 기존 지원서에 합쳤어요.`); d.inbox = d.inbox.filter((x) => x.id !== inc.id); return dup }
  const late = job.status === '접수 마감' || job.status === '종료' || inc.receivedAt.slice(0, 10) > job.deadline
  const id = uid('c-')
  const name = inc.name
  const files = inc.files
  const cand: Cand = {
    id, name, jobId: job.id, stage: '지원 접수', status: 'active', email: inc.email, evaluators: [], evals: [], seedScore: null, evalDone: 0, memo: 0, appliedAt: TODAY,
    evidence: parseEvidence(job, { name, files }), guided: job.duties[0] ?? '', resumeFile: files.find((f) => f.kind === '이력서')?.name ?? `${name}_이력서.pdf`,
    activity: [{ at: nowStamp(), type: '지원', text: `${inc.source}에서 지원서를 가져왔어요. (${files.map((f) => f.kind).join(', ')})` }],
    answers: files.some((f) => f.kind === '자기소개서') ? [{ q: '지원 동기가 무엇인가요?', a: '(자기소개서 파일에서 추출) 제품과 팀의 성장에 기여할 수 있는 역할에 지원했습니다.' }] : [],
    portfolio: 'https://example.com', poolTags: [], recontact: '', poolNote: '', files, source: inc.source, consent: inc.consent, late,
  }
  d.cands.unshift(cand)
  d.inbox = d.inbox.filter((x) => x.id !== inc.id)
  d.feed.unshift({ id: uid('f'), text: `${name}님의 지원서를 가져왔어요. (${job.title} · ${inc.source})`, at: nowStamp(), to: '지원자' })
  return cand
}

export const genFirstTasks = (s: State, j: Joiner): FirstTask[] => {
  const job = j.jobId ? jobOf(s, j.jobId) : undefined
  const cand = j.candId ? candOf(s, j.candId) : undefined
  const duties = job?.duties?.length ? job.duties : ['팀 업무 이해와 첫 과제 수행']
  const ev = cand?.evidence.filter((e) => e.confirmed) ?? []
  const phases: FirstTask['phase'][] = ['즉시 수행', '즉시 수행', '지도하 수행', '지도하 수행', '교육 후 수행']
  const periods = ['2주 · 11.16–11.27', '4주 · 매주 목요일', '3주 · 12.01–12.18', '2주 · 12.14–12.24', '4주 · 01.04–01.29']
  return duties.slice(0, 5).map((duty, i) => {
    const hit = ev.filter((e) => [...e.tag].some((ch) => ch.trim() && duty.includes(ch)) && e.tag.length > 1).slice(0, 2)
    const pick = hit.length ? hit : ev.slice(i % Math.max(1, ev.length), (i % Math.max(1, ev.length)) + 1)
    return {
      id: uid('ft'), joinerId: j.id, phase: phases[i], title: duty, period: periods[i],
      evidence: pick.length ? `“${pick[0].text}”` : '확인된 근거가 부족해요. 면접 기록을 더 확인해 주세요.', source: pick.length ? [...new Set(pick.map((p) => p.source.split(' · ')[0]))] : ['채용 공고'],
      gap: i === 0 ? '도메인 데이터와 기존 맥락 이해' : '팀의 의사결정 방식 익히기', support: i === 0 ? [`멘토 ${j.manager}`, '관련 문서 접근 권한'] : ['담당 팀장 코칭'], state: '제안', low: pick.length < 2 && i > 0, duty, dutyKind: 'full',
    }
  })
}

export const summarizeNote = (text: string) => {
  const lines = text.split('\n').map((l) => l.replace(/^[•\-\s]+/, '').trim()).filter(Boolean)
  const stop = new Set(['이번', '대한', '있는', '하고', '해서', '그리고', '에서', '으로', '합니다', '입니다', '필요', '위해'])
  const freq: Record<string, number> = {}
  lines.join(' ').split(/[\s,.()]+/).forEach((w) => { const t = w.replace(/(을|를|은|는|이|가|에|의|와|과|도|로)$/, ''); if (t.length >= 2 && !stop.has(t)) freq[t] = (freq[t] ?? 0) + 1 })
  const keywords = Object.entries(freq).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 5).map((e) => e[0])
  const work = lines.filter((l) => /목표|업무|우선순위|일정|고객|프로젝트/.test(l))
  const grow = lines.filter((l) => /성장|관심|교육|커리어|지원|학습|역량/.test(l))
  const rest = lines.filter((l) => !work.includes(l) && !grow.includes(l))
  const topics = [{ t: '업무와 목표', p: work.join(' · ') }, { t: '성장과 관심', p: grow.join(' · ') }, { t: '기타 논의', p: rest.join(' · ') }].filter((x) => x.p)
  return { keywords, topics: topics.length ? topics : [{ t: '논의 내용', p: lines.join(' · ') || '기록된 내용이 없어요.' }] }
}

export const recommendAssignees = (s: State, task: string) => {
  const words = task.split(/[\s,·/]+/).filter((w) => w.length >= 2)
  const rows = s.members.filter((m) => !['CEO'].includes(m.role) && !/리더|Group Lead/.test(m.role) || m.name === '정하늘').map((m) => {
    const bag = [...m.skills, ...m.comps.map((c) => c.name), m.interest, m.strengths, ...m.timeline.map((t) => t.title + t.text)].join(' ')
    const hits = words.filter((w) => bag.includes(w) || bag.includes(w.slice(0, 2)))
    const goals = activeGoalsOf(s, m.name)
    const j = s.joiners.find((x) => x.name === m.name && !x.completed)
    const load = Math.min(95, 28 + goals.length * 14 + (j ? 18 : 0) + (m.name.length % 3) * 6)
    const conflicts = s.meetings.filter((mt) => mt.date === addDays(TODAY, 1) && mt.attendees.includes(m.name)).length
    const score = Math.min(98, 38 + hits.length * 9 + Math.min(16, m.comps.reduce((a, c) => a + c.level, 0)) + (100 - load) / 8 + (m.interest && words.some((w) => m.interest.includes(w)) ? 6 : 0))
    return { m, hits, goals, load, conflicts, score: Math.round(score) }
  }).sort((a, b) => b.score - a.score)
  return rows.slice(0, 3)
}

export const aiQuestions = (c: Cand, job: Job) => {
  const missing = c.evidence.filter((e) => !e.picked).map((e) => e.tag)
  const fam = FAMILY(job.title)
  const base: Record<string, string[]> = {
    be: ['트래픽 급증 상황에서 병목을 어떻게 찾았나요?', 'API 장애를 격리한 설계 기준을 설명해 주세요.', '정합성과 성능이 충돌할 때 무엇을 우선하나요?'],
    fe: ['렌더링 성능 문제를 어떻게 진단했나요?', '디자이너와 컴포넌트 원칙을 어떻게 합의했나요?', '접근성을 고려한 설계 사례가 있나요?'],
    de: ['가장 큰 개선을 만든 퍼널 분석 사례를 설명해 주세요.', '정성·정량 근거가 충돌할 때 어떻게 결정했나요?', '디자인 시스템을 확산한 방법은?'],
    sa: ['가장 어려웠던 계약 협상을 설명해 주세요.', '의사결정자를 파악한 방법은 무엇인가요?', '온보딩을 어떻게 설계했나요?'],
    da: ['가설을 어떻게 검증했나요?', '결과가 모호할 때 의사결정을 어떻게 도왔나요?', '대시보드를 설계한 기준은?'],
  }
  return [...base[fam], ...missing.map((m) => `${m}과 관련한 구체적인 사례가 있나요?`), '입사 후 가장 먼저 하고 싶은 일은 무엇인가요?'].slice(0, 5)
}

export const aiCopies = (intro: string) => {
  const core = intro.replace(/[.。]$/, '').slice(0, 24)
  return ['좋은 동료와 함께, 일의 다음 장을 만듭니다.', `${core}, 그 시작을 함께해요.`, '당신의 가능성이 팀의 성장이 되는 곳.', '더 나은 일의 방식을 함께 설계해요.', `${core.slice(0, 12)}… 함께 만들어갈 동료를 찾습니다.`]
}

export const download = (name: string, text: string) => {
  const b = new Blob([String.fromCharCode(0xfeff) + text], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 500)
}

/* ---------- 근무·일정 ---------- */
const mins = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
const hhmm = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
export type Block = { kind: '면접' | '미팅' | '휴가'; title: string; from: number; to: number }
export const blocksOf = (s: State, name: string, date: string, ignoreIv?: string): Block[] =>
  s.interviews.filter((i) => i.id !== ignoreIv && !i.done && i.date === date && i.interviewers.includes(name)).map((i) => ({ kind: '면접' as const, title: `${candOf(s, i.candId)?.name ?? ''} ${i.round ?? i.stage}`, from: mins(i.time), to: mins(i.time) + i.dur }))
/* 모든 면접관이 비어 있는 시간 후보 (평일 10~18시, 30분 단위) */
export const suggestSlots = (s: State, who: string[], dur: number, ignoreIv?: string, max = 4): { date: string; time: string }[] => {
  const out: { date: string; time: string }[] = []
  for (let d = 1; d <= 14 && out.length < max; d++) {
    const date = addDays(TODAY, d)
    const w = dow(date); if (w === '토' || w === '일') continue
    const busy = who.flatMap((n) => blocksOf(s, n, date, ignoreIv))
    for (let t = 10 * 60; t + dur <= 18 * 60 && out.length < max; t += 30) {
      if (t < 13 * 60 && t + dur > 12 * 60 + 0 && t >= 12 * 60) continue
      if (!busy.some((b) => b.from < t + dur && b.to > t)) { out.push({ date, time: hhmm(t) }); t += 90 }
    }
  }
  return out
}

export const fillVars = (st: State, c: Cand | undefined, t: string) => c ? t.replaceAll('#후보자', c.name).replaceAll('#회사', 'flow').replaceAll('#채용공고', st.jobs.find((j) => j.id === c.jobId)?.title ?? '').replaceAll('#전형단계', c.stage) : t
