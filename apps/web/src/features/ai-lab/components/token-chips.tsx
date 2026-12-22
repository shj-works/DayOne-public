import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { TokenGroup, TokenKind } from "../token-pieces";

// 칸 종류별 테두리. 보통 칸은 테두리 없이 두고, 갈린 글자는 차트 1번 색, 특수 조각은 차트 2번 색 점선이다.
// 색만으로 구별하지 않도록 점선을 함께 쓰고, 범례(TokenLegend)로 뜻을 적는다.
const KIND_CLASS: Record<TokenKind, string> = {
  normal: "border-transparent",
  split: "border-chart-1",
  special: "border-dashed border-chart-2",
};

// 범례에 올리는 종류와 순서. 보통 칸은 범례 없이도 알 수 있으므로 넣지 않는다.
const LEGEND_KINDS = ["split", "special"] as const;
type LegendKind = (typeof LEGEND_KINDS)[number];

// 조각 칸 목록. 위에는 조각의 글자, 아래 작은 숫자는 모델이 받는 조각 번호다.
// 서버(미리 계산한 예시)와 브라우저(직접 쪼개 보기)가 함께 쓰므로 문구는 부르는 쪽이 넘긴다.
// lang 은 한자를 언어에 맞는 글꼴로 그리도록 목록에 붙이는 언어 코드다.
export function TokenChips({
  groups,
  label,
  lang,
}: {
  groups: TokenGroup[];
  label: string;
  lang?: string;
}) {
  return (
    <ul aria-label={label} lang={lang} className="flex flex-wrap gap-1">
      {groups.map((group, index) => (
        <li
          key={index}
          className={cn(
            "flex min-w-7 flex-col items-center rounded-md border-2 bg-muted px-1.5 py-0.5",
            KIND_CLASS[group.kind],
          )}
        >
          <span className="text-sm">
            <VisibleText text={group.text} />
          </span>
          <span className="text-[0.625rem] text-muted-foreground tabular-nums">
            {group.ids.join(" ")}
          </span>
        </li>
      ))}
    </ul>
  );
}

// 칸 목록에 나온 종류만 범례로 보인다. 보통 칸만 있으면 범례를 그리지 않는다.
export function TokenLegend({
  groups,
  labels,
}: {
  groups: TokenGroup[];
  labels: Record<LegendKind, string>;
}) {
  const shown = LEGEND_KINDS.filter((kind) => groups.some((group) => group.kind === kind));
  if (shown.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {shown.map((kind) => (
        <li key={kind} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn("size-3.5 shrink-0 rounded-sm border-2 bg-muted", KIND_CLASS[kind])}
          />
          {labels[kind]}
        </li>
      ))}
    </ul>
  );
}

// 눈에 안 보이는 글자를 보이는 표시로 바꾼다. 줄바꿈과 탭은 \n 과 \t 글자로,
// 그 밖의 빈칸은 ␣ 로, 폭이 없는 제어 글자는 U+200D 같은 코드로 보인다. 표시는 흐린 색으로 구별한다.
// 다음 조각 맞히기 화면(next-token-game.tsx)도 문장과 후보 조각을 그릴 때 쓴다.
const MARKS = new Map([
  ["\n", "\\n"],
  ["\r", "\\r"],
  ["\t", "\\t"],
]);

function markOf(char: string): string | null {
  const mark = MARKS.get(char);
  if (mark !== undefined) return mark;
  if (/\s/u.test(char)) return "␣";
  if (/[\p{Cc}\p{Cf}]/u.test(char)) {
    const code = (char.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0");
    return `U+${code}`;
  }
  return null;
}

export function VisibleText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let plain = "";
  for (const char of text) {
    const mark = markOf(char);
    if (mark === null) {
      plain += char;
      continue;
    }
    if (plain !== "") parts.push(plain);
    plain = "";
    parts.push(
      <span key={parts.length} className="text-muted-foreground">
        {mark}
      </span>,
    );
  }
  if (plain !== "") parts.push(plain);
  return parts;
}
