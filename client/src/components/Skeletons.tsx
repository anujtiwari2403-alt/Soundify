export function CardSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-[#181818] rounded-lg p-4 animate-pulse"
        >
          <div className="aspect-square w-full rounded-md bg-white/10 mb-4" />
          <div className="h-4 w-3/4 bg-white/10 rounded mb-2" />
          <div className="h-3 w-1/2 bg-white/10 rounded" />
        </div>
      ))}
    </div>
  );
}

export function TrackRowSkeletonList({ count = 6 }: { count?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex items-center gap-4 px-4 py-2.5 rounded-md animate-pulse"
        >
          <div className="w-5 h-4 bg-white/10 rounded" />
          <div className="w-10 h-10 bg-white/10 rounded shrink-0" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3.5 w-44 bg-white/10 rounded" />
            <div className="h-3 w-28 bg-white/10 rounded" />
          </div>
          <div className="h-3 w-12 bg-white/10 rounded" />
        </div>
      ))}
    </div>
  );
}
