import { notFound } from "next/navigation";
import { Suspense } from "react";
import { IndicatorDashboard } from "@/features/indicators/components/indicator-dashboard";
import { IndicatorDashboardSkeleton } from "@/features/indicators/components/indicator-dashboard-skeleton";
import { INDICATOR_CODES, isIndicatorCode } from "@/features/indicators/indicators";

type Params = PageProps<"/[locale]/[indicator]">["params"];

// 지표 화면(/ko/wti). 언어마다 한 번씩 불려 모든 지표 화면을 미리 그린다.
export async function generateStaticParams() {
  return INDICATOR_CODES.map((code) => ({ indicator: code }));
}

// 주소의 지표 코드(params)는 Suspense 안에서 읽는다. 미리 정한 코드라도 Suspense 밖에서 읽으면
// 화면 이동이 서버 응답을 기다려야 한다(Next 문서 optimizing-prefetching).
export default function IndicatorPage({ params }: PageProps<"/[locale]/[indicator]">) {
  return (
    <Suspense fallback={<IndicatorDashboardSkeleton />}>
      <IndicatorContent params={params} />
    </Suspense>
  );
}

// cacheComponents 를 켜 두면 dynamicParams 를 쓸 수 없으므로, 목록에 없는 코드는 여기서 404 화면으로 돌려보낸다.
// 첫 응답이 나간 뒤라 HTTP 상태는 200 이고, Next 가 검색 제외(noindex)를 붙인다(Next 문서 loading 의 Status codes).
async function IndicatorContent({ params }: { params: Params }) {
  const { indicator } = await params;
  if (!isIndicatorCode(indicator)) notFound();

  return <IndicatorDashboard code={indicator} />;
}
