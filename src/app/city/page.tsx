import Link from "next/link";

export default function CityPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
      <div className="text-6xl">🏙️</div>
      <h2 className="text-xl font-bold text-zinc-400">City Coming Soon</h2>
      <p className="text-zinc-600 text-sm text-center max-w-xs">
        Complete focus sessions to earn coins, then build your city here.
      </p>
      <Link
        href="/timer"
        className="mt-4 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl transition-colors"
      >
        Start Earning
      </Link>
    </div>
  );
}
