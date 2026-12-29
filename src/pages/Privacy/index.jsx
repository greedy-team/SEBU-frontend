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
            조회수·선택적 클릭 통계 안내
          </a>
        </nav>

        <section id="login-consent" className={`mt-6 ${sectionClass}`}>
          <MarkdownDocument>{consentNotice}</MarkdownDocument>
        </section>

        <section id="privacy-policy" className={`mt-6 ${sectionClass}`}>
          <MarkdownDocument>{privacyPolicy}</MarkdownDocument>
        </section>
        <section id="usage-statistics" className={`mt-6 ${sectionClass}`}>
          <h2 className="text-lg font-bold">조회수·선택적 클릭 통계 안내</h2>
          <h3 className="mt-4 font-semibold">전체 페이지 조회수</h3>
          <p className="mt-2 text-sm leading-7">페이지가 열린 횟수는 별도 동의와 관계없이 날짜·페이지 분류별로 합산합니다. 조회수 집계 요청에는 고정된 페이지 분류만 보내며 쿠키·브라우저 저장소·회원 ID·방문자 식별자를 사용하지 않습니다. 서버는 모든 조회수에 공통인 집계용 표시와 날짜 단위 시각만 사용해 미국의 PostHog Cloud로 전달합니다. 이용자의 IP 주소·브라우저 정보·검색어나 주소 원문은 전달하지 않습니다.</p>
          <p className="mt-2 text-sm leading-7">이 수치는 사람 수를 세는 방문자 수가 아닙니다. 같은 사람이 여러 번 열거나 새로고침하면 각각 집계되고, 네트워크 오류·차단 등으로 일부 조회가 누락될 수 있습니다. 호스팅 서비스가 사이트 제공·보안을 위해 처리하는 접속 정보는 이 조회수 통계와 별개입니다.</p>
          <h3 className="mt-4 font-semibold">선택적 검색·클릭 분석</h3>
          <p className="mt-2 text-sm leading-7">상단 안내의 허용 여부는 추가 검색·클릭 분석에만 적용됩니다. 로그인 여부와 관계없이 동의한 경우에만 PostHog로 검색·필터 이용과 결과 수, 공개 연구실 번호, 북마크·후기 기능 이용, 기기 유형을 처리합니다. 임의의 브라우저·세션 식별자를 사용하며 회원 정보와 연결하지 않습니다. 식별자와 선택은 브라우저 저장소에 보관하고 데이터는 미국의 PostHog Cloud로 전송됩니다.</p>
          <p className="mt-3 text-sm leading-7">두 통계 모두 화면 녹화·화면 재현·마우스 이동·스크롤 기록을 수집하지 않습니다. 학번·이메일·비밀번호·검색어 원문·후기 내용·인증 쿠키·회원 ID·로그인 성공 여부도 보내지 않습니다. 이용자 IP 주소를 전달하지 않으며 국가·도시·좌표 등 위치 정보 보강을 비활성화합니다.</p>
          <p className="mt-3 text-sm leading-7">허용하지 않아도 서비스 기능은 동일하게 이용할 수 있습니다. 사이트 하단의 “사용 통계 설정”에서 선택을 바꾸거나 철회할 수 있고, 철회 이후 새 검색·클릭 분석은 중단됩니다. 개인을 구분하지 않는 전체 페이지 조회수 합계는 계속 집계됩니다. 문의는 sebusupport@gmail.com으로 접수합니다.</p>
        </section>
      </main>
    </div>
  );
}

export default PrivacyPage;
