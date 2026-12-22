import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import {
  Geist,
  Geist_Mono,
  Noto_Sans_JP,
  Noto_Sans_KR,
  Noto_Sans_SC,
} from "next/font/google";
import type { Locale } from "next-intl";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { LabCacheCleanup } from "@/components/layout/lab-cache-cleanup";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteSidebar } from "@/components/layout/site-sidebar";
import { routing } from "@/i18n/routing";
import "../globals.css";

// 영문과 숫자는 Geist 로 보여 준다. Geist 에 없는 한중일 글자는 아래 Noto 글꼴로 넘어간다(globals.css 의 --font-sans 순서).
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// 한중일 글꼴은 파일이 커서 미리 받지 않는다. 브라우저는 화면에 쓰인 글자가 든 조각 파일만 받는다.
// 세 글꼴은 같은 변수 이름(--font-cjk)을 쓰고, 언어에 맞는 하나만 html 에 붙인다.
const notoSansKr = Noto_Sans_KR({
  variable: "--font-cjk",
  preload: false,
  fallback: ["sans-serif"],
});

const notoSansJp = Noto_Sans_JP({
  variable: "--font-cjk",
  preload: false,
  fallback: ["sans-serif"],
});

const notoSansSc = Noto_Sans_SC({
  variable: "--font-cjk",
  preload: false,
  fallback: ["sans-serif"],
});

// 언어별 한중일 글꼴. 영어는 필요 없어 비워 둔다. 언어를 더하면 여기를 채워야 타입 검사를 통과한다.
const cjkFontVariable: Record<Locale, string> = {
  ko: notoSansKr.variable,
  en: "",
  ja: notoSansJp.variable,
  zh: notoSansSc.variable,
};

// cacheComponents 를 켜 두었으므로 언어마다 값을 하나씩 돌려줘야 빌드된다.
export async function generateStaticParams() {
  return routing.locales.map((value) => ({ locale: value }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return {
    title: t("title"),
    description: t("description"),
    // 구글 Search Console 소유권 확인 태그. 구글은 / 에서 넘어간 /ko 화면의 head 에서 찾는다. 지우면 확인이 풀린다.
    verification: { google: "SoRUKurXNtdjHsNPOOTlMWLbrMn0P9bTwukFVdkN5YM" },
  };
}

// 언어 확인은 src/i18n/request.ts 한 곳에서 하므로 여기서는 결과만 받아 쓴다.
// NextIntlClientProvider 는 언어와 문구를 클라이언트 컴포넌트에 넘긴다. 언어가 붙은 Link 도 이 값이 있어야 동작한다.
// NuqsAdapter 는 주소의 ? 뒤 조건(차트 기간 ?range 등)을 클라이언트 컴포넌트가 읽고 바꿀 수 있게 한다.
// 머리말 아래는 왼쪽 메뉴 패널과 오른쪽 본문 칸으로 나뉘고, 꼬리말은 본문 칸 맨 아래에 붙는다.
// Analytics 는 Vercel Web Analytics 로 페이지 방문을 보낸다. Vercel 대시보드에서 Analytics 를 켜 둬야 수집된다.
// 화면은 어두운 남색 테마로 고정한다(html 의 dark). 밝은 테마로 바꾸는 단추는 나중에 붙인다.
// LabCacheCleanup 은 내린 AI 실험실 두 기능(토큰 쪼개기, 다음 조각 맞히기)이 방문자 브라우저에 남긴 파일을 지운다.
export default async function RootLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  const fontClassName = [geistSans.variable, geistMono.variable, cjkFontVariable[locale]]
    .filter(Boolean)
    .join(" ");

  return (
    <html lang={locale} className={`${fontClassName} dark h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider>
          <NuqsAdapter>
            <SiteHeader />
            <div className="flex flex-1">
              <SiteSidebar />
              <div className="flex min-w-0 flex-1 flex-col">
                {children}
                <SiteFooter />
              </div>
            </div>
          </NuqsAdapter>
        </NextIntlClientProvider>
        <Analytics />
        <LabCacheCleanup />
      </body>
    </html>
  );
}
