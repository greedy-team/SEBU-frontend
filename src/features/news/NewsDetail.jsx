import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useLaboratoriesQuery } from "../../api/queries/laboratories";
import { BookmarkedLabDetailModal } from "../../components/common/LabDetailModal";
import Header from "../../components/layout/Header";
import NewsState from "./NewsState";
import { useNewsDetail, useNewsList } from "./newsApi";

const panel = "rounded-3xl border border-gray-200 bg-white p-5 md:p-8";

function OtherArticles({ id }) {
  const query = useNewsList({ page: 0, size: 5, excludeArticleId: id });
  const articles = query.data?.items ?? [];
  return (
    <aside className={panel}>
      <h2 className="border-b border-gray-900 pb-3 text-lg font-black">다른 기사</h2>
      <NewsState query={query} empty={!articles.length && "다른 기사가 아직 없어요."}>
        {articles.map((article) => (
          <Link key={article.id} to={`/news/${article.id}`} className="block border-b border-gray-100 py-4 last:border-0 hover:text-brand-600">
            <span className="text-xs font-bold text-brand-600">{article.sourceName}</span>
            <p className="my-1 font-bold">{article.title}</p>
            <time className="text-xs text-gray-600">{article.publishedDate}</time>
          </Link>
        ))}
      </NewsState>
    </aside>
  );
}

function RelatedLaboratoryDetails({ selectedLab, onClose }) {
  const query = useLaboratoriesQuery();
  const lab = query.data?.find((item) => String(item.id) === String(selectedLab.id));

  if (lab) return <BookmarkedLabDetailModal lab={lab} onClose={onClose} />;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={selectedLab.name}
        className="w-full max-w-md rounded-2xl bg-white p-6"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-bold">{selectedLab.name}</h2>
          <button autoFocus type="button" onClick={onClose} aria-label="닫기" className="text-gray-600">✕</button>
        </div>
        {query.isPending ? (
          <p role="status" className="mt-4 text-sm text-gray-600">연구실 정보를 불러오는 중이에요.</p>
        ) : query.isError ? (
          <div role="alert" className="mt-4 text-sm text-gray-600">
            <p>연구실 정보를 불러오지 못했어요.</p>
            <button type="button" onClick={() => query.refetch()} className="mt-3 font-bold text-brand-600">다시 시도</button>
          </div>
        ) : (
          <p className="mt-4 text-sm text-gray-600">현재 연구실 목록에서 이 연구실을 찾을 수 없어요.</p>
        )}
      </div>
    </div>
  );
}

function RecommendationEvidence({ matches, researchFields, originalUrl }) {
  if (!matches.length) {
    return (
      <p className="px-4 pb-4 text-sm leading-relaxed text-gray-600 [overflow-wrap:anywhere] sm:px-5">
        {researchFields.map((field) => `#${field}`).join("  ")}
      </p>
    );
  }

  return (
    <div className="space-y-4 border-t border-gray-200 px-4 py-4 sm:px-5">
      <p className="text-sm font-bold text-gray-900">추천 이유</p>
      {matches.map((match) => (
        <div key={match.fieldId} className="space-y-2 break-keep [overflow-wrap:anywhere]">
          <p className="text-sm font-bold leading-snug text-brand-700">{match.fieldName}</p>
          <p className="text-sm leading-relaxed text-gray-700">{match.reason}</p>
          {match.excerpt ? (
            <figure className="rounded-xl border border-gray-200 bg-white p-3">
              <figcaption className="text-xs font-bold text-gray-600">
                원문 근거 · 수집 본문 {match.paragraphNumber}번째 문단 발췌
              </figcaption>
              <blockquote cite={originalUrl} className="mt-2 text-sm leading-relaxed text-gray-700 [overflow-wrap:anywhere]">
                {match.excerpt}
              </blockquote>
            </figure>
          ) : (
            <p className="text-sm text-gray-600">저장된 원문 근거가 없어요.</p>
          )}
        </div>
      ))}
    </div>
  );
}

