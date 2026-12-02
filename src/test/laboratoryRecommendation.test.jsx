// @vitest-environment jsdom
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useAuthStore } from "../store/authStore";
import { myPageKey } from "../features/mypage/hooks/myPageKey";
import { act } from "@testing-library/react";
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

beforeEach(() => { vi.resetAllMocks(); useAuthStore.getState().setAuth({ id: 1 }); });
afterEach(cleanup);

function renderPage(initialData = { laboratoryPreference: null, laboratoryRecommendation: null }) {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  function Page() {
    const session = useAuthStore((state) => state.session);
    const userId = useAuthStore((state) => state.user?.id);
    const { data } = useQuery({ queryKey: myPageKey(session, userId), queryFn: getMyPage, initialData: userId === 2 ? { laboratoryPreference: preference, laboratoryRecommendation: null } : initialData });
    return <LaboratoryRecommendation key={session} preference={data.laboratoryPreference}
      recommendation={data.laboratoryRecommendation} />;
  }
  render(<QueryClientProvider client={client}><MemoryRouter><Page /></MemoryRouter></QueryClientProvider>);
}

test.each(["save", "generate", "conflict"])("계정 전환 후 이전 %s 결과를 무시한다", async (stage) => {
  let finish;
  const pending = new Promise((resolve, reject) => { finish = stage === "conflict" ? reject : resolve; });
  saveLaboratoryPreference.mockReturnValue(stage === "save" ? pending : Promise.resolve(preference));
  generateLaboratoryRecommendation.mockReturnValue(pending);
  renderPage();
  saveSelection();
  await waitFor(() => expect(stage === "save" ? saveLaboratoryPreference : generateLaboratoryRecommendation).toHaveBeenCalled());
  act(() => useAuthStore.getState().setAuth({ id: 2 }));
  await act(async () => finish(stage === "save" ? preference : stage === "conflict" ? { response: { status: 409 } } : recommendation));
  expect(screen.queryByRole("heading", { name: "합성 연구실" })).toBeNull();
  expect(screen.getByRole("button", { name: "저장한 선호로 추천받기" })).toBeVisible();
  expect(getMyPage).not.toHaveBeenCalled();
  if (stage === "save") expect(generateLaboratoryRecommendation).not.toHaveBeenCalled();
});

function saveSelection() {
  fireEvent.click(within(screen.getByRole("group", { name: "선호하는 연구 강도" })).getByLabelText("보통"));
  fireEvent.click(screen.getByLabelText("소액"));
  fireEvent.click(screen.getByLabelText("협력적"));
  fireEvent.click(screen.getByRole("button", { name: "선호 저장" }));
}

test("저장에 성공하면 같은 버전으로 추천을 요청하고 연구실 이름과 후기 링크만 표시한다", async () => {
  saveLaboratoryPreference.mockResolvedValue(preference);
  generateLaboratoryRecommendation.mockResolvedValue(recommendation);
  renderPage();
  saveSelection();

  expect(await screen.findByRole("heading", { name: "합성 연구실" })).toBeTruthy();
  const card = screen.getByRole("article");
  expect(card.textContent).toBe("합성 연구실연구실 후기 보기");
  expect(within(card).getByRole("link", { name: "연구실 후기 보기" })).toHaveAttribute("href", "/community/labs/10");
  expect(saveLaboratoryPreference).toHaveBeenCalledTimes(1);
  expect(generateLaboratoryRecommendation).toHaveBeenCalledWith(1, { session: useAuthStore.getState().session });
  expect(saveLaboratoryPreference.mock.invocationCallOrder[0]).toBeLessThan(
    generateLaboratoryRecommendation.mock.invocationCallOrder[0],
  );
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

  fireEvent.click(screen.getByRole("button", { name: /내 연구실 선호 펼치기/ }));
  fireEvent.click(screen.getByLabelText("경쟁적"));
  await waitFor(() => expect(screen.queryByRole("heading", { name: "합성 연구실" })).toBeNull());
  expect(screen.getByText(/바뀐 선택을 저장하면/)).toBeTruthy();
  expect(generateLaboratoryRecommendation).not.toHaveBeenCalled();
});

test("선호를 접었다 펼쳐도 작성 중인 선택이 남는다", () => {
  renderPage();
  fireEvent.click(screen.getByLabelText("소액"));
  fireEvent.click(screen.getByRole("button", { name: /내 연구실 선호 접기/ }));
  expect(screen.queryByRole("radio", { name: "소액" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /내 연구실 선호 펼치기/ }));
  expect(screen.getByRole("radio", { name: "소액" })).toBeChecked();
});

test("저장하면 추천을 기다리는 동안에도 선호가 접힌다", async () => {
  saveLaboratoryPreference.mockResolvedValue(preference);
  generateLaboratoryRecommendation.mockReturnValue(new Promise(() => {}));
  renderPage();
  saveSelection();
  expect(await screen.findByRole("status")).toHaveTextContent("후기를 분석하고 있어요");
  expect(screen.getByRole("button", { name: /내 연구실 선호 펼치기/ })).toHaveAttribute("aria-expanded", "false");
});

test("저장이 실패하면 선택한 값을 펼친 채 유지한다", async () => {
  saveLaboratoryPreference.mockRejectedValue(new Error("offline"));
  renderPage();
  saveSelection();
  expect(await screen.findByRole("alert")).toHaveTextContent("선호를 저장하지 못했어요");
  expect(screen.getByRole("radio", { name: "소액" })).toBeChecked();
});
