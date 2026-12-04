import { newsEnabled } from "../features/news/newsApi";
import { labChatEnabled } from "../features/labchat/LabChatLink";

// 헤더(데스크톱)와 햄버거 서랍(모바일)이 같이 쓰는 메뉴 목록
export const NAV_ITEMS = [
  { to: "/search", label: "연구실 탐색하기" },
  { to: "/colleges", label: "단과대별 보기" },
  // 커뮤니티는 MVP 범위에서 제외
  { to: "/community/labs", label: "랩실 후기" },
  ...(newsEnabled ? [{ to: "/news", label: "뉴스레터" }] : []),
  ...(labChatEnabled ? [{ to: "/lab-chat", label: "AI 연구실 찾기" }] : []),
];
