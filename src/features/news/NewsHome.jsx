import { Link } from "react-router-dom";
import { useNewsList } from "./newsApi";
import NewsImage, { ImageLicense } from "./NewsImage";
import NewsState from "./NewsState";

export default function NewsHome() {
  const query = useNewsList({ page: 0, size: 3 });
  const articles = query.data?.items ?? [];
  return (
    <section aria-labelledby="news-home-title" className="border-y border-gray-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
        <p className="mb-3 text-xs font-extrabold tracking-widest text-brand-600">SEBU AI CURATION</p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="news-home-title" className="text-2xl font-black tracking-tight text-gray-900 md:text-3xl">AI 연구 뉴스레터</h2>
            <p className="mt-2 text-sm text-gray-600">최신 뉴스를 1분 요약으로 읽고, 관련 연구실까지 발견해보세요.</p>
          </div>
          <Link to="/news" className="text-sm font-bold text-brand-600">전체 보기 →</Link>
        </div>
        <NewsState query={query} empty={!articles.length && "아직 등록된 기사가 없어요."}>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <article key={article.id} className="rounded-3xl border border-gray-200 p-2 transition hover:border-brand-500">
                <Link to={`/news/${article.id}`} className="block rounded-2xl focus-visible:outline-brand-500">
                  <NewsImage article={article} className="aspect-[2/1] rounded-2xl" />
                  <div className="px-3 pt-4">
                    <p className="text-xs font-semibold text-gray-600">{article.sourceName}</p>
                    <h3 className="mt-1 break-keep text-lg font-extrabold text-gray-900">{article.title}</h3>
                  </div>
                </Link>
                <div className="px-3 pb-3"><ImageLicense image={article.image} /></div>
              </article>
            ))}
          </div>
        </NewsState>
      </div>
    </section>
  );
}
