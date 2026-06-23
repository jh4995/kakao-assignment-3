// architecture.md §4: Server Component — 정적 로딩 UI, 인터랙션 없음.
// error-cases.md UI-004: 데이터 로딩 중 노출.
// "use client" 없음.

export default function Loading() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-6">
      {/* 주간 캘린더 스켈레톤 */}
      <div className="grid grid-cols-7 gap-1 bg-white border rounded-xl p-2 shadow-sm animate-pulse">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center py-2 gap-1">
            <div className="h-3 w-4 bg-gray-200 rounded" />
            <div className="h-4 w-5 bg-gray-200 rounded" />
          </div>
        ))}
      </div>

      {/* 헤더 스켈레톤 */}
      <div className="flex items-center justify-between mt-6 mb-4 animate-pulse">
        <div className="h-5 w-28 bg-gray-200 rounded" />
        <div className="h-9 w-20 bg-gray-200 rounded-lg" />
      </div>

      {/* 목록 스켈레톤 */}
      <ul className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <li
            key={i}
            className="flex items-center gap-3 p-3 bg-white border rounded-lg shadow-sm animate-pulse"
          >
            <div className="w-5 h-5 rounded-full bg-gray-200 flex-shrink-0" />
            <div className="flex-1 h-4 bg-gray-200 rounded" />
            <div className="h-4 w-8 bg-gray-200 rounded" />
            <div className="h-4 w-8 bg-gray-200 rounded" />
          </li>
        ))}
      </ul>
    </main>
  );
}
