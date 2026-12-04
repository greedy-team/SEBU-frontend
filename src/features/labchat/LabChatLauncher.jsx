import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { labChatEnabled } from "./LabChatLink";
import LabChatConversation from "./LabChatConversation";

function ChatPanel({ entry, session, status, from }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef(null);
  const launcher = useRef(null);
  const params = new URLSearchParams({ entry });

  useEffect(() => {
    const panel = dialog.current;
    if (!open) {
      if (panel.open) panel.close();
      return;
    }
    panel.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.querySelector("textarea")?.focus();
    return () => { document.body.style.overflow = overflow; };
  }, [open]);

  function close() {
    setOpen(false);
    launcher.current?.focus();
  }

  return <>
    <button ref={launcher} type="button" onClick={() => setOpen(true)}
      aria-label="연구실 추천 챗봇 열기" aria-haspopup="dialog" aria-expanded={open}
      className="fixed right-5 bottom-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-brand-500 text-white shadow-lg transition hover:bg-brand-600 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
        <path d="M8 10h8M8 14h5" />
      </svg>
    </button>
    <dialog ref={dialog} aria-label="연구실 추천 챗봇" onCancel={close} onClose={close}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
      className="fixed inset-auto right-3 bottom-3 m-0 h-[min(700px,calc(100dvh-24px))] max-h-none w-[calc(100vw-24px)] max-w-[440px] overflow-hidden rounded-3xl border-0 bg-gray-50 p-0 text-gray-900 shadow-2xl backdrop:bg-black/25 sm:right-5 sm:bottom-5">
      <div className="flex h-full min-w-0 flex-col p-4 text-sm leading-relaxed">
        <div className="mb-2 flex shrink-0 justify-end">
          <button type="button" onClick={close} aria-label="챗봇 닫기"
            className="flex h-8 w-8 items-center justify-center rounded-full text-xl text-gray-600 hover:bg-gray-200">×</button>
        </div>
        {status === "authenticated" ? <LabChatConversation params={params} session={session} compact /> :
          status === "loading" ? <p role="status">로그인을 확인하고 있어요.</p> :
          <p className="px-2">연구실 추천을 받으려면 <Link to="/login" state={{ from }} className="font-bold text-brand-600">로그인</Link>해 주세요.</p>}
      </div>
    </dialog>
  </>;
}

export default function LabChatLauncher() {
  const location = useLocation();
  const session = useAuthStore(state => state.session);
  const status = useAuthStore(state => state.status);
  if (!labChatEnabled || location.pathname === "/login" || location.pathname === "/lab-chat") return null;
  return <ChatPanel key={session + ":" + location.key} session={session} status={status}
    entry={location.pathname === "/mypage" ? "MYPAGE" : "SEARCH"} from={location.pathname + location.search} />;
}
