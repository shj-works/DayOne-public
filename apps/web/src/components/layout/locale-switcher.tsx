"use client";

import type { Locale } from "next-intl";
import { useLocale, useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

// 언어 이름은 그 언어로 적는다. 화면 언어를 읽지 못해도 자기 언어는 찾을 수 있다.
// 언어를 더하면 여기를 채워야 타입 검사를 통과한다.
const localeLabel: Record<Locale, string> = {
  ko: "한국어",
  en: "English",
  ja: "日本語",
  zh: "中文",
};

// 지금 보는 화면은 그대로 두고 언어만 바꾼다. 주소의 ? 뒤 조건은 아직 넘기지 않는다.
export function LocaleSwitcher() {
  const t = useTranslations("LocaleSwitcher");
  const currentLocale = useLocale();
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")}>
      <ul className="flex flex-wrap justify-end gap-1">
        {routing.locales.map((value) => (
          <li key={value}>
            {value === currentLocale ? (
              <span
                aria-current="true"
                lang={value}
                className={buttonVariants({ variant: "secondary", size: "sm" })}
              >
                {localeLabel[value]}
              </span>
            ) : (
              <Link
                href={pathname}
                locale={value}
                lang={value}
                className={buttonVariants({
                  variant: "ghost",
                  size: "sm",
                  className: "text-muted-foreground",
                })}
              >
                {localeLabel[value]}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