function RelatedLaboratories({ labs, evidenceByLab, originalUrl }) {
  const [selectedLab, setSelectedLab] = useState(null);
  const opener = useRef(null);
  const closeLab = () => {
    setSelectedLab(null);
    opener.current?.focus();
  };

  return (
    <section aria-labelledby="related-labs" className={`mt-6 ${panel}`}>
      <div className="flex items-end justify-between border-b border-gray-900 pb-4">
        <div>
          <p className="text-xs font-extrabold tracking-widest text-brand-600">AI LAB MATCH</p>
          <h2 id="related-labs" className="mt-1 text-2xl font-black">추천 연구실</h2>
        </div>
        <span className="text-sm text-gray-600">{labs.length}개 추천</span>
      </div>
      {labs.length ? (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {labs.map((lab) => (
            <article key={lab.id} className="min-w-0 rounded-2xl border border-gray-200 bg-gray-50">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={(event) => {
                  opener.current = event.currentTarget;
                  setSelectedLab(lab);
                }}
                className="block w-full rounded-2xl p-4 text-left hover:bg-white focus-visible:outline-2 focus-visible:outline-brand-500 sm:p-5"
              >
                <span className="block break-keep text-sm font-bold text-brand-600 [overflow-wrap:anywhere]">
                  {lab.department?.name} <span aria-hidden="true">→</span>
                </span>
                <span className="mt-2 block break-keep text-base font-extrabold leading-snug [overflow-wrap:anywhere]">{lab.name}</span>
                {lab.professor && (
                  <span className="mt-1 block break-keep text-sm text-gray-600 [overflow-wrap:anywhere]">{lab.professor.name} 교수</span>
                )}
              </button>
              <RecommendationEvidence
                matches={evidenceByLab?.[lab.id] ?? []}
                researchFields={lab.researchFields}
                originalUrl={originalUrl}
              />
            </article>
          ))}
        </div>
      ) : <p className="pt-5 text-sm text-gray-600">이 기사와 연결된 연구실이 아직 없어요.</p>}
      {selectedLab && <RelatedLaboratoryDetails selectedLab={selectedLab} onClose={closeLab} />}
    </section>
  );
}

export default function NewsDetail() {
  const { articleId } = useParams();
  const query = useNewsDetail(articleId);
  const article = query.data;
  const preview = article?.sourceName === "SEBU 로컬 예시";
  return (
    <div className="min-h-screen bg-gray-100">
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-6">
        <Link to="/news" className="mb-5 inline-block text-sm font-bold text-brand-600">← 뉴스레터 목록으로</Link>
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <NewsState query={query}>
              {article && (
                <article className={panel}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-extrabold tracking-wider text-brand-600">{article.sourceName} / {article.publishedDate}</p>
                    {!preview && <a href={article.originalUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-brand-200 px-3 py-2 text-sm font-bold text-brand-600">원본 뉴스 보러 가기 ↗</a>}
                  </div>
                  <h1 className="my-5 break-keep text-2xl font-black leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-3xl md:text-4xl">{article.title}</h1>
                  <div className="flex flex-wrap items-center gap-2 border-y border-gray-100 py-4">
                    <span className="mr-2 text-sm font-bold">키워드</span>
                    {article.keywords.map((word) => <span key={word} className="max-w-full rounded-full border border-gray-200 px-3 py-1 text-sm text-gray-700 [overflow-wrap:anywhere]">#{word}</span>)}
                  </div>
                  <ul aria-label="세 문장 요약" className="divide-y divide-gray-100 py-2">
                    {article.summary.map((sentence, index) => (
                      <li key={index} className="flex gap-3 py-4 text-base leading-relaxed text-gray-800">
                        <span aria-hidden="true" className="font-bold text-brand-600">–</span>{sentence}
                      </li>
                    ))}
                  </ul>
                  {article.researchFields.length > 0 && (
                    <ul aria-label="연결된 연구 분야" className="space-y-2 border-t border-gray-100 py-4 text-sm text-gray-700">
                      {article.researchFields.map((field) => <li key={field.id}><strong>{field.name}</strong></li>)}
                    </ul>
                  )}
                  <div className="border-t border-gray-100 pt-4 text-xs leading-relaxed text-gray-600">
                    {preview ? "로컬 화면 확인용 예시입니다." : (
                      <>
                        <p>출처 {article.sourceName}{article.authors.length ? ` · ${article.authors.join(", ")}` : ""}</p>
                        <p>{article.originalTitle}</p>
                        {article.licenseUrl && <a href={article.licenseUrl} target="_blank" rel="noreferrer" className="font-bold text-brand-600">CC BY 4.0</a>}
                        <p>SEBU가 AI를 이용해 원문을 한국어로 요약했습니다.</p>
                        {article.image && <p>이미지 {article.image.credit} · <a className="text-brand-600" href={article.image.licenseUrl} target="_blank" rel="noreferrer">라이선스</a></p>}
                      </>
                    )}
                  </div>
                </article>
              )}
            </NewsState>
          </div>
          {/^[1-9][0-9]*$/.test(articleId) && <OtherArticles id={articleId} />}
        </div>
        {article && (
          <RelatedLaboratories
            key={article.id}
            labs={article.recommendedLaboratories}
            evidenceByLab={article.recommendationEvidence}
            originalUrl={article.originalUrl}
          />
        )}
      </main>
    </div>
  );
}
