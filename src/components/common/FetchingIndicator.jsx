import { useIsFetching } from "@tanstack/react-query";

// meta.silentRefresh가 켜진 쿼리는 이미 보여 줄 데이터가 있으면 조용히 갱신한다.
// (연구실·단과대는 저장본을 먼저 보여 주고 접속할 때마다 뒤에서 다시 받기 때문)
const shouldNotify = (query) =>
  !(query.meta?.silentRefresh && query.state.data !== undefined);

function FetchingIndicator() {
  const isFetching = useIsFetching({ predicate: shouldNotify });

  if (!isFetching) return null;

  return (
    <div className="fixed top-16 left-1/2 w-max md:top-20 z-50 -translate-x-1/2 rounded-full bg-gray-800/70 px-4 py-1.5 text-xs text-white">
      업데이트 중이에요…
    </div>
  );
}

export default FetchingIndicator;
