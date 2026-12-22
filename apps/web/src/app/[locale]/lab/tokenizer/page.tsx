import { getLocale, getTranslations } from "next-intl/server";
import { TokenizerCompare } from "@/features/ai-lab/components/tokenizer-compare";
import { TokenizerPlayground } from "@/features/ai-lab/components/tokenizer-playground";
import TOKENIZER_DEMO from "@/features/ai-lab/tokenizer-demo.json";

// AI 실험실 토큰 쪼개기 화면(/ko/lab/tokenizer). 네 언어 비교는 빌드 때 미리 그리고,
// 직접 쪼개 보기는 방문자가 단추를 누른 뒤 브라우저에서 토크나이저 파일을 받아 돌린다.
// 직접 쪼개 보기의 처음 글은 지금 언어의 비교 문장이다.
export default async function LabTokenizerPage() {
  const [t, locale] = await Promise.all([getTranslations("Tokenizer"), getLocale()]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </div>
      <TokenizerCompare />
      <TokenizerPlayground initialText={TOKENIZER_DEMO[locale].text} />
    </main>
  );
}
