// @vitest-environment jsdom
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import LaboratoryRecommendation from "../features/mypage/components/LaboratoryRecommendation";
import { generateLaboratoryRecommendation, getMyPage, saveLaboratoryPreference } from "../features/mypage/api/mypageApi";

vi.mock("../features/mypage/api/mypageApi", () => ({
  getMyPage: vi.fn(),
  saveLaboratoryPreference: vi.fn(),
  generateLaboratoryRecommendation: vi.fn(),
}));

const preference = {
  version: 1, researchIntensity: "MEDIUM", compensation: "SMALL_AMOUNT",
  atmosphere: "COOPERATIVE", tags: [],
};
const recommendation = {
  status: "READY", preferenceVersion: 1,
  laboratory: { id: "10", name: "합성 연구실", professor: { name: "예시 교수" }, department: { name: "예시 학과" } },
  reviewSummary: ["연구 강도가 보통입니다.", "협력적인 분위기라는 후기가 있습니다.", "인건비는 소액으로 기록됐습니다."],
  recommendationReason: "협력적인 분위기가 선호에 맞아요.",
  totalReviewCount: 2, analyzedReviewCount: 2,
};

beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

function renderPage(initialData = { laboratoryPreference: null, laboratoryRecommendation: null }) {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  function Page() {
    const { data } = useQuery({ queryKey: ["mypage"], queryFn: getMyPage, initialData });
    return <LaboratoryRecommendation preference={data.laboratoryPreference}
      recommendation={data.laboratoryRecommendation} />;
  }
  render(<QueryClientProvider client={client}><MemoryRouter><Page /></MemoryRouter></QueryClientProvider>);
}

function saveSelection() {
  fireEvent.click(within(screen.getByRole("group", { name: "선호하는 연구 강도" })).getByLabelText("보통"));
  fireEvent.click(screen.getByLabelText("소액"));
  fireEvent.click(screen.getByLabelText("협력적"));
  fireEvent.click(screen.getByRole("button", { name: "선호 저장" }));
}

test("저장에 성공하면 같은 버전으로 추천을 요청하고 요약과 근거 수를 표시한다", async () => {
  saveLaboratoryPreference.mockResolvedValue(preference);
  generateLaboratoryRecommendation.mockResolvedValue(recommendation);
  renderPage();
  saveSelection();

  expect(await screen.findByRole("heading", { name: "합성 연구실" })).toBeTruthy();
  expect(screen.getByText("전체 후기 2건 중 2건 분석")).toBeTruthy();
  expect(screen.getByText(recommendation.reviewSummary[1])).toBeTruthy();
  expect(screen.getByRole("link", { name: /연구실과 후기 보기/ }).getAttribute("href")).toBe("/community/labs/10");
  expect(saveLaboratoryPreference).toHaveBeenCalledTimes(1);
  expect(generateLaboratoryRecommendation).toHaveBeenCalledWith(1);
  expect(saveLaboratoryPreference.mock.invocationCallOrder[0]).toBeLessThan(
    generateLaboratoryRecommendation.mock.invocationCallOrder[0],
  );
});

test("근거가 한 건이면 요약을 읽기 전에 표본 범위를 알 수 있다", () => {
  renderPage({ laboratoryPreference: preference,
    laboratoryRecommendation: { ...recommendation, analyzedReviewCount: 1 } });
  expect(screen.getByText(/후기 한 건을 요약했어요/)).toBeVisible();
});

test("보상 평가가 엇갈리면 서버가 집계한 일치 후기 수를 표시한다", () => {
  renderPage({ laboratoryPreference: { ...preference, compensation: "NONE", tags: ["PROJECT_OPPORTUNITY"] }, laboratoryRecommendation: {
    ...recommendation, analyzedReviewCount: 3, totalReviewCount: 7,
    matchedPreferences: [{ field: "compensation", value: "NONE", reviewIds: [31, 32] }],
  } });
  expect(screen.getByText("인건비 · 없음")).toBeVisible();
  expect(screen.getByText("3건 중 2건")).toBeVisible();
  expect(within(screen.getByRole("article")).getByText("프로젝트 참여 기회").closest("div")).toHaveTextContent("3건 중 0건");
});

test("추천 실패 뒤 저장된 선호로 POST만 다시 요청한다", async () => {
  saveLaboratoryPreference.mockResolvedValue(preference);
  generateLaboratoryRecommendation.mockRejectedValueOnce({ response: { status: 503 } });
  generateLaboratoryRecommendation.mockResolvedValueOnce(recommendation);
  renderPage();
  saveSelection();

  expect(await screen.findByRole("alert")).toHaveTextContent("선호는 저장됐어요");
  fireEvent.click(screen.getByRole("button", { name: "추천 다시 시도" }));
  expect(await screen.findByRole("heading", { name: "합성 연구실" })).toBeTruthy();
  expect(saveLaboratoryPreference).toHaveBeenCalledTimes(1);
  expect(generateLaboratoryRecommendation).toHaveBeenCalledTimes(2);
});

test("타임아웃 뒤 조회한 저장 결과가 있으면 새 Claude 요청 없이 표시한다", async () => {
  getMyPage.mockResolvedValue({ laboratoryPreference: preference, laboratoryRecommendation: recommendation });
  generateLaboratoryRecommendation.mockRejectedValueOnce({ response: { status: 504 } });
  renderPage({ laboratoryPreference: preference, laboratoryRecommendation: null });
  fireEvent.click(screen.getByRole("button", { name: "저장한 선호로 추천받기" }));

  expect(await screen.findByRole("heading", { name: "합성 연구실" })).toBeTruthy();
  expect(getMyPage).toHaveBeenCalledTimes(1);
  expect(generateLaboratoryRecommendation).toHaveBeenCalledTimes(1);
});

test("선호를 바꾸면 기존 카드를 숨기고 다시 저장하도록 안내한다", async () => {
  renderPage({ laboratoryPreference: preference, laboratoryRecommendation: recommendation });
  expect(screen.getByRole("heading", { name: "합성 연구실" })).toBeTruthy();

  fireEvent.click(screen.getByLabelText("경쟁적"));
  await waitFor(() => expect(screen.queryByRole("heading", { name: "합성 연구실" })).toBeNull());
  expect(screen.getByText(/바뀐 선택을 저장하면/)).toBeTruthy();
  expect(generateLaboratoryRecommendation).not.toHaveBeenCalled();
});
