import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Header from "../../components/layout/Header";
import SearchBar from "../search/components/SearchBar";
import NewsImage, { ImageLicense } from "./NewsImage";
import NewsState from "./NewsState";
import { useNewsList } from "./newsApi";

const TABS = [
  ["all", "전체"],
  ["AI_DATA", "AI · 데이터"],
  ["ROBOTICS", "로보틱스"],
  ["BIO_HEALTH", "바이오 · 헬스"],
  ["COMMUNICATION_SYSTEMS", "통신 · 시스템"],
];

function NewsSearch({ keyword, onSearch }) {
  const [input, setInput] = useState(keyword);
  return (
    <SearchBar
      value={input}
      onChange={setInput}
      onSearch={() => onSearch(input.trim())}
      placeholder="기사 제목 또는 키워드로 검색"
      label="기사 검색"
      maxLength={100}
    />
  );
}

export default function NewsList() {
  const [params, setParams] = useSearchParams();
  const [tab, label] = TABS.find(([code]) => code === params.get("tab")) ?? TABS[0];
  const keyword = (params.get("q") ?? "").trim().slice(0, 100);
  const parsedPage = Number(params.get("page") ?? 0);
  const page = Number.isSafeInteger(parsedPage) && parsedPage >= 0 && parsedPage <= 2147483647 ? parsedPage : 0;
  const size = 20;
  const query = useNewsList({ page, size, ...(tab === "all" ? {} : { category: tab }), ...(keyword ? { q: keyword } : {}) });
  const articles = query.data?.items ?? [];
  const total = query.data?.totalElements ?? 0;
  function changeFilters(nextTab, nextKeyword, nextPage = 0) {
    setParams({
      ...(nextTab === "all" ? {} : { tab: nextTab }),
      ...(nextKeyword ? { q: nextKeyword } : {}),
      ...(nextPage ? { page: nextPage } : {}),
    });
  }

  function changePage(next) {
    changeFilters(tab, keyword, next);
    window.scrollTo({ top: 0 });
  }
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-8 md:px-6">
        <div className="mb-6">
          <NewsSearch key={keyword} keyword={keyword} onSearch={(next) => changeFilters(tab, next)} />
        </div>
        <nav aria-label="기사 연구 분야" className="flex flex-wrap gap-x-6 gap-y-3 border-b border-gray-200 pb-4">
          {TABS.map(([code, name]) => (
            <button key={code} type="button" onClick={() => changeFilters(code, keyword)}
              aria-pressed={code === tab} className={`text-sm font-bold ${code === tab ? "text-brand-600" : "text-gray-600"}`}>{name}</button>
          ))}
        </nav>
        <div className="mt-8 flex items-end justify-between border-b border-gray-900 pb-4">
          <div>
            <p className="text-xs font-extrabold tracking-widest text-brand-600">LATEST STORIES</p>
            <h1 className="mt-1 text-2xl font-black text-gray-900">{label} 최신 기사</h1>
          </div>
          {query.isSuccess && <span className="text-xs font-semibold text-gray-600">{total}개 기사</span>}
        </div>
        <NewsState query={query} empty={!articles.length && (keyword ? "검색 결과가 없어요." : "이 목록에 표시할 기사가 없어요.")}>
          {articles.map((article) => (
            <article key={article.id} className="border-b border-gray-200 py-5">
              <Link to={`/news/${article.id}`} className="group grid gap-4 sm:grid-cols-[190px_minmax(0,1fr)] sm:gap-6">
                <NewsImage article={article} className="aspect-[1.6] rounded-lg" />
                <div className="flex flex-col justify-center">
                  <p className="text-xs font-bold text-brand-600">{article.sourceName} · {article.publishedDate}</p>
                  <h2 className="mt-1 break-keep text-xl font-black text-gray-900 group-hover:text-brand-600">{article.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-gray-700">{article.excerpt}</p>
                  {article.researchFields.length > 0 && (
                    <p className="mt-3 text-xs font-semibold text-gray-600">AI 분석 분야 · {article.researchFields.map((field) => field.name).join(" / ")}</p>
                  )}
                </div>
              </Link>
              {article.image?.licenseUrl && <div className="mt-2"><ImageLicense image={article.image} /></div>}
            </article>
          ))}
        </NewsState>
        {(page > 0 || query.data?.hasNext) && (
          <nav aria-label="기사 페이지" className="mt-6 flex items-center justify-center gap-5 text-sm">
            <button type="button" disabled={page === 0} onClick={() => changePage(page - 1)} className="font-bold text-brand-600 disabled:text-gray-400">이전</button>
            <span>{page + 1}</span>
            <button type="button" disabled={!query.data?.hasNext} onClick={() => changePage(page + 1)} className="font-bold text-brand-600 disabled:text-gray-400">다음</button>
          </nav>
        )}
      </main>
    </div>
  );
}
