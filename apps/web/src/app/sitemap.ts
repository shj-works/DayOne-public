import type { MetadataRoute } from "next";
import type { Locale } from "next-intl";
import { AI_MENU, HOME_HREF, INDICATOR_MENU, LAB_MENU } from "@/components/layout/site-menu";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { SITE_URL } from "@/lib/site";

// 사이트맵에 올리는 화면은 왼쪽 메뉴(site-menu)와 같다. 메뉴에 화면을 더하면 사이트맵에도 저절로 들어간다.
const PAGE_HREFS = [
  HOME_HREF,
  ...INDICATOR_MENU.flatMap(({ items, converterHref }) => [
    ...items.map(({ href }) => href),
    ...(converterHref === null ? [] : [converterHref]),
  ]),
  ...AI_MENU.map(({ href }) => href),
  ...LAB_MENU.map(({ href }) => href),
];

// 검색 엔진에 알리는 화면 목록. /sitemap.xml 로 나간다.
// 화면마다 네 언어 주소(/ko/usd-krw 등)를 하나씩 올리고, 같은 화면의 다른 언어 주소를 alternates 로 묶어 알린다.
// 수정 시각(lastModified)은 화면마다 정확히 알 수 없으므로 넣지 않는다.
export default function sitemap(): MetadataRoute.Sitemap {
  return PAGE_HREFS.flatMap((href) => {
    const languages = Object.fromEntries(
      routing.locales.map((locale) => [locale, localeUrl(href, locale)]),
    );
    return routing.locales.map((locale) => ({
      url: localeUrl(href, locale),
      alternates: { languages },
    }));
  });
}

// 언어가 붙은 절대 주소. 언어를 붙이는 규칙은 화면 안의 Link 와 같은 getPathname 을 쓴다.
function localeUrl(href: string, locale: Locale): string {
  return `${SITE_URL}${getPathname({ href, locale })}`;
}
