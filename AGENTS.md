<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## PR 작업 흐름

PR마다 리뷰에서 배운 점을 문서로 남긴다.

1. PR을 만든다. 배운 점 문서는 아직 쓰지 않는다.
2. 사용자가 코드를 직접 리뷰하고 질문한다. 질문에 답한다.
3. 사용자가 정리를 요청하면 질의응답에서 배운 점을 `docs/pr-<번호>-<주제>.md` 하나로 정리한다. 사용자가 실제로 물은 내용을 중심으로 쓰고, `docs/pr-1-wardrobe-mvp.md`의 형식을 따른다.
4. 그 문서를 같은 PR에 커밋한다. 머지는 사용자가 한다.
