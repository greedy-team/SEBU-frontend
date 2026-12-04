import { useLocation, useSearchParams, Link } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import Header from "../../components/layout/Header";
import LabChatConversation from "./LabChatConversation";

export default function LabChatPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const status = useAuthStore(state => state.status);
  const session = useAuthStore(state => state.session);
  return <><Header /><main className="mx-auto min-h-[60vh] w-full max-w-2xl px-4 py-8">
    <Link className="mb-5 inline-block text-sm text-gray-600" to="/search">← 연구실 탐색</Link>
    {status === "authenticated" ? <LabChatConversation key={session + ":" + location.key} params={params} session={session} /> :
      status === "loading" ? <p role="status">로그인을 확인하고 있어요.</p> :
      <p>연구실에 대해 질문하려면 <Link className="font-bold text-brand-600" to="/login">로그인</Link>해 주세요.</p>}
  </main></>;
}
