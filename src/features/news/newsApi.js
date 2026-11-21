import { useQuery } from "@tanstack/react-query";
import client from "../../api/client";

export const newsEnabled = import.meta.env.MODE === "ai-local";

async function readNews(path, params, signal) {
  try {
    const response = await client.get(path, { params, signal });
    return response.data.data;
  } catch (error) {
    if (error.response?.status !== 401) throw error;
    const query = new URLSearchParams(params);
    const response = await fetch(`/api/v1${path}${query.size ? `?${query}` : ""}`, {
      credentials: "omit",
      signal,
    });
    if (!response.ok) throw Object.assign(new Error("기사 조회에 실패했어요."), { response });
    return (await response.json()).data;
  }
}

export function useNewsList(params = {}) {
  return useQuery({
    queryKey: ["news", "list", params],
    queryFn: ({ signal }) => readNews("/news/articles", params, signal),
    retry: false,
  });
}

export function useNewsDetail(id) {
  return useQuery({
    queryKey: ["news", "detail", id],
    queryFn: ({ signal }) => readNews(`/news/articles/${id}`, {}, signal),
    retry: false,
  });
}
