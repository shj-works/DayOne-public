"use client";

import { ChevronRightIcon, HouseIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { AI_MENU, HOME_HREF, INDICATOR_MENU, LAB_MENU } from "./site-menu";

type Props = { onNavigate?: () => void };

// 펼치고 접는 줄의 공통 모양. 브라우저 기본 삼각형은 숨기고 오른쪽 꺾쇠를 돌려서 펼침을 보인다.
const SUMMARY_CLASS =
  "flex cursor-pointer list-none items-center gap-1 rounded-md px-2 py-1.5 font-medium hover:bg-sidebar-accent/60 [&::-webkit-details-marker]:hidden";

// 지금 보는 화면 메뉴의 파란 칸. 이 칸에는 마우스를 올려도 색을 바꾸지 않는다.
const ACTIVE_CLASS = "bg-sidebar-accent font-medium text-sidebar-accent-foreground";

// 왼쪽 메뉴 나무. 데스크톱 고정 패널(site-sidebar)과 모바일 서랍(mobile-nav)이 함께 쓴다.
// onNavigate 는 메뉴를 눌러 화면을 옮길 때 불린다. 서랍은 이것으로 스스로 닫는다.
// 지금 주소(usePathname)를 모르는 예비 화면에서는 강조 없이 같은 메뉴를 먼저 보여 준다(site-header 의 언어 전환기와 같은 이유).
export function SiteNav({ onNavigate }: Props) {
  return (
    <Suspense fallback={<SiteNavTree activeHref={null} onNavigate={onNavigate} />}>
      <SiteNavWithPathname onNavigate={onNavigate} />
    </Suspense>
  );
}

function SiteNavWithPathname({ onNavigate }: Props) {
  const pathname = usePathname();
  return <SiteNavTree activeHref={pathname} onNavigate={onNavigate} />;
}

// 맨 위는 첫 화면 링크이고, 그 아래로 분류별 지표 묶음, AI 묶음, AI 실험실 묶음이 온다. 환율 묶음 끝에는 환율 계산기가 붙는다.
// 지금 보는 화면의 메뉴는 배경을 칠하고 aria-current 로 알린다.
// 첫 화면, 지표 화면, AI 화면, AI 실험실 화면, 환율 계산기 화면은 빌드 때 미리 그려 두므로 prefetch 로 화면 전체를 미리 받아 둔다(indicator-cards 와 같은 이유).
function SiteNavTree({ activeHref, onNavigate }: Props & { activeHref: string | null }) {
  const t = useTranslations("SiteNav");
  const tIndicators = useTranslations("Indicators");
  const homeActive = HOME_HREF === activeHref;

  return (
    <nav aria-label={t("label")} className="flex flex-col gap-0.5 text-sm">
      <Link
        href={HOME_HREF}
        prefetch={true}
        aria-current={homeActive ? "page" : undefined}
        onNavigate={onNavigate}
        className={cn(
          "flex items-center gap-1 rounded-md px-2 py-1.5 font-medium",
          homeActive ? ACTIVE_CLASS : "hover:bg-sidebar-accent/60",
        )}
      >
        <HouseIcon aria-hidden="true" className="size-4 shrink-0" />
        {t("home")}
      </Link>
      <details open className="group/section">
        <summary className={SUMMARY_CLASS}>
          <ChevronRightIcon
            aria-hidden="true"
            className="size-4 shrink-0 transition-transform group-open/section:rotate-90"
          />
          {t("indicators")}
        </summary>
        <ul className="mt-0.5 ml-4 flex flex-col gap-0.5">
          {INDICATOR_MENU.map(({ category, items, converterHref }) => (
            <li key={category}>
              <details open className="group/category">
                <summary className={SUMMARY_CLASS}>
                  <ChevronRightIcon
                    aria-hidden="true"
                    className="size-4 shrink-0 transition-transform group-open/category:rotate-90"
                  />
                  {tIndicators(`category.${category}`)}
                </summary>
                <ul className="mt-0.5 ml-4 flex flex-col gap-0.5 border-l pl-2">
                  {items.map(({ code, href }) => (
                    <li key={code}>
                      <MenuLink href={href} activeHref={activeHref} onNavigate={onNavigate}>
                        {tIndicators(`name.${code}`)}
                      </MenuLink>
                    </li>
                  ))}
                  {converterHref !== null && (
                    <li>
                      <MenuLink
                        href={converterHref}
                        activeHref={activeHref}
                        onNavigate={onNavigate}
                      >
                        {t("converter")}
                      </MenuLink>
                    </li>
                  )}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      </details>
      <details open className="group/section">
        <summary className={SUMMARY_CLASS}>
          <ChevronRightIcon
            aria-hidden="true"
            className="size-4 shrink-0 transition-transform group-open/section:rotate-90"
          />
          {t("ai")}
        </summary>
        <ul className="mt-0.5 ml-4 flex flex-col gap-0.5 border-l pl-2">
          {AI_MENU.map(({ key, href }) => (
            <li key={key}>
              <MenuLink href={href} activeHref={activeHref} onNavigate={onNavigate}>
                {t(`aiItems.${key}`)}
              </MenuLink>
            </li>
          ))}
        </ul>
      </details>
      <details open className="group/section">
        <summary className={SUMMARY_CLASS}>
          <ChevronRightIcon
            aria-hidden="true"
            className="size-4 shrink-0 transition-transform group-open/section:rotate-90"
          />
          {t("lab")}
        </summary>
        <ul className="mt-0.5 ml-4 flex flex-col gap-0.5 border-l pl-2">
          {LAB_MENU.map(({ key, href }) => (
            <li key={key}>
              <MenuLink href={href} activeHref={activeHref} onNavigate={onNavigate}>
                {t(`labItems.${key}`)}
              </MenuLink>
            </li>
          ))}
        </ul>
      </details>
    </nav>
  );
}

type MenuLinkProps = Props & { href: string; activeHref: string | null; children: ReactNode };

// 묶음 안의 화면 링크 하나. 지표 묶음, AI 묶음, AI 실험실 묶음이 함께 쓴다.
function MenuLink({ href, activeHref, onNavigate, children }: MenuLinkProps) {
  const active = href === activeHref;
  return (
    <Link
      href={href}
      prefetch={true}
      aria-current={active ? "page" : undefined}
      onNavigate={onNavigate}
      className={cn(
        "block rounded-md px-2 py-1.5",
        active
          ? ACTIVE_CLASS
          : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
      )}
    >
      {children}
    </Link>
  );
}
