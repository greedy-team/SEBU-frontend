// 공개 연구실·단과대 데이터를 src/data/*.json 으로 저장하는 스크립트.
// 서버가 절전 상태일 때 첫 화면을 이 파일로 먼저 그리기 위해 씁니다.
//
// 사용법: npm run snapshot
//   다른 서버에서 받으려면 SNAPSHOT_API_BASE=https://... npm run snapshot
//
// 로그인 없이 호출하므로 개인별 값(bookmarked)은 항상 false로 저장됩니다.
import { writeFile, mkdir } from "node:fs/promises";

const API_BASE = process.env.SNAPSHOT_API_BASE ?? "https://www.sebu.kr/api/v1";
const OUT_DIR = new URL("../src/data/", import.meta.url);

async function getData(path) {
  const response = await fetch(`${API_BASE}${path}`, {
    signal: AbortSignal.timeout(120_000), // 서버 기동에 30초 넘게 걸릴 수 있음
  });
  if (!response.ok) {
    throw new Error(`${path} 요청 실패: HTTP ${response.status}`);
  }
  const body = await response.json();
  if (!body.success) throw new Error(`${path} 응답 실패: ${JSON.stringify(body.error)}`);
  return body.data;
}

const { laboratories } = await getData("/laboratories");
const { colleges } = await getData("/colleges");

if (!laboratories?.length || !colleges?.length) {
  throw new Error("받은 데이터가 비어 있어 저장하지 않습니다.");
}

const publicLabs = laboratories.map((lab) => ({ ...lab, bookmarked: false }));

// 후기가 있는 연구실만 첫 페이지(20개)를 저장. 후기가 없는 연구실은
// 화면에서 laboratories.json의 reviewCount(0)로 바로 "후기 없음"을 보여 줌.
// 후기 응답에는 작성자 정보가 없음. 개인별 값(reviewedByMe)은 저장하지 않음.
const REVIEW_PAGE_SIZE = 20;
const reviews = {};
for (const lab of publicLabs.filter((l) => (l.reviewCount ?? 0) > 0)) {
  const data = await getData(
    `/laboratories/${lab.id}/reviews?page=0&size=${REVIEW_PAGE_SIZE}`,
  );
  reviews[lab.id] = {
    reviews: data.reviews ?? [],
    totalElements: data.totalElements ?? 0,
    hasNext: data.hasNext ?? false,
  };
}
const reviewTotal = Object.values(reviews).reduce(
  (sum, r) => sum + r.reviews.length,
  0,
);

await mkdir(OUT_DIR, { recursive: true });
await writeFile(new URL("laboratories.json", OUT_DIR), JSON.stringify(publicLabs));
await writeFile(new URL("colleges.json", OUT_DIR), JSON.stringify(colleges));
await writeFile(new URL("reviews.json", OUT_DIR), JSON.stringify(reviews));

console.log(
  `연구실 ${publicLabs.length}개, 단과대 ${colleges.length}개, ` +
    `후기 ${reviewTotal}개(연구실 ${Object.keys(reviews).length}곳) 저장 완료`,
);
