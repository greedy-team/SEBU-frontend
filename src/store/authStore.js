import { create } from "zustand";

export const useAuthStore = create((set) => ({
  // accessToken 제거 (쿠키로 관리)
  user: null,
  status: "loading",
  session: 0,

  setAuth: (user) => set((state) => ({ user, status: "authenticated",
    session: state.status === "authenticated" && user?.id != null && state.user?.id === user.id
      ? state.session : state.session + 1,
  })), // accessToken 파라미터 제거

  clearAuth: () => set((state) => ({ user: null, status: "anonymous", session: state.session + 1 })),

  updateUser: (updatedUser) =>
    set((state) => ({
      user: { ...state.user, ...updatedUser },
    })),
}));

