import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileNav } from "./mobile-nav";
import { UserMenu } from "./user-menu";

// 모든 화면 맨 위에 붙는 머리말. 왼쪽은 첫 화면으로 가는 이름, 오른쪽은 언어 전환기와 로그인 칸(user-menu)이다.
// 왼쪽 메뉴 패널과 줄을 맞추려고 화면 폭 전체를 쓴다. 좁은 화면에서는 이름 앞에 메뉴 단추(mobile-nav)가 붙는다.
// 바탕색과 아래 줄 없이 바탕 빛 위에 바로 얹는다. 메뉴 판과 카드가 각자 테두리를 가지므로 구역은 그것으로 나뉜다.
export function SiteHeader() {
  return (
    <header>
      <div className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-2">
        <div className="flex items-center gap-2">
          <MobileNav />
          <Link href="/" className="text-base font-semibold">
            DayOne
          </Link>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
          {/* 언어가 정해지지 않은 예비 화면을 빌드할 때는 usePathname 이 값을 몰라 멈춘다.
              Next 문서(use-pathname)대로 Suspense 로 감싸 두며, 지원 언어 화면은 그대로 미리 그려진다. */}
          <Suspense>
            <LocaleSwitcher />
          </Suspense>
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
