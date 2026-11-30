# TALENT FLOW — 채용부터 성장까지 (데모)

채용 → 분석 → 온보딩 → 업무 관리까지 하나의 역량 프로필로 이어지는 HR 서비스 프로토타입입니다.
서버 없이 브라우저에서만 동작하며, 모든 변경 사항은 `localStorage`에 저장됩니다.

## GitHub Pages 배포 (가장 간단한 방법)
1. 이 폴더 전체를 새 GitHub 저장소에 올립니다. (`index.html`이 저장소 루트에 있어야 해요)
2. 저장소 **Settings → Pages → Build and deployment**
   - Source: **Deploy from a branch**
   - Branch: `main` / folder: `/(root)` → Save
3. 1~2분 뒤 `https://<계정>.github.io/<저장소>/` 에서 확인합니다.

## 코드를 수정한 뒤 다시 만들기
```bash
cd source
npm install
npm run build          # source/dist/index.html (단일 파일) 생성
cp dist/index.html ../index.html
```
개발 서버: `npm run dev`

## 데모 사용 팁
- 기준일은 **2026-11-12(목)** 로 고정돼 있어요. 실제 날짜와 무관하게 같은 시나리오가 재현됩니다.
- 우측 상단 **역할 전환**으로 HR 담당자 / 채용 담당자 / 팀장 / 구성원 시점을 바꿀 수 있고, 메뉴·권한이 함께 바뀝니다.
- 같은 메뉴에서 **데모 초기화**를 누르면 처음 상태로 돌아갑니다. 데이터는 브라우저별로 저장돼요.
- 핵심 흐름: 신유나(지원자) → 오퍼 탭 → 구성원으로 초대 → 입사자 · 첫 업무 추천 · 프로필 타임라인 자동 생성.
- 설정 → 데이터에서 JSON 내보내기/가져오기가 가능합니다.
- 폰트(Pretendard)는 CDN에서 불러옵니다. 오프라인에서는 시스템 폰트로 보입니다.
