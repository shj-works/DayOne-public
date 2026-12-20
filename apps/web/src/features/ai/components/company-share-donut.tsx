"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

// 원형 차트 조각 하나. 글자는 서버에서 언어에 맞게 만들어 넘긴다. stroke 와 dot 은 Tailwind 색 클래스다.
export type DonutSlice = {
  name: string;
  share: number;
  shareText: string;
  stroke: string;
  dot: string;
};

type Props = {
  slices: DonutSlice[];
  totalLabel: string;
  totalNumber: string;
  totalUnit: string;
};

// 그림 좌표(viewBox 200 x 200). 고리는 반지름 80 에 두께 20 이고, 조각 사이는 2 만큼 비워 바탕색이 보이게 한다.
const VIEW = 200;
const RADIUS = 80;
const RING = 20;
const GAP = 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// 조각마다 고리 위 시작 위치와 길이(둘레 기준). 12시에서 시계 방향으로 이어 놓는다.
type Arc = { slice: DonutSlice; offset: number; length: number };

function arcsOf(slices: DonutSlice[]): Arc[] {
  const arcs: Arc[] = [];
  let offset = 0;
  for (const slice of slices) {
    const length = slice.share * CIRCUMFERENCE;
    arcs.push({ slice, offset, length });
    offset += length;
  }
  return arcs;
}

// 회사 점유율 원형 차트와 범례. 가운데에는 전체 토큰 수를 크게 보인다.
// 조각이나 범례에 마우스를 올리거나 범례에 키보드 초점이 가면 그 회사의 이름과 비중을 가운데에 보이고 나머지 조각은 흐리게 한다.
// 비중은 범례에 늘 적혀 있으므로, 마우스를 올려야만 보이는 값은 없다.
export function CompanyShareDonut({ slices, totalLabel, totalNumber, totalUnit }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const current = active === null ? undefined : slices[active];

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative size-64">
        <svg viewBox={`0 0 ${VIEW} ${VIEW}`} className="size-full" aria-hidden="true">
          <g transform={`rotate(-90 ${VIEW / 2} ${VIEW / 2})`}>
            {arcsOf(slices).map(({ slice, offset, length }, index) => {
              const dash = length - GAP;
              // 조각이 사이 간격보다 짧으면 그리지 않는다. 비중은 범례에 남는다.
              if (dash <= 0) return null;
              return (
                <circle
                  key={index}
                  cx={VIEW / 2}
                  cy={VIEW / 2}
                  r={RADIUS}
                  fill="none"
                  strokeWidth={RING}
                  strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
                  strokeDashoffset={-(offset + GAP / 2)}
                  className={cn(
                    slice.stroke,
                    "transition-opacity",
                    active !== null && active !== index && "opacity-30",
                  )}
                  onMouseEnter={() => setActive(index)}
                  onMouseLeave={() => setActive(null)}
                />
              );
            })}
          </g>
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
          <span className="max-w-36 text-xs text-muted-foreground">{current?.name ?? totalLabel}</span>
          <span className="text-5xl font-semibold tracking-tight">
            {current === undefined ? (
              <>
                {totalNumber}
                <span className="text-2xl">{totalUnit}</span>
              </>
            ) : (
              current.shareText
            )}
          </span>
        </div>
      </div>
      <ul className="grid w-full grid-cols-2 gap-x-2 gap-y-1 text-sm">
        {slices.map((slice, index) => (
          <li key={index}>
            <button
              type="button"
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-2 py-1 text-left transition-colors",
                active === index && "bg-muted",
              )}
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
            >
              <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", slice.dot)} />
              <span className="min-w-0 flex-1 truncate">{slice.name}</span>
              <span className="shrink-0 text-muted-foreground tabular-nums">{slice.shareText}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
