"use client";

import { Popover } from "@base-ui/react/popover";
import { InfoIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

// 본문에 두기에는 긴 설명을 접어 두는 i 아이콘. 화면에는 아이콘만 보이고, 설명은 열었을 때만 그린다.
// PC 는 마우스를 올리면 열리고(Base UI 는 마우스일 때만 hover 로 연다), 휴대폰은 누르면 열리고 바깥을 누르면 닫힌다.
// 키보드는 Tab 으로 가서 Enter 로 열고 Esc 로 닫는다.
// 설명은 문단마다 p 로 감싸 children 으로 넘긴다. 새 화면의 긴 안내도 본문에 두지 않고 이것으로 접는다.
export function InfoTip({ children }: { children: ReactNode }) {
  const t = useTranslations("InfoTip");

  return (
    <Popover.Root>
      <Popover.Trigger
        openOnHover
        aria-label={t("label")}
        className="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:text-foreground"
      >
        <InfoIcon aria-hidden="true" className="size-3.5" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={4} className="z-50">
          <Popover.Popup
            aria-label={t("label")}
            className="flex max-w-[min(20rem,calc(100vw-2rem))] origin-(--transform-origin) flex-col gap-2 rounded-lg border bg-popover p-3 text-sm text-popover-foreground shadow-lg outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
          >
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
