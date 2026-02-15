"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface UserData {
  name: string;
  fpBalance: number;
  coinBalance: number;
  xpBalance: number;
  level: number;
  streakCount: number;
  lastActiveAt: string;
}

export default function Dashboard() {
  const [user, setUser] = useState<UserData | null>(null);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user));
  }, []);

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="text-zinc-500">Loading...</div>
      </div>
    );
  }

  const xpForNextLevel = Math.round(100 * Math.pow(1.5, user.level - 1));
  const levelProgress = Math.min(100, (user.xpBalance / xpForNextLevel) * 100);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">LockedInTycoon</h1>
          <p className="text-zinc-500 text-sm">Welcome back, {user.name}</p>
        </div>
        <div className="bg-indigo-600 text-white text-sm font-bold px-3 py-1 rounded-full">
          Lv. {user.level}
        </div>
      </div>

      {/* Level Progress */}
      <div>
        <div className="flex justify-between text-xs text-zinc-400 mb-1">
          <span>Level {user.level}</span>
          <span>{user.xpBalance} / {xpForNextLevel} XP</span>
        </div>
        <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-500 rounded-full transition-all duration-500"
            style={{ width: `${levelProgress}%` }}
          />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-indigo-400">{user.fpBalance}</div>
          <div className="text-xs text-zinc-500 mt-1">Focus Points</div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-yellow-400">{user.coinBalance}</div>
          <div className="text-xs text-zinc-500 mt-1">Coins</div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-orange-400">{user.streakCount}</div>
          <div className="text-xs text-zinc-500 mt-1">Day Streak</div>
        </div>
      </div>

      {/* Quick Actions */}
      <Link
        href="/timer"
        className="w-full py-4 bg-green-600 hover:bg-green-500 text-white text-lg font-bold rounded-xl transition-colors text-center block"
      >
        Start Focus Session
      </Link>

      <Link
        href="/city"
        className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium rounded-xl transition-colors text-center block border border-zinc-700"
      >
        View Your City
      </Link>
    </div>
  );
}
