import { getLocale, getTranslations } from "next-intl/server";
import { NextTokenGame } from "@/features/ai-lab/components/next-token-game";
import { NextTokenLive } from "@/features/ai-lab/components/next-token-live";
import NEXT_TOKEN_DEMO from "@/features/ai-lab/next-token-demo.json";

// AI 실험실 다음 조각 맞히기 화면(/ko/lab/next-token). 모델이 이어 쓴 기록은 미리 계산해 둔 next-token-demo.json 이고,
// 지금 언어의 기록만 화면 컴포넌트에 넘겨 다른 언어의 기록은 브라우저로 보내지 않는다.
// 아래 내 문장으로 해 보기(NextTokenLive)는 방문자가 단추를 누를 때만 모델을 받아 그 브라우저 안에서 돌린다.
export default async function LabNextTokenPage() {
  const [t, locale] = await Promise.all([getTranslations("NextToken"), getLocale()]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </div>
      <NextTokenGame examples={NEXT_TOKEN_DEMO[locale]} />
      <NextTokenLive />
    </main>
  );
}
