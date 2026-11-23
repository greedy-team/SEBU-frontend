import { useState } from "react";
import previewImage from "../../assets/hero.png";

export default function NewsImage({ article, className = "" }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const url = article.image?.type === "AI_SVG" ? article.image.url : null;
  const showIllustration = Boolean(url && url !== failedUrl);
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-brand-50 to-gray-200 ${className}`}>
      <img
        src={showIllustration ? url : previewImage}
        alt=""
        className="h-full w-full object-cover"
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={showIllustration ? () => setFailedUrl(url) : undefined}
      />
      {showIllustration && (
        <span className="absolute right-2 bottom-2 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 shadow-sm">
          AI 생성 일러스트
        </span>
      )}
    </div>
  );
}
