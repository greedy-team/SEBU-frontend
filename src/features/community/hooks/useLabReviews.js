import { useEffect, useRef, useState } from "react";
import { getLabReviews } from "../api/communityApi";
import laboratoriesSnapshot from "../../../data/laboratories.json";
import reviewsSnapshot from "../../../data/reviews.json";

const PAGE_SIZE = 20;

// 이번 접속에서 서버로 받은 첫 페이지 (연구실 id → 응답). 다시 들어오면 바로 보여 줌.
const serverCache = new Map();

/**
 * 바로 보여 줄 후기 첫 페이지.
 * 이번 접속에서 서버로 받은 값이 있으면 그것을, 없으면 빌드 때 넣어 둔 저장본을 씀.
 * 저장본의 reviewedByMe는 알 수 없어서 false (작성 화면에서는 쓰지 않음).
 */
function getInstantFirstPage(laboratoryId) {
  const cached = serverCache.get(String(laboratoryId));
  if (cached) return cached;

  const lab = laboratoriesSnapshot.find(
    (l) => String(l.id) === String(laboratoryId),
  );
  if (!lab) return null;

  const saved = reviewsSnapshot[lab.id];
  // 저장본에 후기가 없는데 목록에는 후기 수가 있으면 판단할 수 없으니 서버를 기다림
  if (!saved && (lab.reviewCount ?? 0) > 0) return null;

  return {
    laboratory: lab,
    reviews: saved?.reviews ?? [],
    reviewedByMe: false,
    totalElements: saved?.totalElements ?? 0,
    hasNext: saved?.hasNext ?? false,
  };
}

/**
 * 특정 연구실의 후기 목록. 랩실 정보와 reviewedByMe를 함께 받습니다.
 *
 * useSnapshot: true면 서버 응답 전에 저장본(src/data/reviews.json)을 먼저 보여 주고,
 * 서버 응답이 오면 교체합니다. 서버 요청이 실패해도 저장본이 있으면 에러 대신 유지합니다.
 * reviewedByMe로 작성 가능 여부를 판단하는 화면(후기 작성)에서는 쓰지 마세요.
 */
export function useLabReviews(laboratoryId, { useSnapshot = false } = {}) {
  const [laboratory, setLaboratory] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewedByMe, setReviewedByMe] = useState(false);
  const [totalElements, setTotalElements] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [page, setPage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState(null);

  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    const instant = useSnapshot ? getInstantFirstPage(laboratoryId) : null;

    const fetchFirstPage = async () => {
      setErrorCode(null);
      setPage(0);
      if (instant) {
        setLaboratory(instant.laboratory);
        setReviews(instant.reviews);
        setReviewedByMe(instant.reviewedByMe);
        setTotalElements(instant.totalElements);
        setHasNext(instant.hasNext);
        setIsLoading(false);
      } else {
        setIsLoading(true);
      }

      try {
        const { ok, result } = await getLabReviews(laboratoryId, {
          page: 0,
          size: PAGE_SIZE,
        });
        if (requestId !== requestIdRef.current) return;

        if (!ok || !result.success) {
          // 연구실이 없어졌으면 저장본이 있어도 알려야 함. 그 밖의 실패는 저장본 유지
          const code = result.error?.code ?? "UNKNOWN";
          if (!instant || code === "LABORATORY_NOT_FOUND") setErrorCode(code);
          return;
        }

        const data = result.data;
        // 후기 응답의 laboratory에는 id·name만 올 수 있어서, 저장본의 교수·학과 정보는 유지
        const mergedLab = { ...instant?.laboratory, ...data.laboratory };
        // reviewedByMe는 사용자별 값이라 캐시에 남기지 않음 (로그인 사용자가 바뀔 수 있음)
        serverCache.set(String(laboratoryId), {
          laboratory: mergedLab,
          reviews: data.reviews ?? [],
          reviewedByMe: false,
          totalElements: data.totalElements ?? 0,
          hasNext: data.hasNext ?? false,
        });

        setLaboratory(mergedLab);
        setReviews(data.reviews ?? []);
        setReviewedByMe(data.reviewedByMe ?? false);
        setTotalElements(data.totalElements ?? 0);
        setHasNext(data.hasNext ?? false);
        setPage(0);
      } catch {
        if (requestId === requestIdRef.current && !instant) {
          setErrorCode("NETWORK_ERROR");
        }
      } finally {
        if (requestId === requestIdRef.current) setIsLoading(false);
      }
    };

    fetchFirstPage();
  }, [laboratoryId, useSnapshot]);

  const loadMore = async () => {
    if (!hasNext) return;

    const requestId = requestIdRef.current;
    const nextPage = page + 1;

    const { ok, result } = await getLabReviews(laboratoryId, {
      page: nextPage,
      size: PAGE_SIZE,
    });
    if (requestId !== requestIdRef.current) return;
    if (!ok || !result.success) return;

    setReviews((prev) => [...prev, ...result.data.reviews]);
    setHasNext(result.data.hasNext);
    setPage(nextPage);
  };

  return {
    laboratory,
    reviews,
    reviewedByMe,
    totalElements,
    hasNext,
    isLoading,
    errorCode,
    loadMore,
  };
}
