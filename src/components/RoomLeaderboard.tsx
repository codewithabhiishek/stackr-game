import { useState } from "react";
import type { StackPlayer } from "../game/multiplayer/types";

interface RoomLeaderboardProps {
  players: StackPlayer[];
  myId: string;
  compact?: boolean;
  isHost?: boolean;
  onKick?: (playerId: string) => void;
}

const RANK_BADGE: Record<number, string> = {
  1: "bg-amber text-[#1c1402]",
  2: "bg-[#cbd5e1] text-[#0b1322]",
  3: "bg-[#d97745] text-[#1a0b04]",
};

export function RoomLeaderboard({
  players,
  myId,
  compact = false,
  isHost = false,
  onKick,
}: RoomLeaderboardProps) {
  const [confirmKick, setConfirmKick] = useState<string | null>(null);

  const sorted = [...players].sort(
    (a, b) =>
      b.score - a.score ||
      b.blocks - a.blocks ||
      b.wins - a.wins ||
      a.name.localeCompare(b.name)
  );

  if (compact) {
    return (
      <div className="panel w-36 sm:w-52 p-1.5 sm:p-2.5 pointer-events-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-1 mb-1.5">
          <span className="text-[9px] sm:text-[10px] font-bold tracking-[0.2em] text-cyanx uppercase">
            ROOM LIVE
          </span>
          <span className="text-[9px] font-mono font-bold text-white/50">
            {players.filter((p) => p.alive).length}/{players.length} UP
          </span>
        </div>
        <div className="flex flex-col gap-1 max-h-36 overflow-y-auto">
          {sorted.map((p, idx) => {
            const rank = idx + 1;
            const isMe = p.id === myId;
            return (
              <div
                key={p.id}
                className={`flex items-center gap-1.5 px-1.5 py-1 border text-[11px] ${
                  isMe
                    ? "border-amber/60 bg-amber/10"
                    : "border-white/10 bg-[#07101d]"
                } ${!p.alive ? "opacity-55" : ""}`}
              >
                <span
                  className={`w-4 h-4 flex items-center justify-center font-display text-[9px] font-bold shrink-0 ${
                    RANK_BADGE[rank] ?? "bg-white/10 text-white/75"
                  }`}
                >
                  {rank}
                </span>
                <span className="flex-1 min-w-0 truncate font-bold text-white">
                  {p.name}
                </span>
                {!p.alive && (
                  <span className="text-[8px] font-bold text-coral shrink-0">
                    OUT
                  </span>
                )}
                <span className="font-display text-xs tabular-nums text-lime shrink-0">
                  {p.score}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-1.5">
      {sorted.map((p, idx) => {
        const rank = idx + 1;
        const isMe = p.id === myId;
        return (
          <div
            key={p.id}
            className={`flex items-center gap-2.5 px-3 py-2 border-2 transition-colors ${
              isMe
                ? "border-amber bg-amber/10"
                : "border-ink bg-[#0a1320]"
            } ${!p.connected ? "opacity-50" : ""}`}
          >
            <span
              className={`w-6 h-6 flex items-center justify-center font-display text-xs font-bold shrink-0 ${
                RANK_BADGE[rank] ?? "bg-white/10 text-white/75"
              }`}
            >
              #{rank}
            </span>

            <div className="flex-1 min-w-0 text-left">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm text-white truncate">
                  {p.name}
                </span>
                {p.isHost && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 bg-amber/20 border border-amber/40 text-amber shrink-0">
                    HOST
                  </span>
                )}
                {isMe && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 bg-cyanx/20 border border-cyanx/40 text-cyanx shrink-0">
                    YOU
                  </span>
                )}
              </div>
              <div className="text-[10px] font-mono text-white/55 flex items-center gap-2 mt-0.5">
                <span>{p.blocks} BLKS</span>
                <span>·</span>
                <span>{p.perfects} PERF</span>
                <span>·</span>
                <span className="text-amber">{p.wins} WIN{p.wins === 1 ? "" : "S"}</span>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="font-display text-lg tabular-nums text-lime leading-none">
                {p.score}
              </div>
              <div className="text-[9px] font-bold text-white/45 mt-0.5">
                {p.alive ? "ACTIVE" : "TOPPED"}
              </div>
            </div>

            {isHost && !isMe && onKick && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirmKick === p.id) {
                    onKick(p.id);
                    setConfirmKick(null);
                  } else {
                    setConfirmKick(p.id);
                  }
                }}
                onMouseLeave={() => {
                  if (confirmKick === p.id) setConfirmKick(null);
                }}
                className={`px-2 py-1 text-[10px] font-bold border shrink-0 cursor-pointer ${
                  confirmKick === p.id
                    ? "border-coral bg-coral text-[#1c0506]"
                    : "border-white/20 text-white/60 hover:border-coral hover:text-coral"
                }`}
              >
                {confirmKick === p.id ? "KICK?" : "✕"}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
