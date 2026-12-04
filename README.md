# SEBU Frontend

## SEBU v2 로컬 통합

`codex/sebu-v2-integration`은 뉴스레터와 마이페이지·챗봇의 기능 브랜치를 모두 포함합니다. 같은 화면의 메뉴에서 연구실 탐색, 뉴스레터, AI 연구실 탐색과 마이페이지를 오갈 수 있습니다.

```powershell
npm.cmd run dev:local
```

`http://127.0.0.1:15173`에서 접속합니다. 백엔드는 `http://127.0.0.1:18080`으로 실행해야 합니다. 로그인 화면의 **로컬 테스트 계정으로 시작** 버튼으로 합성 QA 계정의 마이페이지와 챗봇을 확인합니다. 로컬 모드는 MSW 대신 실제 로컬 API를 사용합니다.

`npm.cmd exec -- vitest run`, `npm.cmd run build -- --mode ai-local`, `npm.cmd run build`로 회귀 검사와 두 빌드를 확인합니다. 상세 검증과 커밋 기록은 SEBU 브레인의 **SEBU 버전 2** 노트에서 관리합니다. 기존 `codex/ai-news`, `codex/mypage-lab-recommendation` 브랜치는 보존하며 원격 배포는 수행하지 않습니다.

## Vite 참고

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
