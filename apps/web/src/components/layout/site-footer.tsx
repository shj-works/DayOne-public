import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { NEXT_TOKEN_MODEL_URL } from "@/features/ai-lab/next-token-source";
import { TOKENIZER_MODEL_URL } from "@/features/ai-lab/tokenizer-source";
import { getLastCollectedAt, SHOWN_JOBS } from "@/features/collector-runs/data";

// 데이터 출처. 차트 라이브러리(TradingView Lightweight Charts)도 출처 링크를 보이라는 조건이 있어 함께 적는다.
// AI 가격은 LiteLLM 가격표(MIT 라이선스)에서 받으므로 그 저장소를 출처로 적는다.
// 토큰 쪼개기는 Qwen3.5-0.8B 의 토크나이저 파일을 받아 쓰므로 그 모델 저장소를 출처로 적는다.
// 다음 조각 맞히기는 그 모델을 ONNX 로 바꾼 저장소의 파일로 확률을 미리 계산했으므로 그 저장소도 출처로 적는다.
const SOURCES = [
  { key: "koreaexim", href: "https://www.koreaexim.go.kr" },
  { key: "eia", href: "https://www.eia.gov" },
  { key: "litellm", href: "https://github.com/BerriAI/litellm" },
  { key: "qwen", href: TOKENIZER_MODEL_URL },
  { key: "qwenOnnx", href: NEXT_TOKEN_MODEL_URL },
  { key: "chart", href: "https://www.tradingview.com" },
] as const;

// AI 사용량은 OpenRouter 순위 데이터(CC BY 4.0)라서 출처, 라이선스 링크, 30일 합계로 가공했다는 사실을 함께 적는다.
// 링크가 둘이라 SOURCES 와 따로 두고, 문구 안의 <source> 와 <license> 자리에 링크를 끼운다.
const OPENROUTER_HREF = "https://openrouter.ai";
const CC_BY_HREF = "https://creativecommons.org/licenses/by/4.0/";

// 모든 화면 맨 아래에 붙는 꼬리말. 데이터 출처와 작업별 마지막 수집 시각을 보여 준다.
// 시각은 src/i18n/request.ts 의 시간대(Asia/Seoul)로 보이고, 시간대 이름을 붙여 헷갈리지 않게 한다.
// 마지막 수집 목록은 이름 칸과 시각 칸으로 나눈 표 모양이라, 이름 길이가 달라도 시각이 같은 자리에서 시작한다.
// 이름은 줄을 바꾸지 않고, 넓은 화면에서는 이 묶음이 줄어들지 않아 시각도 한 줄로 보인다.
export async function SiteFooter() {
  const [t, format, lastCollectedAt] = await Promise.all([
    getTranslations("SiteFooter"),
    getFormatter(),
    getLastCollectedAt(),
  ]);

  return (
    <footer className="border-t">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:justify-between">
        <section className="flex flex-col gap-1">
          <h2 className="font-medium text-foreground">{t("sources")}</h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {SOURCES.map((source) => (
              <li key={source.key}>
                <ExternalLink href={source.href}>{t(source.key)}</ExternalLink>
              </li>
            ))}
            <li>
              {t.rich("openrouter", {
                source: (chunks) => <ExternalLink href={OPENROUTER_HREF}>{chunks}</ExternalLink>,
                license: (chunks) => <ExternalLink href={CC_BY_HREF}>{chunks}</ExternalLink>,
              })}
            </li>
          </ul>
        </section>
        <section className="flex flex-col gap-1 sm:shrink-0">
          <h2 className="font-medium text-foreground">{t("lastCollected")}</h2>
          <ul className="grid grid-cols-[max-content_1fr] gap-x-3 gap-y-1">
            {SHOWN_JOBS.map((job) => {
              const finishedAt = lastCollectedAt[job];
              return (
                <li key={job} className="col-span-2 grid grid-cols-subgrid">
                  <span className="whitespace-nowrap">{t(`jobs.${job}`)}</span>
                  {finishedAt === undefined ? (
                    <span>{t("never")}</span>
                  ) : (
                    <time dateTime={finishedAt} className="tabular-nums">
                      {format.dateTime(new Date(finishedAt), {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        timeZoneName: "short",
                      })}
                    </time>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </footer>
  );
}

// 새 탭으로 여는 바깥 링크.
function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="underline-offset-4 hover:underline"
    >
      {children}
    </a>
  );
}
