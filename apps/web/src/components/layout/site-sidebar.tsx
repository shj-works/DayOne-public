import { SiteNav } from "./site-nav";

// 데스크톱(lg 이상) 왼쪽에 고정되는 메뉴 패널. 본문이 길어도 메뉴는 화면 안에 머문다.
// 그보다 좁은 화면에서는 숨기고, 머리말의 메뉴 단추(mobile-nav)가 같은 메뉴를 서랍으로 연다.
// 메뉴 판은 가장자리에서 띄운 둥근 판이고 본문 칸 높이만큼 늘어난다. 판 안의 메뉴만 화면 위에 붙어 따라온다.
// 판을 띄운 만큼 폭을 w-60 에서 w-64 로 늘려, 메뉴 글자가 들어갈 폭은 전과 거의 같다(216px 에서 214px).
export function SiteSidebar() {
  return (
    <aside className="hidden w-64 shrink-0 p-3 lg:block">
      <div className="h-full rounded-2xl border border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div className="sticky top-0 max-h-svh overflow-y-auto px-2 py-6">
          <SiteNav />
        </div>
      </div>
    </aside>
  );
}
