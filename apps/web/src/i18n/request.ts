import { notFound } from "next/navigation";
import { locale } from "next/root-params";
import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

// 요청마다 쓸 언어와 문구를 정한다. 언어는 주소의 [locale] 값을 next/root-params 로 읽는다.
// next-intl 기본 방식(요청 헤더 읽기)을 쓰지 않으므로 cacheComponents 정적 렌더링이 유지된다.
export default getRequestConfig(async () => {
  const current = await locale();
  // proxy 가 건너뛰는 주소(점이 들어간 경로 등)로 지원하지 않는 값이 들어오면 404 로 보낸다.
  if (!hasLocale(routing.locales, current)) notFound();

  return {
    locale: current,
    // 시세 수집 시각 같은 날짜는 서버 위치와 상관없이 한국 시간으로 보여 준다.
    timeZone: "Asia/Seoul",
    messages: (await import(`./messages/${current}.json`)).default,
  };
});
