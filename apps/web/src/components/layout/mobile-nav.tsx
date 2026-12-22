"use client";

import { MenuIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { SiteNav } from "./site-nav";

// lg 보다 좁은 화면에서 머리말 왼쪽에 보이는 메뉴 단추. 누르면 왼쪽에서 메뉴 서랍이 열린다.
// 메뉴를 눌러 화면을 옮기면 서랍을 닫는다. 닫기 단추는 문구를 언어별로 읽히려고 sheet 기본 단추 대신 직접 둔다.
// 서랍 바탕은 데스크톱 메뉴 판과 같은 sidebar 색이다. cn 이 sheet 기본 bg-popover 와 글자색을 이것으로 바꾼다.
export function MobileNav() {
  const t = useTranslations("SiteNav");
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button variant="ghost" size="icon-sm" className="lg:hidden" />}>
        <MenuIcon />
        <span className="sr-only">{t("open")}</span>
      </SheetTrigger>
      <SheetContent
        side="left"
        showCloseButton={false}
        className="bg-sidebar text-sidebar-foreground"
      >
        <SheetHeader className="flex-row items-center justify-between">
          <SheetTitle>{t("title")}</SheetTitle>
          <SheetClose render={<Button variant="ghost" size="icon-sm" />}>
            <XIcon />
            <span className="sr-only">{t("close")}</span>
          </SheetClose>
        </SheetHeader>
        <div className="overflow-y-auto px-3 pb-6">
          <SiteNav onNavigate={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
