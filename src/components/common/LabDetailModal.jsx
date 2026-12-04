import { useState } from "react";
import LabChatLink from "../../features/labchat/LabChatLink";
import { Link } from "react-router-dom";
import BookmarkIcon from "./BookmarkIcon";
import { useLabBookmark } from "../../hooks/useLabBookmark";

// 공용 봉투 아이콘. 색은 버튼 글자색(currentColor)을 따라가서 Gmail은 파랑, 네이버는 초록으로 보입니다.
function MailIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
      <path d="m22 6-10 7L2 6" />
    </svg>
  );
}

function LabDetailModal({
  lab,
  bookmarked,
  bookmarkCount,
  onToggleBookmark,
  onClose,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = (email) => {
    navigator.clipboard.writeText(email).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const buildGmailUrl = (email) => {
    const subject = encodeURIComponent(
      "[학부연구생 문의] 연구실 지원 관련 문의드립니다",
    );
    return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${subject}`;
  };

  const buildNaverUrl = (email) =>
    `https://mail.naver.com/v2/new?to=${encodeURIComponent(email)}`;

  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={lab.name}
        className="bg-white rounded-2xl w-full max-w-md mx-4 flex flex-col max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
        }}
      >
        <div className="flex-1 overflow-y-auto">
          {/* 1. 헤더 - 닫기 */}
          <div className="flex items-center justify-end px-6 pt-6 pb-4">
            <button
              autoFocus
              onClick={onClose}
              aria-label="닫기"
              className="text-gray-400 hover:text-gray-600 text-lg"
            >
              ✕
            </button>
          </div>

          <div className="px-6 flex flex-col gap-5 pb-6">
            {/* 2. 타이틀 */}
            <div>
              <h2 className="text-2xl font-bold">{lab.name}</h2>
              <p className="text-sm text-gray-400 mt-1">
                {lab.college.name} · {lab.department.name}
              </p>
            </div>

            <hr className="border-gray-100" />

            {/* 3. 지도교수 */}
            <div>
              <p className="text-xs text-gray-400 mb-1">지도 교수</p>
              <p className="font-bold">{lab.professor.name} 교수</p>
            </div>

            <hr className="border-gray-100" />

            {/* 4. 키워드 */}
            <div>
              <p className="text-xs text-gray-400 mb-2">키워드</p>
              <div className="flex flex-wrap gap-2">
                {lab.researchFields.map((field) => (
                  <span
                    key={field}
                    className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full"
                  >
                    {field}
                  </span>
                ))}
              </div>
            </div>

            <hr className="border-gray-100" />

            {/* 5. 컨택 이메일 */}
            <div>
              <p className="text-xs text-gray-400 mb-2">컨택 이메일</p>
              {lab.professor.email ? (
                <>
                  <div className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
                    <span className="text-sm font-medium">
                      {lab.professor.email}
                    </span>
                    <button
                      onClick={() => handleCopyEmail(lab.professor.email)}
                      className={`text-xs flex items-center gap-1 transition ${
                        copied
                          ? "text-green-500"
                          : "text-gray-400 hover:text-gray-600"
                      }`}
                    >
                      {copied ? "✓ 복사됨" : "🗒 복사"}
                    </button>
                  </div>

                  <div className="flex gap-2 mt-2">
                    <a
                      href={buildGmailUrl(lab.professor.email)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex flex-1 items-center justify-center gap-1.5 text-xs font-medium bg-blue-50 text-blue-600 rounded-lg px-3 py-2 hover:bg-blue-100"
                    >
                      <MailIcon />
                      Gmail로 보내기
                    </a>
                    <a
                      href={buildNaverUrl(lab.professor.email)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex flex-1 items-center justify-center gap-1.5 text-xs font-medium bg-green-50 text-green-600 rounded-lg px-3 py-2 hover:bg-green-100"
                    >
                      <MailIcon />
                      네이버 메일로 보내기
                    </a>
                  </div>
                </>
              ) : (
                <p className="text-sm text-gray-500">
                  컨택 이메일이 없습니다 직접 문의 부탁드립니다.
                </p>
              )}
            </div>

            {/* 6. 연구실 홈페이지 */}
            <div>
              <p className="text-xs text-gray-400 mb-2">연구실 홈페이지</p>
              {lab.websiteUrl ? (
                <a
                  href={lab.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 bg-blue-50 rounded-lg px-4 py-3 text-blue-600 text-sm font-medium hover:bg-blue-100"
                >
                  🔗 {lab.websiteUrl}
                </a>
              ) : (
                <p className="text-sm text-gray-500">
                  홈페이지 링크가 없습니다.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 7. 하단 고정 - 랩실 후기 + 북마크 */}
        <div className="bg-white px-6 pt-3 pb-4 flex flex-col gap-3">
          <Link
            to={`/community/labs/${lab.id}`}
            className="flex items-center justify-center gap-1.5 bg-brand-500 text-white text-sm font-medium rounded-lg py-2.5 hover:brightness-95 transition"
          >
            랩실 후기 보러가기
          </Link>
          <LabChatLink laboratoryId={lab.id} similar>이 연구실과 비슷한 곳</LabChatLink>

          <button
            onClick={onToggleBookmark}
            aria-label={bookmarked ? "북마크 해제" : "북마크"}
            className={`flex items-center justify-center gap-2 transition-colors ${
              bookmarked
                ? "text-brand-500 font-medium"
                : "text-gray-400 hover:text-brand-500"
            }`}
          >
            <BookmarkIcon filled={bookmarked} size={18} />
            <span className="text-sm">
              {bookmarked ? "북마크됨" : "북마크"} · {bookmarkCount}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function BookmarkedLabDetailModal({ lab, onClose }) {
  const { bookmarked, bookmarkCount, toggleBookmark } = useLabBookmark(lab);

  return (
    <LabDetailModal
      lab={lab}
      bookmarked={bookmarked}
      bookmarkCount={bookmarkCount}
      onToggleBookmark={toggleBookmark}
      onClose={onClose}
    />
  );
}

export default LabDetailModal;
