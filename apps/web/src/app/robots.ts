import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// 검색 엔진 로봇에게 주는 안내. /robots.txt 로 나간다.
// 화면은 모두 열어 두고, 로그인과 저장한 계산을 다루는 /api/ 는 화면이 아니므로 막는다.
// 사이트맵 주소를 함께 적어서 로봇이 사이트맵을 스스로 찾게 한다.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
