export default function NewsState({ query, empty, children }) {
  if (query.isPending) {
    return <p role="status" className="py-10 text-sm text-gray-600">기사를 불러오는 중이에요.</p>;
  }
  if (query.isError) {
    const missing = query.error?.response?.status === 404;
    return (
      <>
        <div role="alert" className="py-6 text-sm text-gray-700">
          <p>{missing ? "기사를 찾을 수 없어요." : "기사를 불러오지 못했어요."}</p>
          {!missing && <button type="button" className="mt-3 font-bold text-brand-600" onClick={() => query.refetch()}>다시 시도</button>}
        </div>
        {!missing && query.data && children}
      </>
    );
  }
  return empty ? <p className="py-10 text-sm text-gray-600">{empty}</p> : children;
}
