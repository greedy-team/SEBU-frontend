import { useQuery } from "@tanstack/react-query";
import { getMyPage } from "../api/mypageApi";
import { useAuthStore } from "../../../store/authStore";

import { myPageKey } from "./myPageKey";

export function useMyPage() {
  const status = useAuthStore((state) => state.status);

  const session = useAuthStore((state) => state.session);
  const userId = useAuthStore((state) => state.user?.id);
  const { data, isLoading, error } = useQuery({
    queryKey: myPageKey(session, userId),
    queryFn: ({ signal }) => getMyPage({ signal, session }),
    enabled: status === "authenticated", // 로그인 확정 후에만 fetch
  });

  return {
    data,
    isLoading: status === "loading" || isLoading, // authRestore 중에도 로딩
    error,
  };
}
