import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// 언어가 붙은 주소를 만드는 도구. 화면 안에서 이동할 때는 next/link 대신 여기의 Link 를 쓴다.
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
