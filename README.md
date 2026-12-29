# 옷장 캘린더

내 옷장을 정리하고, 계절별로 어울리는 상의와 하의 조합을 골라, 날짜마다 입을 옷을 계획하고 기록하는 웹앱입니다.

## 할 수 있는 것

- **옷장**: 상의, 하의, 아우터, 신발, 가방을 색과 입는 계절로 정리해요.
- **조합**: 계절이 맞는 상의와 하의가 자동으로 짝지어져요. 어울리는 조합은 고르고, 아닌 조합은 빼요.
- **캘린더**: 고른 조합을 날짜에 놓고, 아우터, 신발, 가방, 메모를 더하고, 실제로 입었는지 기록해요.
- **백업**: 모든 데이터는 브라우저 로컬 스토리지에만 있어요. JSON 파일로 내보내고 불러올 수 있어요.

## 개발

Node.js 22와 pnpm이 필요합니다.

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # 단위 테스트
pnpm typecheck
pnpm lint
pnpm build
```

## 구조

- `src/lib/wardrobe/`: 데이터 구조(`schema.ts`), 조합 계산(`pairs.ts`), 변경 규칙(`operations.ts`), 로컬 저장(`storage.ts`), 화면이 쓰는 상태(`store.ts`)
- `src/components/`: 화면별 컴포넌트. `ui/`는 shadcn(Base UI) 컴포넌트예요.

서버를 붙일 때는 `store.ts`의 `commit`과 `connect`를 바꾸면 됩니다. 조합 pool은 저장하지 않고 옷장에서 매번 계산합니다.
