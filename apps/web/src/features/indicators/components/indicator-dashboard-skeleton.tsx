import { INDICATOR_CODES } from "../indicators";

// 지표 화면이 그려지기 전에 잠깐 보이는 자리. IndicatorDashboard 와 같은 틀과 높이라 화면이 밀리지 않는다.
// 이름, 값, 기준일, 차트, 카드 목록 순서이며, 카드 수는 지표 수를 따른다.
export function IndicatorDashboardSkeleton() {
  return (
    <main
      aria-busy="true"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <div className="h-7 w-32 rounded-md bg-muted/50" />
          <div className="h-9 w-56 rounded-md bg-muted/50" />
          <div className="h-5 w-40 rounded-md bg-muted/50" />
        </div>
        <div className="h-88 rounded-lg bg-muted/50" />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {INDICATOR_CODES.map((code) => (
          <div key={code} className="h-24 rounded-lg bg-muted/50" />
        ))}
      </div>
    </main>
  );
}
