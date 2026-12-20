import { SiteNav } from "./site-nav";

// 데스크톱(lg 이상) 왼쪽에 고정되는 메뉴 패널. 본문이 길어도 메뉴는 화면 안에 머문다.
// 그보다 좁은 화면에서는 숨기고, 머리말의 메뉴 단추(mobile-nav)가 같은 메뉴를 서랍으로 연다.
export function SiteSidebar() {
  return (
    <aside className="hidden w-60 shrink-0 border-r lg:block">
      <div className="sticky top-0 max-h-svh overflow-y-auto px-3 py-6">
        <SiteNav />
      </div>
    </aside>
  );
}
