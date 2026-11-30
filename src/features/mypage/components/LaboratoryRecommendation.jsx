import { Link } from "react-router-dom";
import { REVIEW_EVALUATIONS, REVIEW_TAG } from "../../../constants/labReview";
import { useLaboratoryRecommendation } from "../hooks/useLaboratoryRecommendation";

const choiceStyle = "block cursor-pointer rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 peer-checked:border-blue-500 peer-checked:bg-blue-50 peer-checked:text-blue-800 peer-focus-visible:outline-2 peer-focus-visible:outline-blue-500";
const buttonStyle = "rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

export default function LaboratoryRecommendation({ preference, recommendation }) {
  const { selection, changed, phase, error, retryBlocked, result, update, save, retry } =
    useLaboratoryRecommendation(preference, recommendation);
  const busy = phase !== "idle";
  const readyToSave = REVIEW_EVALUATIONS.every(({ field }) => selection[field]);
  const retryDisabled = busy || retryBlocked;

  function toggleTag(tag) {
    const tags = new Set(selection.tags);
    if (tags.has(tag)) tags.delete(tag);
    else tags.add(tag);
    update("tags", [...tags].sort());
  }

  return (
    <section className="mt-6 space-y-4" aria-labelledby="lab-preference-heading">
      <form onSubmit={(event) => { event.preventDefault(); save(); }}
        className="space-y-5 rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
        <div>
          <h2 id="lab-preference-heading" className="font-bold text-gray-900">내 연구실 선호</h2>
          <p className="mt-1 text-sm text-gray-600">원하는 연구 환경을 선택하면 실제 후기를 바탕으로 추천해 드려요.</p>
        </div>
        {REVIEW_EVALUATIONS.map(({ field, label, options }) => (
          <fieldset key={field} disabled={busy}>
            <legend className="mb-2 text-sm font-semibold text-gray-900">선호하는 {label}</legend>
            <div className="flex flex-wrap gap-2">
              {Object.entries(options).map(([value, text]) => (
                <label key={value}>
                  <input type="radio" name={field} value={value} required className="peer sr-only"
                    checked={selection[field] === value} onChange={() => update(field, value)} />
                  <span className={choiceStyle}>{text}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <fieldset disabled={busy}>
          <legend className="mb-2 text-sm font-semibold text-gray-900">중요하게 생각하는 점 <span className="font-normal text-gray-500">(선택)</span></legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(REVIEW_TAG).map(([tag, label]) => (
              <label key={tag}>
                <input type="checkbox" className="peer sr-only"
                  checked={selection.tags.includes(tag)} onChange={() => toggleTag(tag)} />
                <span className={choiceStyle}>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" disabled={!readyToSave || retryDisabled}
          className={buttonStyle + " bg-blue-600 text-white enabled:hover:bg-blue-700"}>
          {phase === "saving" ? "저장 중…" : "선호 저장"}
        </button>
        {preference && changed && <p className="text-sm text-gray-600">바뀐 선택을 저장하면 다시 추천받을 수 있어요.</p>}
        {error && !preference && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </form>

      {preference && (
        <section aria-labelledby="lab-recommendation-heading"
          className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
          <h2 id="lab-recommendation-heading" className="font-bold text-gray-900">이런 연구실을 추천해요</h2>
          {phase === "generating" ? (
            <p role="status" className="mt-2 text-sm text-gray-600">후기를 분석하고 있어요</p>
          ) : result?.status === "READY" ? (
            <RecommendationCard result={result} preference={preference} />
          ) : result?.status === "NO_MATCH" ? (
            <p className="mt-2 text-sm text-gray-600">{result.recommendationReason}</p>
          ) : !changed && (
            <button type="button" onClick={retry} disabled={retryDisabled}
              className={buttonStyle + " mt-3 border border-blue-200 text-blue-700 enabled:hover:bg-blue-50"}>
              {error ? "추천 다시 시도" : "저장한 선호로 추천받기"}
            </button>
          )}
          {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
        </section>
      )}
    </section>
  );
}

function RecommendationCard({ result, preference }) {
  const { laboratory, reviewSummary, summaryEvidence, recommendationReason, analyzedReviewCount, totalReviewCount } = result;
  const selectedOptions = [
    ...REVIEW_EVALUATIONS.map(({ field, label, options }) => ({
      field, value: preference[field], label: label + " · " + options[preference[field]],
    })),
    ...preference.tags.map((value) => ({ field: "tags", value, label: REVIEW_TAG[value] })),
  ];
  return (
    <article className="mt-3 space-y-4 rounded-xl border border-gray-100 bg-gray-50 p-4 sm:p-5">
      <div>
        <h3 className="break-words text-lg font-bold text-gray-900">{laboratory.name}</h3>
        <p className="mt-1 text-sm text-gray-600">{laboratory.professor.name} · {laboratory.department.name}</p>
        <p className="mt-1 text-sm text-gray-600">전체 후기 {totalReviewCount}건 중 {analyzedReviewCount}건 분석</p>
      </div>
      <div>
        <h4 className="text-sm font-semibold text-gray-900">후기 요약</h4>
        {analyzedReviewCount === 1 && (
          <p className="mt-1 text-sm text-gray-600">후기 한 건을 요약했어요. 참여 시기나 맡은 일에 따라 경험이 다를 수 있어요.</p>
        )}
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed text-gray-700">
          {reviewSummary.map((sentence, index) => <li key={index}>{sentence}</li>)}
        </ul>
      </div>
      <div>
        <h4 className="text-sm font-semibold text-gray-900">추천 이유</h4>
        <p className="mt-1 break-words text-sm leading-relaxed text-gray-700">{recommendationReason}</p>
      </div>
      {Array.isArray(result.matchedPreferences) && (
        <div>
          <h4 className="text-sm font-semibold text-gray-900">내 조건과 일치한 후기 수</h4>
          <dl className="mt-1 space-y-1 text-sm text-gray-700">
            {selectedOptions.map(({ field, value, label }) => {
              const match = result.matchedPreferences.find((item) => item.field === field && item.value === value);
              return (
                <div key={field + value} className="flex justify-between gap-3">
                  <dt>{label}</dt><dd className="shrink-0">{analyzedReviewCount}건 중 {match?.reviewIds.length ?? 0}건</dd>
                </div>
              );
            })}
          </dl>
        </div>
      )}
      {summaryEvidence?.length > 0 && (
        <details className="text-sm text-gray-600">
          <summary className="cursor-pointer font-medium text-gray-700">요약에 사용한 후기</summary>
          <ul className="mt-2 space-y-1">
            {summaryEvidence.map(({ sentenceIndex, reviewIds }) => (
              <li key={sentenceIndex}>{sentenceIndex + 1}번째 문장 · 후기 {reviewIds.map((id) => "#" + id).join(", ")}</li>
            ))}
          </ul>
        </details>
      )}
      <Link to={`/community/labs/${laboratory.id}`}
        className="inline-block text-sm font-semibold text-blue-700 hover:underline">연구실과 후기 보기 →</Link>
    </article>
  );
}
