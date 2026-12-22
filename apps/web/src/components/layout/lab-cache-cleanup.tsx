"use client";

import { useEffect } from "react";

// 2026-12-22 에 내린 AI 실험실 두 기능이 방문자 브라우저 저장소(Cache Storage)에 남긴 파일을 지운다.
// transformers-cache 는 다음 조각 맞히기의 모델과 실행 파일(약 516MB)이고, ai-lab-tokenizer- 로 시작하는 것은 토큰 쪼개기의 토크나이저 파일(12.8MB)이다.
// 이 사이트에서 Cache Storage 를 쓰는 곳은 이제 없지만, 이 두 이름 말고는 건드리지 않는다.
// 두 기능을 써 본 브라우저가 대부분 다시 들렀을 즈음 이 파일과 layout.tsx 의 세 줄(import, 주석, 컴포넌트)을 함께 지운다.
const LEFTOVER_CACHE = "transformers-cache";
const LEFTOVER_CACHE_PREFIX = "ai-lab-tokenizer-";

// 화면에는 아무것도 그리지 않는다. 지우다 실패해도 사이트 동작과는 상관없으므로 조용히 넘긴다.
export function LabCacheCleanup() {
  useEffect(() => {
    // Cache Storage 는 https 와 localhost 에서만 있다.
    if (!("caches" in window)) return;
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name === LEFTOVER_CACHE || name.startsWith(LEFTOVER_CACHE_PREFIX))
            .map((name) => caches.delete(name)),
        ),
      )
      .catch(() => {});
  }, []);
  return null;
}
