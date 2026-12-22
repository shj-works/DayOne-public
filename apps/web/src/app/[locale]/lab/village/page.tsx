import { getTranslations } from "next-intl/server";
import { InfoTip } from "@/components/ui/info-tip";
import { VillageViewer } from "@/features/ai-village/components/village-viewer";

// AI 마을 화면(/ko/lab/village). AI 모델 하나를 주민 한 명으로 만든 3D 캐릭터를 세워 보인다.
// 3D 화면(VillageViewer)은 화면에 들어오면 바로 파일과 라이브러리를 받아 그 브라우저 안에서 그린다.
export default async function LabVillagePage() {
  const t = await getTranslations("Village");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1">
          <h1 className="text-lg font-semibold">{t("title")}</h1>
          <InfoTip>
            <p>{t("introMore")}</p>
          </InfoTip>
        </div>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </div>
      <VillageViewer />
    </main>
  );
}
