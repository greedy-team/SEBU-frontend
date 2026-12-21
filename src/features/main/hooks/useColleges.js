import { useQuery } from "@tanstack/react-query";
import { fetchColleges } from "../api/mainApi";
import collegesSnapshot from "../../../data/colleges.json";

export const COLLEGES_KEY = ["colleges"];

// 연구실 목록과 같은 방식: 저장본을 먼저 보여 주고 서버 응답이 오면 교체.
// 서버 요청이 실패해도 저장본이 있으면 에러 대신 그대로 보여 줌.
export function useColleges() {
  const { data: colleges = [], status } = useQuery({
    queryKey: COLLEGES_KEY,
    queryFn: fetchColleges,
    initialData: collegesSnapshot,
    initialDataUpdatedAt: 0,
    staleTime: 1000 * 60 * 60, // 1시간 (연구실 목록과 동일)
  });

  if (colleges.length > 0) return { colleges, status: "success" };
  return { colleges, status: status === "pending" ? "loading" : status };
}
