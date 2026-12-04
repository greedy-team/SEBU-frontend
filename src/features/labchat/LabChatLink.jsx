import { Link } from "react-router-dom";

export const labChatEnabled = import.meta.env.MODE === "ai-local";

export default function LabChatLink({ entry = "SEARCH", laboratoryId, articleId, similar = false, children }) {
  if (!labChatEnabled) return null;
  const params = new URLSearchParams({ entry });
  if (laboratoryId) params.set("lab", laboratoryId);
  if (articleId) params.set("article", articleId);
  if (similar) params.set("similar", "1");
  return <Link to={"/lab-chat?" + params} className="inline-flex rounded-lg px-3 py-2 text-sm font-bold text-brand-600 hover:bg-brand-50 focus-visible:outline-brand-500">{children}</Link>;
}
