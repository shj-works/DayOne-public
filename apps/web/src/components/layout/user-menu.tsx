"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

// 머리말 오른쪽 끝의 로그인 칸. 로그인 상태는 브라우저가 /api/auth/get-session 으로 묻는다.
// 서버가 화면을 미리 그릴 때는 묻지 않으므로 페이지는 정적으로 남고, 묻는 동안에는 아무것도 보이지 않는다.
// 로그인했으면 이름과 로그아웃 단추를, 아니면 로그인 단추를 보인다. 묻다가 실패해도 로그인 단추를 보인다.
// 로그인은 구글 화면을 거쳐 지금 보던 주소(? 뒤 조건 포함)로 돌아온다.
export function UserMenu() {
  const t = useTranslations("UserMenu");
  const { data: session, isPending } = authClient.useSession();

  function signIn() {
    authClient.signIn.social({
      provider: "google",
      callbackURL: `${window.location.pathname}${window.location.search}`,
    });
  }

  function signOut() {
    authClient.signOut();
  }

  if (isPending) {
    return null;
  }

  if (!session) {
    return (
      <Button variant="outline" size="sm" onClick={signIn}>
        {t("signIn")}
      </Button>
    );
  }

  // 좁은 화면에서는 이름을 숨기고 로그아웃 단추만 둔다.
  return (
    <div className="flex items-center gap-2">
      <span className="hidden max-w-40 truncate text-sm text-muted-foreground sm:inline">
        {session.user.name}
      </span>
      <Button variant="ghost" size="sm" onClick={signOut}>
        {t("signOut")}
      </Button>
    </div>
  );
}
