import { useQuery } from "@tanstack/react-query";
import { fetchLaboratories } from "../labApi";
import { queryClient } from "../queryClient";
import laboratoriesSnapshot from "../../data/laboratories.json";

export const LABORATORIES_KEY = ["laboratories"];

// 연구실 목록 조회 (Search, 단과대별, 랩실평가 공용)
//
// 서버가 절전 상태면 첫 응답까지 30초 넘게 걸려서,
// 빌드 때 넣어 둔 공개 데이터(src/data/laboratories.json)를 먼저 보여 줍니다.
// - initialDataUpdatedAt: 0 → 처음부터 오래된 데이터로 취급해 바로 서버에 다시 요청
// - 서버 응답이 오면 최신 데이터(개인별 북마크 포함)로 바뀜
// - 서버 요청이 실패해도 보여 줄 데이터가 있으면 에러 화면 대신 목록을 유지
// 데이터 갱신: npm run snapshot
export function useLaboratoriesQuery() {
  const query = useQuery({
    queryKey: LABORATORIES_KEY,
    queryFn: fetchLaboratories,
    initialData: laboratoriesSnapshot,
    initialDataUpdatedAt: 0,
    meta: { silentRefresh: true }, // 뒤에서 갱신할 때 "업데이트 중" 알림을 띄우지 않음
    staleTime: 1000 * 60 * 60, // 1시간
  });

  return query.data ? { ...query, error: null } : query;
}

// 지금 보이는 목록이 아직 서버 응답이 아닌 저장본인지
// (저장본의 bookmarked는 모두 false라서 로그인 사용자 북마크 판단에 쓰면 안 됨)
export function isLaboratoriesSnapshot() {
  return queryClient.getQueryState(LABORATORIES_KEY)?.dataUpdatedAt === 0;
}

// 북마크 변경 시 캐시에서 해당 연구실 하나만 수정 (재요청 없음)
// 마이페이지 응답은 id가 문자열, 목록은 숫자라서 String으로 비교
// 저장본을 고친 경우에는 갱신 시각을 그대로 둬서 서버 데이터를 다시 받게 함
export function updateLabBookmarkCache(labId, bookmarked) {
  const updatedAt = isLaboratoriesSnapshot() ? 0 : undefined;
  queryClient.setQueryData(
    LABORATORIES_KEY,
    (old) =>
      old?.map((lab) =>
        String(lab.id) === String(labId)
          ? {
              ...lab,
              bookmarked,
              bookmarkCount: lab.bookmarkCount + (bookmarked ? 1 : -1),
            }
          : lab,
      ),
    { updatedAt },
  );
}
