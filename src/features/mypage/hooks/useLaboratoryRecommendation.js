import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  generateLaboratoryRecommendation,
  getMyPage,
  saveLaboratoryPreference,
} from "../api/mypageApi";

import { useAuthStore } from "../../../store/authStore";
import { myPageKey } from "./myPageKey";

export function preferenceSelection(preference) {
  return {
    researchIntensity: preference?.researchIntensity ?? "",
    compensation: preference?.compensation ?? "",
    atmosphere: preference?.atmosphere ?? "",
    tags: [...(preference?.tags ?? [])].sort(),
  };
}

export function useLaboratoryRecommendation(preference, recommendation) {
  const session = useAuthStore((state) => state.session);
  const userId = useAuthStore((state) => state.user?.id);
  const pageKey = myPageKey(session, userId);
  const isCurrent = () => useAuthStore.getState().session === session;
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(null);
  const [expandedOverride, setExpanded] = useState(null);
  const [phase, setPhase] = useState("idle");
  const [error, setError] = useState("");
  const [retryUntil, setRetryUntil] = useState(0);
  const running = useRef(false);
  const selection = draft ?? preferenceSelection(preference);
  const changed = draft !== null &&
    JSON.stringify(selection) !== JSON.stringify(preferenceSelection(preference));

  useEffect(() => {
    if (!retryUntil) return;
    const timer = setTimeout(() => setRetryUntil(0), Math.max(0, retryUntil - Date.now()));
    return () => clearTimeout(timer);
  }, [retryUntil]);

  async function refreshPage() {
    const page = await getMyPage({ session });
    if (!isCurrent()) return;
    queryClient.setQueryData(pageKey, page);
    setDraft(null);
    return page;
  }

  async function run(saveFirst) {
    if (!isCurrent() || running.current || retryUntil) return;
    running.current = true;
    setError("");
    let active = preference;
    let generating = !saveFirst;
    setPhase(saveFirst ? "saving" : "generating");
    try {
      await queryClient.cancelQueries({ queryKey: pageKey });
      if (!isCurrent()) return;
      if (saveFirst) {
        active = await saveLaboratoryPreference(selection, { session });
        if (!isCurrent()) return;
        queryClient.setQueryData(pageKey, (page) => page && ({
          ...page,
          laboratoryPreference: active,
          laboratoryRecommendation: page.laboratoryRecommendation?.preferenceVersion === active.version
            ? page.laboratoryRecommendation : null,
        }));
        setDraft(null);
        setExpanded(false);
        generating = true;
        setPhase("generating");
      }
      if (!active) return;
      const result = await generateLaboratoryRecommendation(active.version, { session });
      if (!isCurrent()) return;
      queryClient.setQueryData(pageKey, (page) => (
        page?.laboratoryPreference?.version === result.preferenceVersion
          ? { ...page, laboratoryRecommendation: result } : page
      ));
    } catch (requestError) {
      if (!isCurrent()) return;
      const status = requestError.response?.status;
      const apiError = requestError.response?.data?.error;
      if (status === 409 && generating) {
        try {
          await refreshPage();
        } catch {
          await queryClient.invalidateQueries({ queryKey: pageKey });
        }
        if (!isCurrent()) return;
        setError(apiError?.message ?? "저장된 선호나 후기가 바뀌었어요. 다시 시도해주세요.");
      } else if (status === 429) {
        const seconds = Number(requestError.response?.headers?.["retry-after"]) || 60;
        setRetryUntil(Date.now() + Math.max(1, seconds) * 1000);
        setError("요청이 많아요. 잠시 뒤 다시 시도해주세요.");
      } else if (generating) {
        if (status === 504 || !requestError.response) {
          try {
            const page = await refreshPage();
            if (page?.laboratoryRecommendation?.preferenceVersion === active?.version) return;
          } catch {
            // The last successfully saved preference remains available for retry.
          }
        }
        if (!isCurrent()) return;
        setError("선호는 저장됐어요. 추천을 다시 시도해주세요.");
      } else {
        setError(apiError?.fieldErrors?.[0]?.message ?? apiError?.message ?? "선호를 저장하지 못했어요.");
      }
    } finally {
      running.current = false;
      if (isCurrent()) setPhase("idle");
    }
  }

  return {
    selection,
    expanded: expandedOverride ?? !preference,
    setExpanded,
    changed,
    phase,
    error,
    retryBlocked: !!retryUntil,
    result: changed || recommendation?.preferenceVersion !== preference?.version ? null : recommendation,
    update(field, value) {
      setDraft((previous) => ({ ...(previous ?? preferenceSelection(preference)), [field]: value }));
      setError("");
    },
    save: () => run(true),
    retry: () => run(false),
  };
}
