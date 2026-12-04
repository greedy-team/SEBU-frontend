import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import client from "../../api/client";
import { useAuthStore } from "../../store/authStore";
import Header from "../../components/layout/Header";
import { BookmarkedLabDetailModal } from "../../components/common/LabDetailModal";
import { useLaboratoriesQuery } from "../../api/queries/laboratories";

const examples = {
  SEARCH: "카메라 영상으로 보행자를 인식하는 연구와 가장 가까운 연구실은 어디야?",
  NEWS: "이 기사와 이 연구실은 어떤 연구 분야가 겹쳐?",
  MYPAGE: "내 선호 중 이 연구실의 후기에서 확인되는 조건은 뭐야?",
};
const kinds = { RESEARCH_FIELD: "등록 연구 분야", LAB_DESCRIPTION: "연구실 소개", LAB_PROFILE: "연구실 정보",
  REVIEW_COUNTS: "후기 선택 항목", REVIEW_TEXT: "학생 후기", ARTICLE_FIELD: "기사 연결 분야" };
const btn = "rounded-lg bg-brand-500 px-4 py-2 font-semibold text-white hover:bg-brand-600 disabled:opacity-50";

function LabCard({ id, close }) {
  const query = useLaboratoriesQuery();
  const lab = query.data?.find(item => String(item.id) === String(id));
  if (lab) return <BookmarkedLabDetailModal lab={lab} onClose={close} />;
  return <div role="status" className="my-3">{query.isPending ? "연구실 카드를 불러오는 중이에요." : "연구실 카드를 불러올 수 없어요."} <button onClick={close}>닫기</button></div>;
}

function Conversation({ params, session }) {
  const entry = params.get("entry") || "SEARCH";
  const laboratoryId = Number(params.get("lab")) || undefined;
  const articleId = Number(params.get("article")) || undefined;
  const starter = params.has("similar") ? "이 연구실과 연구 주제가 가장 비슷한 다른 연구실을 찾아줘." : examples[entry] || examples.SEARCH;
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selected, select] = useState(null);
  const inflight = useRef(null);
  const retry = useRef(null);
  const input = useRef(null);
  useEffect(() => () => inflight.current?.abort(), []);
  function reset() {
    inflight.current?.abort(); inflight.current = null; retry.current = null;
    setQuestion(""); setError(""); setTurns([]); select(null); setBusy(false);
    input.current?.focus();
  }
  async function submit(event) {
    event.preventDefault();
    const value = question.trim();
    if (!value || inflight.current) return;
    const controller = new AbortController();
    inflight.current = controller;
    const previous = turns.at(-1)?.result;
    const body = retry.current?.question === value ? retry.current : {
      ...(previous ? { sessionId: previous.sessionId, expectedTurn: previous.turn } : { entry, laboratoryId, articleId }),
      messageId: crypto.randomUUID(), question: value,
    };
    retry.current = body;
    setBusy(true); setError("");
    try {
      const response = await client.post("/users/me/lab-chat/messages", body, { signal: controller.signal, session, timeout: 125000 });
      if (controller.signal.aborted || session !== useAuthStore.getState().session) return;
      setTurns(old => [...old, { question: value, result: response.data.data }]);
      setQuestion(""); retry.current = null;
    } catch (err) {
      if (!controller.signal.aborted && session === useAuthStore.getState().session)
        setError(err.response?.data?.error?.message || "답변을 받지 못했어요. 다시 시도해 주세요.");
    } finally {
      if (inflight.current === controller) { inflight.current = null; setBusy(false); }
    }
  }
  return <>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-bold">AI로 연구실 찾기</h1>
      {(turns.length > 0 || error) && <button onClick={reset} className="font-semibold text-brand-600">새 대화</button>}
    </div>
    {turns.length === 0 && <button type="button" className="mb-4 rounded-xl bg-brand-50 px-4 py-3 text-left text-brand-700"
      onClick={() => { setQuestion(starter); input.current?.focus(); }}>{starter}</button>}
    <div aria-live="polite">{turns.map(({ question: asked, result }) => <section key={result.turn} className="mb-5">
      <p className="ml-auto mb-3 w-fit max-w-full break-words rounded-2xl bg-brand-50 px-4 py-3">{asked}</p>
      <p>{result.answer}</p>
      {result.matches.map(match => <article key={match.laboratoryId} className="mt-3 rounded-2xl bg-white p-4">
        <button onClick={() => select(match.laboratoryId)} className="text-left font-bold text-brand-600">{match.name} →</button>
        <p className="mt-2 break-words">{match.reason}</p>
        <details className="mt-2 text-sm text-gray-600"><summary className="cursor-pointer">추천 근거</summary>
          {result.sources.filter(s => match.evidenceRefs.includes(s.ref)).map(s => <p key={s.ref} className="mt-2 break-words"><strong>{s.laboratoryId !== match.laboratoryId && "기준 연구실 · "}{kinds[s.kind]}</strong> · {s.excerpt}</p>)}
        </details>
      </article>)}
      {result.clarification && <p className="mt-2">{result.clarification}</p>}
    </section>)}</div>
    {selected && <LabCard id={selected} close={() => select(null)} />}
    <form onSubmit={submit} className="rounded-2xl bg-white p-4">
      <label htmlFor="lab-question" className="mb-2 block font-semibold">{turns.length ? "이어서 질문하기" : "궁금한 연구 주제나 조건"}</label>
      <textarea id="lab-question" ref={input} value={question} maxLength={500} rows={2} disabled={busy}
        onChange={event => setQuestion(event.target.value)} placeholder="어떤 연구를 해보고 싶나요?"
        className="w-full rounded-lg border border-gray-300 p-3 focus:outline-brand-500" />
      <div className="mt-2 flex items-center justify-end gap-3">{busy && <span role="status">근거를 확인하고 있어요…</span>}
        <button className={btn} disabled={busy || !question.trim()}>{error ? "다시 보내기" : "보내기"}</button></div>
      {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
    </form>
  </>;
}
export default function LabChatPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const status = useAuthStore(state => state.status);
  const session = useAuthStore(state => state.session);
  return <><Header /><main className="mx-auto min-h-[60vh] w-full max-w-2xl px-4 py-8">
    <Link className="mb-5 inline-block text-sm text-gray-600" to="/search">← 연구실 탐색</Link>
    {status === "authenticated" ? <Conversation key={session + ":" + location.key} params={params} session={session} /> :
      status === "loading" ? <p role="status">로그인을 확인하고 있어요.</p> :
      <p>연구실에 대해 질문하려면 <Link className="font-bold text-brand-600" to="/login">로그인</Link>해 주세요.</p>}
  </main></>;
}
