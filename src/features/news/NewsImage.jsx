import { useState } from "react";
import previewImage from "../../assets/hero.png";

export default function NewsImage({ article, className = "" }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const url = article.image?.url;
  const showOriginal = Boolean(url && url !== failedUrl);
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-brand-50 to-gray-200 ${className}`}>
      <img
        src={showOriginal ? url : previewImage}
        alt=""
        className="h-full w-full object-cover"
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={showOriginal ? () => setFailedUrl(url) : undefined}
      />
      {showOriginal && article.image?.credit && (
        <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-2 py-1 text-[10px] text-white" title={article.image.credit}>
          {article.image.credit}
        </span>
      )}
    </div>
  );
}

export function ImageLicense({ image }) {
  if (!image?.licenseUrl) return null;
  return (
    <a href={image.licenseUrl} target="_blank" rel="noreferrer" className="text-xs text-gray-600 hover:text-brand-600">
      이미지 라이선스 ↗
    </a>
  );
}
