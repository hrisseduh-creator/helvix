export default function PosLoading() {
  return (
    <div
      className="space-y-4 animate-pulse"
      aria-busy="true"
      aria-label="Memuat data..."
    >
      <div className="h-11 w-full rounded-xl bg-[#1E293B]" />
      <div className="flex gap-2">
        <div className="h-11 w-20 rounded-xl bg-[#1E293B]" />
        <div className="h-11 w-24 rounded-xl bg-[#1E293B]" />
        <div className="h-11 w-20 rounded-xl bg-[#1E293B]" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="h-32 w-full rounded-2xl bg-[#1E293B]" />
        <div className="h-32 w-full rounded-2xl bg-[#1E293B]" />
        <div className="h-32 w-full rounded-2xl bg-[#1E293B]" />
      </div>
    </div>
  );
}
