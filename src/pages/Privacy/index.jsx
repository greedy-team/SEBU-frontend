import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Header from "../../components/layout/Header";
import MarkdownDocument from "../../components/common/MarkdownDocument";
import { CURRENT_PRIVACY_DOCUMENTS } from "../../content/privacy";

/**
 * 개인정보 처리방침 페이지 (로그인 없이 열람).
 *
 * 맨 위에 '개인정보 수집·이용 안내'(로그인 화면의 "자세히 보기"가 연결되는 곳),
 * 그 아래에 '개인정보 처리방침' 전문을 보여준다.
 * 문서 본문은 src/content/privacy 의 마크다운 파일이다.
 */
const sectionClass =
  "scroll-mt-20 rounded-2xl border border-gray-200 bg-white p-5 md:p-8";

const jumpLinkClass =
  "rounded-full border border-gray-200 bg-white px-4 py-2 text-[13px] font-bold text-gray-700 transition-colors hover:border-brand-200 hover:text-brand-600";

function PrivacyPage() {
  const { hash } = useLocation();
  const { consentNotice, privacyPolicy, effectiveLabel } =
    CURRENT_PRIVACY_DOCUMENTS;

  // 주소 뒤의 #login-consent 같은 앵커 위치로 이동한다 (라우터는 자동으로 스크롤하지 않는다)
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [hash]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-2xl font-black tracking-tight text-gray-900">
          개인정보 처리방침
        </h1>
        <p className="mt-2 text-[13px] text-gray-400">
          SEBU 서비스의 개인정보 처리에 관한 안내입니다. 시행일 {effectiveLabel}
        </p>

        <nav aria-label="문서 바로가기" className="mt-5 flex flex-wrap gap-2">
          <a href="#login-consent" className={jumpLinkClass}>
            개인정보 수집·이용 안내
          </a>
          <a href="#privacy-policy" className={jumpLinkClass}>
            개인정보 처리방침 전문
          </a>
          <a href="#usage-statistics" className={jumpLinkClass}>
            선택적 사용 통계 안내
          </a>
        </nav>

        <section id="login-consent" className={`mt-6 ${sectionClass}`}>
          <MarkdownDocument>{consentNotice}</MarkdownDocument>
        </section>

        <section id="privacy-policy" className={`mt-6 ${sectionClass}`}>
          <MarkdownDocument>{privacyPolicy}</MarkdownDocument>
        </section>
        <section id="usage-statistics" className={`mt-6 ${sectionClass}`}>
          <h2 className="text-lg font-bold">선택적 사용 통계 안내</h2>
          <p className="mt-3 text-sm leading-7">방문·클릭 통계는 로그인 여부와 관계없이 별도로 동의한 경우에만 수집합니다. 서비스 개선을 위해 PostHog로 화면 방문, 검색·필터 이용과 결과 수, 공개 연구실 번호, 북마크·후기 기능 이용 횟수, 기기 유형을 처리합니다. 임의의 브라우저 식별자와 방문 세션 식별자를 사용하며 데이터는 미국의 PostHog Cloud로 전송됩니다.</p>
          <p className="mt-3 text-sm leading-7">화면 녹화·화면 재현·마우스 이동·스크롤 기록은 수집하지 않습니다. 학번·이메일·비밀번호·검색어 원문·후기 내용·인증 쿠키·회원 ID·로그인 성공 여부도 통계 이벤트에 보내지 않습니다. 이용자의 IP 주소를 PostHog에 전달하지 않으며 국가·도시·좌표 등 위치 정보 보강을 비활성화합니다.</p>
          <p className="mt-3 text-sm leading-7">통계용 식별자와 동의 선택은 브라우저 저장소에 보관합니다. 회원 정보와 연결하지 않으며 브라우저나 저장소를 바꾸면 같은 이용자를 별도로 셀 수 있습니다. 방문자 수는 동의한 브라우저 기준이며 전체 실제 이용자 수와 다를 수 있습니다.</p>
          <p className="mt-3 text-sm leading-7">거부해도 서비스 기능은 동일하게 이용할 수 있습니다. 사이트 하단의 “사용 통계 설정”에서 선택을 바꾸거나 철회할 수 있고, 철회 이후 새 수집은 중단됩니다. 이미 수신된 데이터의 처리·삭제 문의는 sebusupport@gmail.com으로 접수합니다.</p>
        </section>
      </main>
    </div>
  );
}

export default PrivacyPage;
