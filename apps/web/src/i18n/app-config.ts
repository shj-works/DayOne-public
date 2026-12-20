import type { routing } from "./routing";
import type messages from "./messages/ko.json";

// next-intl 타입 설정. 언어 값은 routing 기준, 문구 키는 ko.json 기준으로 검사한다.
// ko.json 에 없는 키를 쓰면 타입 오류가 난다.
declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
  }
}
