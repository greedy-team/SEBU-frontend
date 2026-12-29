import { useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getConsent, getReplayConsent, isAnalyticsAvailable, setConsent, subscribeConsent, syncReplay } from './client';
import { pageName } from './events';
import { useViewEvent } from './useViewEvent';

export default function Analytics() {
  const location = useLocation();
  const consent = useSyncExternalStore(subscribeConsent, getConsent);
  const [open, setOpen] = useState(false);
  const replayConsent = useSyncExternalStore(subscribeConsent, getReplayConsent);
  const [recording, setRecording] = useState(false);
  useLayoutEffect(() => { void syncReplay(); }, [location.pathname, consent, replayConsent]);
  useViewEvent('sebu_page_viewed', { page_name: pageName(location.pathname, window.innerWidth < 768), device_layout: window.innerWidth < 768 ? 'mobile' : 'desktop' });
  const available = isAnalyticsAvailable();

  return <>
    <button type="button" onClick={() => { setRecording(replayConsent === 'accepted'); setOpen(true); }} className="fixed bottom-3 left-3 z-40 rounded-full bg-gray-900 px-3 py-2 text-xs text-white shadow">사용 통계 설정</button>
    {(open || (available && consent === 'unset')) && <section role="dialog" aria-modal="false" aria-labelledby="analytics-title" className="fixed inset-x-3 bottom-16 z-50 mx-auto max-w-lg rounded-2xl border border-gray-200 bg-white p-5 text-gray-900 shadow-xl">
      <h2 id="analytics-title" className="text-base font-bold">선택적 사용 통계</h2>
      <p className="mt-2 text-sm leading-6">연구실 탐색 기능을 개선하기 위해 동의한 경우에만 PostHog로 화면 조회·검색·북마크·후기 이용 횟수와 기기·국가 통계를 수집합니다. 수집 데이터는 미국 서버로 전송됩니다. 학번·이메일·검색어·후기 내용은 보내지 않습니다.</p>
      <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" checked={recording} onChange={event => setRecording(event.target.checked)} className="mt-1" /><span>공개 화면의 클릭·스크롤 재현도 허용합니다. (선택)<br /><span className="text-xs text-gray-500">입력값·텍스트·이미지는 가리고 로그인·마이페이지·후기 작성 화면은 기록하지 않습니다.</span></span></label>
      <p className="mt-2 text-xs text-gray-500">동의하지 않아도 모든 기능을 이용할 수 있고 이 버튼에서 언제든 철회할 수 있습니다. {consent === 'accepted' ? '현재 동의한 상태입니다.' : '현재 수집에 동의하지 않은 상태입니다.'}</p>
      <Link to="/privacy#usage-statistics" className="mt-2 inline-block text-xs text-brand-600 underline" onClick={() => setOpen(false)}>사용 통계 안내 자세히 보기</Link>
      {!available && <p className="mt-2 text-xs text-gray-500">이 환경에서는 운영 통계를 수집하지 않습니다.</p>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={() => { setConsent(false); setOpen(false); }} className="rounded-lg border px-4 py-2 text-sm">{consent === 'accepted' ? '동의 철회' : '동의 안 함'}</button>
        <button type="button" onClick={() => { setConsent(true, recording); setOpen(false); }} className="rounded-lg bg-brand-500 px-4 py-2 text-sm text-white">{consent === 'accepted' ? '선택 저장' : '통계 수집 동의'}</button>
        {open && consent !== 'unset' && <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-4 py-2 text-sm">닫기</button>}
      </div>
    </section>}
  </>;
}
