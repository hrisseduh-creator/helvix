export default function TrackLoading() {
  return (
    <div
      className="min-h-screen bg-[#0F172A] px-4 py-6 md:px-6"
      aria-busy="true"
      aria-label="Memuat status cucian..."
    >
      <div className="mx-auto max-w-md space-y-4 animate-pulse md:max-w-5xl">
        <div className="h-14 w-full rounded-xl bg-[#1E293B]" />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          <div className="space-y-4 md:col-span-7">
            <div className="h-32 w-full rounded-2xl bg-[#1E293B]" />
            <div className="h-64 w-full rounded-2xl bg-[#1E293B]" />
          </div>
          <div className="space-y-4 md:col-span-5">
            <div className="h-44 w-full rounded-2xl bg-[#1E293B]" />
            <div className="h-24 w-full rounded-2xl bg-[#1E293B]" />
          </div>
        </div>
      </div>
    </div>
  );
}
