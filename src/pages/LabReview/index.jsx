import { Link, useParams } from "react-router-dom";
import { useViewEvent } from "../../usage/useViewEvent";
import Header from "../../components/layout/Header";
import ReviewCard from "../../features/community/components/ReviewCard";
import ReviewTagSummary from "../../features/community/components/ReviewTagSummary";
import { useLabReviews } from "../../features/community/hooks/useLabReviews";

function LabReviewPage() {
  const { laboratoryId } = useParams();

  const {
    laboratory,
    reviews,
    reviewedByMe,
    totalElements,
    hasNext,
    isLoading,
    errorCode,
    loadMore,
  } = useLabReviews(laboratoryId, { useSnapshot: true });
  useViewEvent('sebu_reviews_viewed', { laboratory_id: laboratoryId, review_count: totalElements }, !isLoading && !errorCode && Boolean(laboratory));

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="mx-auto max-w-3xl px-4 py-8">
        <Link
          to="/community/labs"
          className="inline-flex items-center gap-1 text-sm text-gray-500 transition-colors hover:text-gray-900"
        >
          <span aria-hidden="true">‹</span> 랩실 후기로 돌아가기
        </Link>

        {isLoading && (
          <p className="py-24 text-center text-sm text-gray-400">
            불러오는 중이에요…
          </p>
        )}

        {!isLoading && errorCode === "LABORATORY_NOT_FOUND" && (
          <div className="mt-4 rounded-card border border-gray-200 bg-white px-5 py-24 text-center">
            <p className="text-sm font-bold text-gray-900">
              연구실을 찾을 수 없어요
            </p>
            <p className="mt-1.5 text-sm text-gray-400">
              삭제되었거나 주소가 잘못되었어요.
            </p>
          </div>
        )}

        {!isLoading && errorCode && errorCode !== "LABORATORY_NOT_FOUND" && (
          <p className="py-24 text-center text-sm text-gray-500">
            후기를 불러오지 못했어요.
          </p>
        )}

        {!isLoading && laboratory && (
          <>
            {/* 연구실 정보 */}
            <section className="mt-4 rounded-card border border-gray-200 bg-white p-6">
              <h1 className="text-xl font-bold text-gray-900">
                {laboratory.name}
              </h1>

              {/*
                후기 응답의 laboratory에는 id·name만 담겨 올 수 있습니다.
                명세 §6.5는 professor·college·department도 포함한다고 되어 있지만
                실서버는 아직 이름만 내려주고 있어, 없을 때를 견디게 둡니다.
              */}
              {(laboratory.professor?.name || laboratory.department?.name) && (
                <p className="mt-1.5 text-sm text-gray-500">
                  {[
                    laboratory.professor?.name &&
                      `${laboratory.professor.name} 교수`,
                    laboratory.department?.name,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}

              {laboratory.college?.name && (
                <p className="mt-0.5 text-xs text-gray-400">
                  {laboratory.college.name}
                </p>
              )}
            </section>

            <ReviewTagSummary reviews={reviews} />

            {/* 후기 목록 */}
            <section className="mt-4 rounded-card border border-gray-200 bg-white">
              <div className="flex items-center border-b border-gray-100 px-5 py-4">
                <h2 className="text-sm font-bold text-gray-900">
                  후기
                  <span className="ml-1.5 font-medium text-gray-400">
                    {totalElements}개
                  </span>
                </h2>
                <span className="ml-auto text-xs text-gray-300">최신순</span>
              </div>

              {reviews.length === 0 ? (
                <p className="px-5 py-16 text-center text-sm text-gray-400">
                  아직 후기가 없어요. 첫 후기를 남겨보세요!
                </p>
              ) : (
                <>
                  <ul className="divide-y divide-gray-100">
                    {reviews.map((review) => (
                      <ReviewCard key={review.id} review={review} />
                    ))}
                  </ul>

                  {hasNext && (
                    <button
                      type="button"
                      onClick={loadMore}
                      className="w-full border-t border-gray-100 py-4 text-sm font-medium text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-900"
                    >
                      후기 더 보기
                    </button>
                  )}
                </>
              )}
            </section>

            {/* 후기 작성 — 한 연구실에 하나만 쓸 수 있습니다. (명세 §6.7) */}
            <div className="mt-4 text-center">
              {reviewedByMe ? (
                <p className="text-sm text-gray-400">
                  이미 이 연구실에 후기를 남겼어요.
                </p>
              ) : (
                <Link
                  to={`/community/labs/${laboratory.id}/write`}
                  className="inline-flex h-11 items-center rounded-full bg-brand-500 px-6 text-sm font-bold text-white transition-all hover:brightness-95"
                >
                  후기 작성
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default LabReviewPage;
