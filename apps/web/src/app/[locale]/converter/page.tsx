import { getTranslations } from "next-intl/server";
import { FxConverter } from "@/features/indicators/components/fx-converter";

// 환율 계산기 화면(/ko/converter). 화면 틀은 빌드 때 언어마다 한 번씩 미리 그리고,
// 금액과 통화(?amount=100&from=JPY)를 읽는 계산기 본문은 브라우저에서 그린다.
// 정해진 이름의 폴더(converter)가 [indicator] 보다 먼저 맞춰지므로 /ko/converter 는 지표 화면으로 가지 않는다.
export default async function FxConverterPage() {
  const t = await getTranslations("FxConverter");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </div>
      <FxConverter />
    </main>
  );
}
