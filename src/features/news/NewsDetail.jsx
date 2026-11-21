import { Link, useParams } from "react-router-dom";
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

function RelatedLaboratories({ labs }) {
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
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {labs.map((lab) => (
            <Link key={lab.id} to={`/community/labs/${lab.id}`}
              className="rounded-2xl border border-gray-100 bg-gray-50 p-5 text-left hover:border-brand-500">
              <p className="text-xs font-bold text-brand-600">{lab.department?.name} <span aria-hidden="true">→</span></p>
              <h3 className="mt-3 text-base font-extrabold">{lab.name}</h3>
              {lab.professor && <p className="mt-1 text-sm text-gray-600">{lab.professor.name} 교수</p>}
              <p className="mt-3 text-xs text-gray-600">{lab.researchFields.map((field) => `#${field}`).join("  ")}</p>
            </Link>
          ))}
        </div>
      ) : <p className="pt-5 text-sm text-gray-600">이 기사와 연결된 연구실이 아직 없어요.</p>}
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
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
          <div>
            <NewsState query={query}>
              {article && (
                <article className={panel}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-extrabold tracking-wider text-brand-600">{article.sourceName} / {article.publishedDate}</p>
                    {!preview && <a href={article.originalUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-brand-200 px-3 py-2 text-sm font-bold text-brand-600">원본 뉴스 보러 가기 ↗</a>}
                  </div>
                  <h1 className="my-5 break-keep text-3xl font-black tracking-tight md:text-4xl">{article.title}</h1>
                  <div className="flex flex-wrap items-center gap-2 border-y border-gray-100 py-4">
                    <span className="mr-2 text-sm font-bold">키워드</span>
                    {article.keywords.map((word) => <span key={word} className="rounded-full border border-gray-200 px-3 py-1 text-sm text-gray-700">#{word}</span>)}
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
        {article && <RelatedLaboratories labs={article.recommendedLaboratories} />}
      </main>
    </div>
  );
}
