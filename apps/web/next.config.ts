import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // drizzle-orm 은 번들하지 않고 Node 가 직접 불러오게 한다. 번들하면 Postgres 연결 등록 코드가 빠져 "no transport" 오류가 난다.
  serverExternalPackages: ["drizzle-orm"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// next-intl 플러그인이 src/i18n/request.ts 를 찾아 연결한다.
const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
