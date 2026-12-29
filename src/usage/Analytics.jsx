import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { getConsent, isAnalyticsAvailable, setConsent, subscribeConsent } from './client';
import { usePageTotals } from './pageTotals';

export default function Analytics({ settingsOpen = false, onClose = () => {} }) {
  const consent = useSyncExternalStore(subscribeConsent, getConsent);
  const banner = useRef(null);
  usePageTotals();
  useEffect(() => {
    if (settingsOpen) {
      banner.current?.scrollIntoView({ block: 'start' });
      banner.current?.focus({ preventScroll: true });
    }
  }, [settingsOpen]);

  const available = isAnalyticsAvailable();
  if (!settingsOpen && (!available || consent !== 'unset')) return null;

  const choose = (accepted) => { setConsent(accepted); onClose(); };
  return (
    <section ref={banner} tabIndex={-1} aria-label="선택적 사용 통계" className="border-b border-gray-200 bg-gray-50 text-gray-700 outline-none">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 md:px-6">
        <div className="text-xs leading-5">
          <p>더 편리한 SEBU를 위해 검색·클릭 통계를 활용해도 될까요?</p>
          <p className="text-gray-500">화면 녹화·입력 내용은 수집하지 않아요. PostHog(미국) ·{' '}
            <Link to="/privacy#usage-statistics" className="underline underline-offset-2" onClick={onClose}>자세히 보기</Link>
            {settingsOpen && consent !== 'unset' && <span> · 현재 {consent === 'accepted' ? '허용' : '거부'} 중</span>}
          </p>
          {!available && <p>이 환경에서는 통계를 수집하지 않습니다.</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => choose(false)} className="min-h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold hover:bg-gray-100">{consent === 'accepted' ? '동의 철회' : '허용 안 함'}</button>
          <button type="button" onClick={() => choose(true)} className="min-h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold hover:bg-gray-100">허용</button>
          {settingsOpen && consent !== 'unset' && <button type="button" onClick={onClose} className="min-h-9 px-2 text-xs underline underline-offset-2">닫기</button>}
        </div>
      </div>
    </section>
  );
}
