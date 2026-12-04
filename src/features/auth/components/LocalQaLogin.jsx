import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import client from "../../../api/client";
import { useAuthStore } from "../../../store/authStore";

export default function LocalQaLogin() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const status = useAuthStore(state => state.status);
  const request = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => () => request.current?.abort(), []);

  async function login() {
    if (request.current) return;
    const controller = new AbortController();
    const session = useAuthStore.getState().session;
    request.current = controller;
    setBusy(true);
    setError("");
    try {
      await client.get("/auth/csrf", { signal: controller.signal, session });
      const response = await client.post("/auth/local-qa/login", {}, { signal: controller.signal, session });
      if (controller.signal.aborted || useAuthStore.getState().session !== session) return;
      useAuthStore.getState().setAuth(response.data.data.user);
      const from = location.state?.from;
      navigate(typeof from === "string" && from.startsWith("/") && !from.startsWith("//") && from !== "/login" ? from : "/mypage", { replace: true });
    } catch (err) {
      if (!controller.signal.aborted && useAuthStore.getState().session === session)
        setError(err.response?.data?.error?.message || "테스트 로그인에 실패했어요. 다시 시도해 주세요.");
    } finally {
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  }

  return <section className="rounded-card bg-white p-6" style={{ boxShadow: "var(--shadow-widget)" }}>
    <p className="mb-4 text-sm leading-relaxed text-gray-600">로컬 테스트 계정으로 선호를 바꾸고 연구실 추천과 챗봇을 확인해 보세요.</p>
    <button type="button" onClick={login} disabled={busy || status === "loading"}
      className="w-full rounded-control bg-brand-500 py-3.5 text-sm font-bold text-white hover:brightness-95 disabled:opacity-50">
      {busy ? "로그인 중..." : "로컬 테스트 계정으로 시작"}
    </button>
    {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
  </section>;
}
