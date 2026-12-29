# PR 1: 옷장 캘린더 MVP

[PR 1](https://github.com/sparklingwater226/otjang-calendar/pull/1)을 리뷰하면서 질문하고 배운 점을 정리한 문서입니다.

## 요약

- 데이터 규칙은 React와 무관한 순수 함수로 두고, 화면은 store 하나로만 데이터를 읽고 바꾼다.
- 조합 목록처럼 계산할 수 있는 값은 저장하지 않는다.
- 이 앱에는 Zustand가 Jotai보다 조금 더 맞다. 서로 의존하는 계산이 많아지면 다시 검토한다.
- `useSyncExternalStore`의 세 인자는 "언제 확인할지, 무엇을 읽을지, 서버와 첫 화면에서는 무엇을 쓸지"를 정한다.
- `getSnapshot`은 바뀐 게 없으면 같은 참조를 돌려줘야 한다. primitive면 저절로 지켜진다.
- Next.js 16.2부터 `localhost`가 아닌 주소로 개발 서버를 열려면 `allowedDevOrigins`가 필요하다.

## 구조와 설계

### 데이터가 바뀌는 흐름

1. 화면이 store의 함수를 부른다. 예: `placePair(날짜, 조합)`
2. `operations.ts`의 순수 함수가 새 데이터를 만든다.
3. store의 `commit`이 로컬 스토리지에 저장하고 상태를 바꾼다.
4. 그 데이터를 구독하는 화면이 다시 그려진다.

모든 변경이 `commit`을 지나므로, 서버를 붙일 때 주로 바꿀 곳은 `commit`(쓰기)과 `connect`(읽기)다.

### 저장하는 것과 계산하는 것

| 데이터 | 내용 |
|---|---|
| `items` | 옷의 종류, 이름, 색, 계절, 보관 여부 |
| `verdicts` | `상의id:하의id`마다 `staged`(고름) 또는 `culled`(뺌). 미정은 저장하지 않는다. |
| `days` | 날짜별 코디. 옷은 id로만 가리킨다. |

조합 목록은 `pairs.ts`가 옷장에서 계산한다. 그래서 옷을 추가하거나 계절을 바꾸면 조합도 바로 바뀐다.

코드를 읽는 순서: `schema.ts` → `pairs.ts` → `operations.ts` → `store.ts` → `calendar-screen.tsx`

## 상태 관리: Zustand와 Jotai

**질문: 이전 프로젝트에서는 Jotai를 썼는데, 무엇이 더 나을까?**

Zustand는 store 하나에서 필요한 부분을 골라 읽고, Jotai는 작은 atom을 조합한다.

| 기준 | 이 앱에서 나은 쪽 | 이유 |
|---|---|---|
| 여러 데이터를 한 번에 바꾸기 | Zustand | 옷을 지우면 조합 판단도 함께 바뀐다. |
| 저장과 백업 | Zustand | 모든 변경이 `commit` 한 곳을 지난다. |
| 계산된 값 | Jotai | 파생 atom이 의존 관계를 추적하고 결과를 공유한다. |
| 다시 그리기 최적화 | Jotai | 사용하는 atom 단위로 자동으로 된다. Zustand는 selector를 직접 써야 한다. |

**결정:** Zustand를 유지한다. 날씨나 추천처럼 서로 의존하는 계산이나 비동기 값이 많아지면 다시 검토한다.

**남은 개선점:** 캘린더, 옷장, 백업 화면은 `useWardrobe()`로 store 전체를 구독해서 무엇이 바뀌든 다시 그린다. 필요하면 selector로 좁힐 수 있다.

참고: [Jotai 공식 비교](https://jotai.org/docs/basics/comparison), [Zustand 공식 비교](https://zustand.docs.pmnd.rs/learn/getting-started/comparison)

## `useSyncExternalStore`

시계나 창 크기처럼 React 밖에서 바뀌는 값을 구독하는 hook이다. `useToday`와 `useMediaQuery`가 이것으로 만들어졌고, Zustand도 내부에서 쓴다.

```ts
useSyncExternalStore(
  subscribe,                    // 언제 다시 확인할지
  () => toDateKey(new Date()),  // 무엇을 읽을지
  () => "",                     // 서버와 첫 화면에서 쓸 값
);
```

### 세 인자의 역할

| 인자 | 처음 이해한 내용 | 다듬은 내용 |
|---|---|---|
| `subscribe` | 무슨 값을 구독하고 다시 읽을지 규칙을 정한다. | 값은 모르고 **언제** 확인할지만 정한다. 구독을 해제하는 정리 함수를 돌려줘야 한다. |
| `getSnapshot` | 값을 다시 읽는 콜백. 실제 값이 나오는 곳이다. | 맞다. 신호가 왔을 때뿐 아니라 렌더링할 때도 불린다. |
| `getServerSnapshot` | 서버에서 두 번째 인자를 대신하는 fallback이다. | 맞다. 브라우저가 서버 HTML을 이어받는 hydration 때도 쓰인다. 생략하고 서버에서 렌더링하면 오류가 난다. |

### `subscribe`의 `onChange`는 누가 넘길까?

React가 넘긴다. 우리는 `subscribe`를 부르지 않고 함수 자체를 건넨다.

1. 컴포넌트가 나타나면 React가 자기가 만든 콜백을 넣어 `subscribe(onChange)`를 부른다.
2. 우리 코드는 `onChange`를 타이머나 이벤트에 등록한다.
3. `onChange()`가 불리면 React가 `getSnapshot`으로 값을 다시 읽고, 이전 값과 다를 때만 다시 그린다.
4. 컴포넌트가 사라지면 React가 정리 함수를 부른다.

`onChange`는 "확인해 봐"라는 신호일 뿐이라 새 값을 넘기지 않는다.

### `getSnapshot`은 primitive를 돌려줘야 할까?

primitive가 가장 안전하지만 필수는 아니다. 정확한 규칙은 **바뀐 게 없으면 같은 참조를 돌려준다**이다. React가 `Object.is`로 비교하므로 매번 새 객체를 만들면 무한 렌더링 오류가 날 수 있다.

```ts
() => toDateKey(new Date())   // ✅ 내용이 같은 문자열은 같은 값
() => store.items             // ✅ 저장된 객체를 그대로 반환
() => ({ ...store.items })    // ❌ 부를 때마다 새 객체
() => store.list.filter(...)  // ❌ 부를 때마다 새 배열
```

반대로 값이 바뀌었을 때는 반드시 새 객체여야 한다. 기존 객체를 직접 고치면 참조가 그대로라 React가 알아채지 못한다. `operations.ts`가 항상 새 객체를 만드는 이유다.

Zustand의 selector도 같은 규칙을 따른다. 가공한 값이 필요하면 원본을 꺼낸 뒤 `useMemo`로 계산한다.

참고: [React `useSyncExternalStore`](https://react.dev/reference/react/useSyncExternalStore)

## `useToday`

오늘 날짜를 `2026-12-29` 같은 문자열로 돌려준다. 1분마다, 그리고 앱을 숨기거나 다시 볼 때 확인한다. 문자열이 같으면 다시 그리지 않으므로 사실상 자정이 지났을 때만 화면이 바뀐다.

**질문: `60_000`은 무슨 표기일까?** 숫자 `60000`과 같다. `_`는 자릿수를 읽기 쉽게 나누는 [숫자 구분자](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Lexical_grammar#numeric_separators)다. `setInterval`은 밀리초를 받으므로 1분을 뜻한다.

## `useMediaQuery`

미디어 쿼리가 지금 맞는지 `true`/`false`로 돌려준다. `ResponsiveDialog`가 768px을 기준으로 서랍과 가운데 창 중 하나를 고르는 데 쓴다.

**질문: `MediaQueryList`는 어떤 타입일까?** `window.matchMedia(query)`가 돌려주는 [브라우저 기본 객체](https://developer.mozilla.org/en-US/docs/Web/API/MediaQueryList)다. 배열이 아니라 미디어 쿼리 하나의 상태를 지켜보는 객체다.

| 속성, 메서드 | 내용 |
|---|---|
| `matches` | 지금 조건에 맞는지 (`boolean`) |
| `media` | 쿼리 문자열 |
| `addEventListener`, `removeEventListener` | `change` 이벤트 구독과 해제 |

**질문: `change` 이벤트는 언제 일어날까?** `matches`의 결과가 뒤집힐 때만 일어난다. `(min-width: 768px)`이라면 다음과 같다.

| 창 너비 | `matches` | `change` |
|---|---|---|
| 1000 → 900px | `true` → `true` | 없음 |
| 800 → 700px | `true` → `false` | 발생 |
| 700 → 600px | `false` → `false` | 없음 |

## Next.js `allowedDevOrigins`

**질문: 따로 설정해 본 적이 없는데, 최신 버전에 새로 생긴 practice일까?**

옵션 자체는 15.2 버전대에 생겼다. 최근에 바뀐 것은 **설정하지 않았을 때의 기본 동작**이다.

| 버전 | 설정하지 않으면 |
|---|---|
| 16.1까지 | 경고만 하고 허용한다. |
| 16.2부터 | 차단한다(403). |

다른 웹사이트가 내 개발 서버의 내부 파일이나 엔드포인트에 접근하지 못하게 하는 보안 조치다.

**언제 필요할까?** `localhost`로만 개발하면 필요 없다. 폰에서 `192.168.x.x` 주소로 열거나 터널을 쓸 때만 필요하다. 차단되면 페이지는 열려도 JavaScript를 받지 못해 버튼이 눌리지 않을 수 있다. 개발 서버에만 적용되고 배포된 앱에는 영향이 없다.

이 프로젝트는 같은 와이파이의 폰에서 확인할 수 있도록 `next.config.ts`에 다음과 같이 설정했다. `*`는 주소의 한 칸을 대신한다.

```ts
allowedDevOrigins: ["192.168.*.*"],
```

참고: [Next.js `allowedDevOrigins`](https://nextjs.org/docs/app/api-reference/config/next-config-js/allowedDevOrigins), [버전별 변화를 정리한 보안 블로그](https://www.guardlayer.io/blog/nextjs-alloweddevorigins). 기본 동작이 바뀐 버전은 npm에 배포된 16.1.7과 16.2.0의 코드를 비교해 확인했다.
