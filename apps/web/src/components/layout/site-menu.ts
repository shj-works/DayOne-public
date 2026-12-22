import { AI_CALCULATOR_HREF, AI_PRICES_HREF } from "@/features/ai/models";
import { LAB_NEXT_TOKEN_HREF, LAB_TOKENIZER_HREF } from "@/features/ai-lab/lab";
import { VILLAGE_HREF } from "@/features/ai-village/village";
import { FX_CONVERTER_HREF } from "@/features/indicators/converter";
import { INDICATOR_GROUPS, indicatorHref } from "@/features/indicators/indicators";

// 첫 화면 주소. 언어(/ko)는 i18n/navigation 의 Link 가 붙인다.
export const HOME_HREF = "/";

// 왼쪽 메뉴의 지표 묶음. 분류와 순서는 features/indicators/indicators.ts 의 INDICATOR_GROUPS 를 그대로 따른다.
// 분류 이름은 messages 네 언어의 Indicators.category 에 있다. ko.json 에 빠지면 타입 검사에서 걸린다.
// 환율 묶음은 지표 다음에 환율 계산기(converterHref)를 붙이고, 다른 묶음은 null 이다. 이름은 SiteNav.converter 에 있다.
export const INDICATOR_MENU = INDICATOR_GROUPS.map(({ category, codes }) => ({
  category,
  items: codes.map((code) => ({ code, href: indicatorHref(code) })),
  converterHref: category === "fx" ? FX_CONVERTER_HREF : null,
}));

// 왼쪽 메뉴의 AI 묶음. 이름은 messages 네 언어의 SiteNav.aiItems 에 있다. ko.json 에 빠지면 타입 검사에서 걸린다.
export const AI_MENU = [
  { key: "prices", href: AI_PRICES_HREF },
  { key: "calculator", href: AI_CALCULATOR_HREF },
] as const;

// 왼쪽 메뉴의 AI 실험실 묶음. 이름은 messages 네 언어의 SiteNav.labItems 에 있다. ko.json 에 빠지면 타입 검사에서 걸린다.
export const LAB_MENU = [
  { key: "tokenizer", href: LAB_TOKENIZER_HREF },
  { key: "nextToken", href: LAB_NEXT_TOKEN_HREF },
  { key: "village", href: VILLAGE_HREF },
] as const;
