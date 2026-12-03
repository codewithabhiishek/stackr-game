import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import confetti from "canvas-confetti";
import { StackEngine } from "./game/engine";
import type { Hud } from "./game/engine";
import { sfx } from "./game/audio";
import FeedbackModal from "./components/FeedbackModal";
import { MultiplayerModal } from "./components/MultiplayerModal";
import { RoomLeaderboard } from "./components/RoomLeaderboard";
import {
  randomRoomCode,
  StackHostBridge,
  type StackGuestLink,
  tryStackGuestLink,
} from "./game/multiplayer/peerTransport";
import type { StackPlayer, StackRoomState } from "./game/multiplayer/types";

const INITIAL: Hud = {
  phase: "menu",
  score: 0,
  best: 0,
  combo: 0,
  maxCombo: 0,
  perfects: 0,
  blocks: 0,
  batch: 1,
  newBest: false,
  clutch: false,
};

const IS_TOUCH =
  typeof window !== "undefined" &&
  ("ontouchstart" in window || navigator.maxTouchPoints > 0);

/* ------------------------------- icons (SVG) ------------------------------ */

function Svg({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const PlayIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M7 4.5v15l13-7.5z" fill="currentColor" stroke="none" />
  </Svg>
);
const PauseIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M8 5v14M16 5v14" />
  </Svg>
);
const SoundOnIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none" />
    <path d="M16.5 8.5a5 5 0 0 1 0 7" />
  </Svg>
);
const SoundOffIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none" />
    <path d="M17 9.5l5 5M22 9.5l-5 5" />
  </Svg>
);
const RestartIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M3.5 12a8.5 8.5 0 1 0 2.8-6.3" />
    <path d="M3.5 3.5v5h5" />
  </Svg>
);
const SkullIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M12 2a8 8 0 0 0-8 8c0 2.6 1.2 4.8 3 6.2V20a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3.8c1.8-1.4 3-3.6 3-6.2a8 8 0 0 0-8-8z" />
    <circle cx="9" cy="11" r="1.7" fill="currentColor" stroke="none" />
    <circle cx="15" cy="11" r="1.7" fill="currentColor" stroke="none" />
    <path d="M10.5 21v-2.5M13.5 21v-2.5" />
  </Svg>
);
const TapIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <circle cx="12" cy="13" r="2.6" fill="currentColor" stroke="none" />
    <path d="M12 3.5a9.5 9.5 0 0 1 9.5 9.5" />
    <path d="M12 7a6 6 0 0 1 6 6" />
    <path d="M12 20.5A9.5 9.5 0 0 1 2.5 13" />
  </Svg>
);
const TargetIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="3.5" />
    <circle cx="12" cy="12" r="0.4" fill="currentColor" />
  </Svg>
);
const HomeIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M4 11l8-7 8 7" />
    <path d="M6.5 9.5V20h11V9.5" />
  </Svg>
);
const BoltIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M13 2 4 14h6l-1 8 9-12h-6z" fill="currentColor" stroke="none" />
  </Svg>
);
const FullscreenIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
  </Svg>
);
const FullscreenExitIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M4 14h6v6m10-10h-6V4m0 6 7-7M3 21l7-7" />
  </Svg>
);
const FeedbackIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  </Svg>
);
const ShareIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
    <polyline points="16 6 12 2 8 6" />
    <line x1="12" y1="2" x2="12" y2="15" />
  </Svg>
);
const FriendsIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </Svg>
);

/* ------------------------------ small pieces ------------------------------ */

function GameButton({
  variant = "btn-amber",
  className = "",
  onClick,
  children,
  label,
}: {
  variant?: string;
  className?: string;
  onClick?: () => void;
  children: ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => {
        e.currentTarget.blur();
        onClick?.();
      }}
      className={`btn ${variant} ${className}`}
    >
      {children}
    </button>
  );
}

function Stat({
  label,
  value,
  color,
}: {
  label: string;
  value: ReactNode;
  color: string;
}) {
  return (
    <div className="border-2 border-ink bg-[#0a1320] px-2 py-1.5 sm:px-3 sm:py-2 min-w-0">
      <div className="text-[9px] sm:text-[10px] font-bold tracking-[0.16em] sm:tracking-[0.2em] text-white/45 truncate">
        {label}
      </div>
      <div className={`font-display text-xl sm:text-2xl leading-tight tabular-nums truncate ${color}`}>
        {value}
      </div>
    </div>
  );
}

function Key({ k }: { k: string }) {
  return <span className="keycap">{k}</span>;
}

/* -------------------------------- overlays -------------------------------- */

function MenuOverlay({
  best,
  onStart,
  onOpenMultiplayer,
  onOpenFeedback,
}: {
  best: number;
  onStart: () => void;
  onOpenMultiplayer: () => void;
  onOpenFeedback: () => void;
}) {
  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-[rgba(4,8,16,0.52)] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      onPointerDown={onStart}
    >
      <div
        className="my-auto w-full max-w-lg animate-pop py-4"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="relative -rotate-1">
          {best > 0 && (
            <div className="absolute -top-4 right-1 z-10 rotate-3 border-[3px] border-ink bg-amber px-3 py-1 font-display text-sm text-[#231a02] shadow-[4px_4px_0_rgba(0,0,0,0.5)]">
              BEST {best}
            </div>
          )}
          <h1 className="title-shadow animate-float font-display text-[17vw] leading-[0.9] text-white sm:text-[96px] lg:text-[116px]">
            STACK<span className="text-coral">R</span>
          </h1>
          <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-cyanx sm:mt-4 sm:text-[13px] sm:tracking-[0.22em]">
            one tap · infinite tower · zero excuses
          </p>
        </div>

        <div className="panel mt-6 rotate-[0.6deg] p-4 sm:p-5">
          <div className="text-[11px] font-bold tracking-[0.28em] text-white/45">
            HOW TO COOK
          </div>
          <ul className="mt-3 space-y-3 text-sm font-medium leading-snug text-white/85">
            <li className="flex items-start gap-3">
              <TapIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber" />
              <span>
                Tap, click or hit <Key k="SPACE" /> to drop the sliding block on
                the tower.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <TargetIcon className="mt-0.5 h-5 w-5 shrink-0 text-cyanx" />
              <span>
                Land it flush for a <b className="text-lime">PERFECT</b> — your
                heat rises and the block grows back.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <SkullIcon className="mt-0.5 h-5 w-5 shrink-0 text-coral" />
              <span>
                Hang off the edge and it gets sliced. Miss completely?{" "}
                <b className="text-coral">Tower&apos;s done.</b>
              </span>
            </li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-1.5 sm:gap-2">
            <span className="chip text-lime">PERFECT +20</span>
            <span className="chip text-lime">+5 / HEAT</span>
            <span className="chip text-amber">SLICE +10</span>
            <span className="chip text-cyanx">ALT 10 = +30</span>
            <span className="chip text-coral">MISS = L</span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <GameButton
            className="w-full px-8 py-4 text-2xl"
            onClick={onStart}
            label="Start game"
          >
            <PlayIcon className="h-6 w-6" />
            LET&apos;S COOK
          </GameButton>
          <GameButton
            variant="btn-cyan"
            className="w-full px-6 py-3 text-base"
            onClick={onOpenMultiplayer}
            label="Play with friends"
          >
            <FriendsIcon className="h-5 w-5" />
            PLAY WITH FRIENDS (ROOMS)
          </GameButton>
        </div>
        <p className="mt-3 text-center text-[11px] font-bold tracking-[0.28em] text-white/40">
          {IS_TOUCH ? "OR TAP ANYWHERE" : "OR SMASH SPACE"}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 font-mono text-[11px] tracking-[0.14em] text-white/50">
          <div className="flex items-center gap-1.5">
            <span>BUILT BY</span>
            <a
              href="https://abhiishek.is-a.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-amber underline decoration-amber/40 underline-offset-4 transition-colors hover:text-white hover:decoration-white"
            >
              ABHISHEK ↗
            </a>
          </div>
          <span className="hidden text-white/30 sm:inline">//</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenFeedback();
            }}
            className="flex items-center gap-1.5 border border-amber/40 bg-amber/10 px-2.5 py-1 text-[11px] font-bold text-amber shadow-[2px_2px_0_#05080f] transition-all hover:bg-amber hover:text-ink active:translate-x-0.5 active:translate-y-0.5"
          >
            <FeedbackIcon className="h-3.5 w-3.5" />
            <span>SUGGEST & FEEDBACK ↗</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function OverOverlay({
  hud,
  onRetry,
  onMenu,
  onOpenFeedback,
  roomState,
  myId,
  isHost,
  onKick,
  onExitRoom,
}: {
  hud: Hud;
  onRetry: () => void;
  onMenu: () => void;
  onOpenFeedback: () => void;
  roomState?: StackRoomState | null;
  myId?: string;
  isHost?: boolean;
  onKick?: (playerId: string) => void;
  onExitRoom?: () => void;
}) {
  useEffect(() => {
    if (hud.newBest && hud.score > 0) {
      try {
        confetti({
          particleCount: 65,
          spread: 70,
          origin: { y: 0.6 },
          colors: ["#a8ff3e", "#ffc857", "#53d8ff", "#ff5e5b"],
        });
      } catch {}
    }
  }, [hud.newBest, hud.score]);

  const [copiedShare, setCopiedShare] = useState(false);

  const handleShare = useCallback(() => {
    const text = `🧱 I just stacked ${hud.blocks} blocks with ${hud.perfects} PERFECT drops on STACKR! Score: ${hud.score}. Can you beat me? https://stackr-game-ten.vercel.app`;
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator
        .share({
          title: "STACKR — My Tower Run",
          text,
          url: "https://stackr-game-ten.vercel.app",
        })
        .catch(() => {});
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }
  }, [hud.blocks, hud.perfects, hud.score]);

  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-[rgba(6,4,10,0.55)] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      onPointerDown={roomState ? undefined : onRetry}
    >
      <div
        className="my-auto w-full max-w-md animate-pop py-4"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex -rotate-1 items-center gap-2.5 sm:gap-3">
          <SkullIcon className="h-9 w-9 shrink-0 text-coral sm:h-12 sm:w-12" />
          <div>
            <h2 className="title-shadow-sm font-display text-4xl leading-none text-white sm:text-6xl">
              FUMBLED.
            </h2>
            <p className="mt-2 text-xs font-bold uppercase tracking-[0.22em] text-white/55">
              the tower said L + ratio
            </p>
          </div>
        </div>

        <div className="panel mt-6 p-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold tracking-[0.28em] text-white/45">
                SCORE
              </div>
              <div className="font-display text-5xl leading-none tabular-nums text-amber sm:text-6xl">
                {hud.score}
              </div>
            </div>
            {hud.newBest && (
              <div className="animate-blink-soft rotate-3 border-[3px] border-ink bg-lime px-2.5 py-1 font-display text-xs text-[#0f1a02] shadow-[3px_3px_0_rgba(0,0,0,0.5)]">
                NEW BEST
              </div>
            )}
          </div>
          <div className="mt-4 sm:mt-5 grid grid-cols-3 gap-1.5 sm:gap-2.5">
            <Stat label="BEST" value={hud.best} color="text-cyanx" />
            <Stat label="MAX HEAT" value={`×${hud.maxCombo}`} color="text-lime" />
            <Stat label="HEIGHT" value={hud.blocks} color="text-coral" />
          </div>
          <div className="mt-3 text-center text-[11px] font-bold tracking-[0.24em] text-white/40">
            {hud.perfects} PERFECT {hud.perfects === 1 ? "DROP" : "DROPS"}
          </div>
        </div>

        {roomState && (
          <div className="panel mt-3 p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold tracking-[0.2em] text-cyanx uppercase">
                ROOM {roomState.roomCode} · ROUND {roomState.round} LEADERBOARD
              </span>
              <span className="text-[10px] font-bold text-amber">
                {roomState.status === "round_over" ? "ROUND COMPLETE" : "LIVE"}
              </span>
            </div>
            <RoomLeaderboard
              players={roomState.players}
              myId={myId || "host"}
              isHost={isHost}
              onKick={onKick}
            />
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          <GameButton
            className="w-full px-6 py-3.5 text-xl"
            onClick={onRetry}
            label="Play again"
          >
            <RestartIcon className="h-5 w-5" />
            {roomState ? (isHost ? "INSTANT RESPAWN ALL" : "REQUEST REMATCH") : "RUN IT BACK"}
          </GameButton>
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            <GameButton
              variant="btn-ghost"
              className="w-full px-1.5 py-2.5 text-[10px] sm:px-2 sm:text-xs"
              onClick={roomState && onExitRoom ? onExitRoom : onMenu}
              label={roomState ? "Exit room" : "Back to menu"}
            >
              <HomeIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>{roomState ? "EXIT ROOM" : "MENU"}</span>
            </GameButton>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleShare();
              }}
              className="btn btn-cyan w-full px-1.5 py-2.5 text-[10px] font-bold tracking-wider sm:px-2 sm:text-xs"
            >
              <ShareIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{copiedShare ? "COPIED!" : "SHARE"}</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenFeedback();
              }}
              className="btn btn-amber flex w-full items-center justify-center gap-1 px-1.5 py-2.5 text-[10px] font-bold tracking-wider sm:gap-1.5 sm:px-2 sm:text-xs"
            >
              <FeedbackIcon className="h-3.5 w-3.5 shrink-0" />
              <span>FEEDBACK</span>
            </button>
          </div>
        </div>

        <p className="mt-3 text-center text-[11px] font-bold tracking-[0.28em] text-white/40">
          {IS_TOUCH ? "OR TAP ANYWHERE" : "OR SMASH SPACE"}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 font-mono text-[10.5px] tracking-[0.14em] text-white/40">
          <div>
            BUILT BY{" "}
            <a
              href="https://abhiishek.is-a.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-amber underline decoration-amber/30 underline-offset-2 transition-colors hover:text-white"
            >
              ABHISHEK ↗
            </a>
          </div>
          <span>//</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenFeedback();
            }}
            className="text-amber underline decoration-amber/30 hover:text-white"
          >
            SUGGEST IDEAS ↗
          </button>
        </div>
      </div>
    </div>
  );
}

function PauseOverlay({
  onResume,
  onRestart,
  onMenu,
  onOpenFeedback,
}: {
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onOpenFeedback: () => void;
}) {
  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-[rgba(4,8,16,0.62)] p-4"
      onPointerDown={onResume}
    >
      <div
        className="my-auto w-full max-w-xs animate-pop text-center py-4"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <PauseIcon className="mx-auto h-10 w-10 text-cyanx" />
        <h2 className="title-shadow-sm mt-3 font-display text-4xl text-white sm:text-5xl">
          PAUSED
        </h2>
        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.24em] text-white/50">
          the tower can wait. probably.
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          <GameButton
            className="w-full py-3.5 text-lg"
            onClick={onResume}
            label="Resume"
          >
            <PlayIcon className="h-5 w-5" />
            RESUME
          </GameButton>
          <div className="grid grid-cols-2 gap-2">
            <GameButton
              variant="btn-cyan"
              className="w-full py-2.5 text-sm"
              onClick={onRestart}
              label="Restart"
            >
              <RestartIcon className="h-4 w-4" />
              RESTART
            </GameButton>
            <GameButton
              variant="btn-ghost"
              className="w-full py-2.5 text-sm"
              onClick={onMenu}
              label="Back to menu"
            >
              <HomeIcon className="h-4 w-4" />
              MENU
            </GameButton>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenFeedback();
            }}
            className="btn btn-amber flex w-full items-center justify-center gap-1.5 py-2.5 text-xs font-bold"
          >
            <FeedbackIcon className="h-4 w-4" />
            <span>SUGGEST & FEEDBACK</span>
          </button>
        </div>

        <div className="mt-5 flex items-center justify-center gap-1.5 font-mono text-[10.5px] tracking-[0.14em] text-white/40">
          <span>BUILT BY</span>
          <a
            href="https://abhiishek.is-a.dev/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-amber underline decoration-amber/30 underline-offset-2 transition-colors hover:text-white"
          >
            ABHISHEK ↗
          </a>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------- app ----------------------------------- */

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<StackEngine | null>(null);
  const [hud, setHud] = useState<Hud>(INITIAL);
  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem("stackr.muted") === "1";
    } catch {
      return false;
    }
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  // Multiplayer Room State
  const [mpOpen, setMpOpen] = useState(false);
  const [initialRoomCode, setInitialRoomCode] = useState("");
  const [roomMode, setRoomMode] = useState(false);
  const [roomState, setRoomState] = useState<StackRoomState | null>(null);
  const [myPlayerId, setMyPlayerId] = useState("host");
  const [isHost, setIsHost] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const hostBridgeRef = useRef<StackHostBridge | null>(null);
  const guestLinkRef = useRef<StackGuestLink | null>(null);
  const roomStateRef = useRef<StackRoomState | null>(null);
  const roomModeRef = useRef(false);
  const isHostRef = useRef(true);
  const myPlayerIdRef = useRef("host");
  roomModeRef.current = roomMode;
  isHostRef.current = isHost;
  myPlayerIdRef.current = myPlayerId;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const room = params.get("room");
    if (room && room.trim().length >= 4) {
      setInitialRoomCode(room.trim().toUpperCase().slice(0, 4));
      setMpOpen(true);
    }
  }, []);

  useEffect(() => {
    try {
      if (localStorage.getItem("stackr.muted") === "1") {
        sfx.setMuted(true);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (feedbackOpen && hud.phase === "playing") {
      engineRef.current?.togglePause();
    }
  }, [feedbackOpen, hud.phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new StackEngine(canvas, setHud);
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
      hostBridgeRef.current?.close();
      hostBridgeRef.current = null;
      guestLinkRef.current?.close();
      guestLinkRef.current = null;
    };
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      sfx.setMuted(next);
      try {
        localStorage.setItem("stackr.muted", next ? "1" : "0");
      } catch {}
      return next;
    });
  }, []);

  const toggleFullscreen = useCallback(() => {
    sfx.ui();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }
      if (e.code === "KeyM") toggleMute();
      if (e.code === "KeyF") toggleFullscreen();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleMute, toggleFullscreen]);

  const start = useCallback(() => {
    sfx.unlock();
    sfx.ui();
    engineRef.current?.startGame();
  }, []);
  const toMenu = useCallback(() => {
    sfx.ui();
    engineRef.current?.toMenu();
  }, []);

  const updateRoomAndBroadcast = useCallback((updater: (prev: StackRoomState) => StackRoomState) => {
    const prev = roomStateRef.current;
    if (!prev) return;
    const next = updater(prev);
    roomStateRef.current = next;
    setRoomState(next);
    hostBridgeRef.current?.broadcast({ type: "state_sync", state: next });
  }, []);

  const handleStartRoomMatch = useCallback(() => {
    if (!isHostRef.current || !roomStateRef.current) return;
    const nextRound =
      roomStateRef.current.status === "round_over"
        ? roomStateRef.current.round + 1
        : roomStateRef.current.round;
    const nextState: StackRoomState = {
      ...roomStateRef.current,
      status: "playing",
      round: nextRound,
      winnerId: null,
      players: roomStateRef.current.players.map((p) => ({
        ...p,
        score: 0,
        blocks: 0,
        combo: 0,
        maxCombo: 0,
        perfects: 0,
        alive: true,
      })),
    };
    roomStateRef.current = nextState;
    setRoomState(nextState);
    setRoomMode(true);
    roomModeRef.current = true;
    setMpOpen(false);
    hostBridgeRef.current?.broadcast({ type: "start_round", round: nextRound });
    hostBridgeRef.current?.broadcast({ type: "state_sync", state: nextState });
    sfx.unlock();
    sfx.ui();
    engineRef.current?.startGame();
  }, []);

  const handleHostRoom = useCallback(
    (name: string) => {
      hostBridgeRef.current?.close();
      guestLinkRef.current?.close();
      guestLinkRef.current = null;

      const code = randomRoomCode();
      const hostPlayer: StackPlayer = {
        id: "host",
        name: (name || "StackKing").slice(0, 15),
        score: 0,
        blocks: 0,
        combo: 0,
        maxCombo: 0,
        perfects: 0,
        alive: true,
        wins: 0,
        connected: true,
        isHost: true,
      };
      const initial: StackRoomState = {
        roomCode: code,
        status: "lobby",
        round: 1,
        countdown: 0,
        winnerId: null,
        players: [hostPlayer],
      };
      roomStateRef.current = initial;
      setRoomState(initial);
      setIsHost(true);
      isHostRef.current = true;
      setMyPlayerId("host");
      myPlayerIdRef.current = "host";
      setConnectionError(null);

      hostBridgeRef.current = new StackHostBridge(code, {
        onGuestJoin: (playerId, guestName) => {
          updateRoomAndBroadcast((prev) => {
            const exists = prev.players.some((p) => p.id === playerId);
            const guest: StackPlayer = {
              id: playerId,
              name: (guestName || "Player").slice(0, 15),
              score: 0,
              blocks: 0,
              combo: 0,
              maxCombo: 0,
              perfects: 0,
              alive: prev.status === "lobby",
              wins: 0,
              connected: true,
              isHost: false,
            };
            const players = exists
              ? prev.players.map((p) => (p.id === playerId ? { ...p, ...guest } : p))
              : [...prev.players, guest];
            const next = { ...prev, players };
            hostBridgeRef.current?.sendTo(playerId, {
              type: "welcome",
              playerId,
              state: next,
            });
            return next;
          });
        },
        onGuestProgress: (playerId, payload) => {
          updateRoomAndBroadcast((prev) => {
            const players = prev.players.map((p) =>
              p.id === playerId
                ? {
                    ...p,
                    score: payload.score,
                    blocks: payload.blocks,
                    combo: payload.combo,
                    maxCombo: payload.maxCombo,
                    perfects: payload.perfects,
                    alive: payload.alive,
                  }
                : p
            );
            const allDone =
              prev.status === "playing" &&
              players.length > 0 &&
              players.every((p) => !p.alive || !p.connected);
            if (!allDone) return { ...prev, players };

            const top = [...players].sort(
              (a, b) => b.score - a.score || b.blocks - a.blocks
            )[0];
            return {
              ...prev,
              status: "round_over",
              winnerId: top?.id ?? null,
              players: players.map((p) =>
                top && p.id === top.id ? { ...p, wins: p.wins + 1 } : p
              ),
            };
          });
        },
        onGuestLeave: (playerId) => {
          updateRoomAndBroadcast((prev) => ({
            ...prev,
            players: prev.players.filter((p) => p.id !== playerId),
          }));
        },
        onGuestRematch: () => {
          handleStartRoomMatch();
        },
      });
    },
    [handleStartRoomMatch, updateRoomAndBroadcast]
  );

  const handleJoinRoom = useCallback(async (code: string, name: string) => {
    setIsConnecting(true);
    setConnectionError(null);
    try {
      hostBridgeRef.current?.close();
      hostBridgeRef.current = null;
      guestLinkRef.current?.close();

      const link = await tryStackGuestLink(code);
      guestLinkRef.current = link;
      setIsHost(false);
      isHostRef.current = false;

      link.onMessage((msg) => {
        if (msg.type === "welcome") {
          setMyPlayerId(msg.playerId);
          myPlayerIdRef.current = msg.playerId;
          roomStateRef.current = msg.state;
          setRoomState(msg.state);
          setRoomMode(true);
          roomModeRef.current = true;
        } else if (msg.type === "state_sync") {
          roomStateRef.current = msg.state;
          setRoomState(msg.state);
        } else if (msg.type === "start_round") {
          setMpOpen(false);
          setRoomMode(true);
          roomModeRef.current = true;
          sfx.unlock();
          sfx.ui();
          engineRef.current?.startGame();
        } else if (msg.type === "kicked") {
          link.close();
          guestLinkRef.current = null;
          setRoomMode(false);
          roomModeRef.current = false;
          setRoomState(null);
          roomStateRef.current = null;
          setConnectionError("You were removed from the room.");
          setMpOpen(true);
          engineRef.current?.toMenu();
        }
      });

      link.onDisconnect(() => {
        guestLinkRef.current = null;
        setRoomMode(false);
        roomModeRef.current = false;
        setRoomState(null);
        roomStateRef.current = null;
        setConnectionError("Host disconnected from the room.");
        setMpOpen(true);
        engineRef.current?.toMenu();
      });

      link.send({ type: "join", name: (name || "Player").slice(0, 15) });
    } catch (err: unknown) {
      setConnectionError(
        err instanceof Error ? err.message : "Failed to connect to room."
      );
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const handleExitRoom = useCallback(() => {
    hostBridgeRef.current?.close();
    hostBridgeRef.current = null;
    if (guestLinkRef.current) {
      guestLinkRef.current.send({ type: "leave" });
      guestLinkRef.current.close();
      guestLinkRef.current = null;
    }
    setRoomMode(false);
    roomModeRef.current = false;
    setRoomState(null);
    roomStateRef.current = null;
    setIsHost(true);
    isHostRef.current = true;
    toMenu();
  }, [toMenu]);

  const handleRoomRetry = useCallback(() => {
    if (!roomModeRef.current) {
      start();
      return;
    }
    if (isHostRef.current) {
      handleStartRoomMatch();
    } else {
      guestLinkRef.current?.send({ type: "rematch" });
    }
  }, [handleStartRoomMatch, start]);

  // Sync local StackEngine HUD progress to the room leaderboard in real time
  useEffect(() => {
    if (!roomMode || hud.phase === "menu") return;
    const alive = hud.phase !== "over";
    if (isHostRef.current) {
      updateRoomAndBroadcast((prev) => {
        if (prev.status === "lobby") return prev;
        const players = prev.players.map((p) =>
          p.id === "host"
            ? {
                ...p,
                score: hud.score,
                blocks: hud.blocks,
                combo: hud.combo,
                maxCombo: hud.maxCombo,
                perfects: hud.perfects,
                alive,
              }
            : p
        );
        const allDone =
          prev.status === "playing" &&
          players.length > 0 &&
          players.every((p) => !p.alive || !p.connected);
        if (!allDone) return { ...prev, players };

        const top = [...players].sort(
          (a, b) => b.score - a.score || b.blocks - a.blocks
        )[0];
        return {
          ...prev,
          status: "round_over",
          winnerId: top?.id ?? null,
          players: players.map((p) =>
            top && p.id === top.id ? { ...p, wins: p.wins + 1 } : p
          ),
        };
      });
    } else {
      guestLinkRef.current?.send({
        type: "progress",
        score: hud.score,
        blocks: hud.blocks,
        combo: hud.combo,
        maxCombo: hud.maxCombo,
        perfects: hud.perfects,
        alive,
      });
    }
  }, [
    roomMode,
    hud.phase,
    hud.score,
    hud.blocks,
    hud.combo,
    hud.maxCombo,
    hud.perfects,
    updateRoomAndBroadcast,
  ]);
  const togglePause = useCallback(() => {
    sfx.ui();
    engineRef.current?.togglePause();
  }, []);

  const inGame = hud.phase !== "menu";

  return (
    <div
      className="fixed inset-0 select-none overflow-hidden bg-ink font-body text-white"
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full cursor-pointer touch-none"
      />

      {/* High heat vignette glow on streak */}
      {hud.combo >= 4 && hud.phase === "playing" && (
        <div
          className="pointer-events-none absolute inset-0 z-0 transition-all duration-300"
          style={{
            boxShadow: `inset 0 0 ${Math.min(110, hud.combo * 16)}px rgba(255, 94, 91, ${Math.min(0.38, (hud.combo / 14) * 0.38)})`,
          }}
        />
      )}

      {/* ------------------------------- HUD ------------------------------- */}
      {inGame && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 px-2 pb-2 pt-[max(0.6rem,env(safe-area-inset-top))] sm:gap-3 sm:p-5 sm:pt-5">
            <div className="flex flex-col items-start gap-2">
              <div
                className={`panel relative px-3 py-2 sm:px-5 sm:py-3 ${
                  hud.clutch ? "animate-clutch" : ""
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block h-2 w-2 sm:h-2.5 sm:w-2.5 ${
                      hud.clutch ? "bg-coral" : "bg-lime"
                    }`}
                  />
                  <span className="text-[10px] font-bold tracking-[0.24em] text-cyanx sm:text-[11px]">
                    SCORE
                  </span>
                  <span className="ml-auto border border-cyanx/40 bg-cyanx/10 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-cyanx">
                    B{hud.batch}
                  </span>
                </div>
                <div className="font-display text-3xl leading-none tabular-nums sm:text-4xl lg:text-5xl">
                  {hud.score}
                </div>
                {hud.clutch && (
                  <div className="absolute -right-3 -top-3 rotate-6 border-2 border-ink bg-coral px-2 py-0.5 font-display text-[10px] text-[#1c0506]">
                    CLUTCH
                  </div>
                )}
              </div>
              {roomMode && roomState && hud.phase === "playing" && (
                <RoomLeaderboard
                  players={roomState.players}
                  myId={myPlayerId}
                  compact
                />
              )}
            </div>

            <div className="flex flex-col items-end gap-2 sm:gap-2.5">
              <div className="panel px-3 py-1.5 text-right sm:px-4 sm:py-2">
                <div>
                  <span className="text-[10px] font-bold tracking-[0.24em] text-amber sm:text-[11px]">
                    BEST
                  </span>
                  <span className="ml-2 font-display text-lg tabular-nums sm:text-xl">
                    {hud.best}
                  </span>
                </div>
                <div className="mt-0.5">
                  <span className="text-[10px] font-bold tracking-[0.24em] text-cyanx/70">
                    HIGH
                  </span>
                  <span className="ml-2 font-display text-sm tabular-nums text-white/85">
                    {hud.blocks}
                  </span>
                </div>
              </div>
              <div className="pointer-events-auto flex gap-2">
                <button
                  type="button"
                  className="iconbtn"
                  aria-label={hud.phase === "paused" ? "Resume" : "Pause"}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    togglePause();
                  }}
                >
                  {hud.phase === "paused" ? (
                    <PlayIcon className="h-5 w-5" />
                  ) : (
                    <PauseIcon className="h-5 w-5" />
                  )}
                </button>
                <button
                  type="button"
                  className="iconbtn"
                  aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen (F)"}
                  title={isFullscreen ? "Exit Fullscreen (F)" : "Fullscreen (F)"}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    toggleFullscreen();
                  }}
                >
                  {isFullscreen ? (
                    <FullscreenExitIcon className="h-5 w-5" />
                  ) : (
                    <FullscreenIcon className="h-5 w-5" />
                  )}
                </button>
                <button
                  type="button"
                  className="iconbtn"
                  aria-label={muted ? "Unmute" : "Mute"}
                  title={muted ? "Unmute (M)" : "Mute (M)"}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    toggleMute();
                  }}
                >
                  {muted ? (
                    <SoundOffIcon className="h-5 w-5" />
                  ) : (
                    <SoundOnIcon className="h-5 w-5" />
                  )}
                </button>
                <button
                  type="button"
                  className="iconbtn"
                  aria-label="Suggestions & Feedback"
                  title="Suggestions & Feedback"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setFeedbackOpen(true);
                  }}
                >
                  <FeedbackIcon className="h-5 w-5 text-amber" />
                </button>
              </div>
            </div>
          </div>

          {/* heat combo meter */}
          {hud.combo >= 2 && hud.phase === "playing" && (
            <div className="pointer-events-none absolute bottom-[max(3.8rem,env(safe-area-inset-bottom))] left-1/2 z-10 -translate-x-1/2 sm:bottom-20">
              <div key={hud.combo} className="animate-combo-pop panel px-3 py-2 sm:px-4 sm:py-2.5">
                <div className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.22em] text-lime">
                    <BoltIcon className="h-3.5 w-3.5" />
                    HEAT
                  </span>
                  <span className="font-display text-lg leading-none text-white">
                    ×{hud.combo}
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-36 border-2 border-ink bg-[#0a1320] sm:w-48">
                  <div
                    className="heatbar h-full transition-[width] duration-200 ease-out"
                    style={{ width: `${Math.min(100, (hud.combo / 12) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* control hints (responsive for wide desktop only — prevents collision on iPad/tablet) */}
          <div className="pointer-events-none absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-10 hidden -translate-x-1/2 items-center gap-2.5 min-[1200px]:flex">
            <Key k="SPACE" />
            <span className="text-[11px] font-bold tracking-[0.18em] text-white/50">
              DROP
            </span>
            <Key k="P" />
            <span className="text-[11px] font-bold tracking-[0.18em] text-white/50">
              PAUSE
            </span>
            <Key k="F" />
            <span className="text-[11px] font-bold tracking-[0.18em] text-white/50">
              FULLSCREEN
            </span>
            <Key k="R" />
            <span className="text-[11px] font-bold tracking-[0.18em] text-white/50">
              RESTART
            </span>
            <Key k="M" />
            <span className="text-[11px] font-bold tracking-[0.18em] text-white/50">
              MUTE
            </span>
          </div>
          {hud.phase === "playing" && (
            <div className="animate-blink-soft pointer-events-none absolute bottom-[max(1.2rem,env(safe-area-inset-bottom))] left-1/2 z-10 -translate-x-1/2 text-[11px] font-bold tracking-[0.34em] text-white/50 min-[1200px]:hidden">
              TAP TO DROP
            </div>
          )}
        </>
      )}

      {/* ----------------------------- overlays ---------------------------- */}
      {hud.phase === "menu" && (
        <MenuOverlay
          best={hud.best}
          onStart={start}
          onOpenMultiplayer={() => setMpOpen(true)}
          onOpenFeedback={() => setFeedbackOpen(true)}
        />
      )}
      {hud.phase === "over" && (
        <OverOverlay
          hud={hud}
          onRetry={handleRoomRetry}
          onMenu={toMenu}
          onOpenFeedback={() => setFeedbackOpen(true)}
          roomState={roomMode ? roomState : null}
          myId={myPlayerId}
          isHost={isHost}
          onKick={(pid) => hostBridgeRef.current?.kick(pid)}
          onExitRoom={handleExitRoom}
        />
      )}
      {hud.phase === "paused" && (
        <PauseOverlay
          onResume={togglePause}
          onRestart={roomMode ? handleRoomRetry : start}
          onMenu={roomMode ? handleExitRoom : toMenu}
          onOpenFeedback={() => setFeedbackOpen(true)}
        />
      )}

      {/* persistent corner branding & feedback (only during active play on wide desktop to prevent duplicate branding with overlays) */}
      {hud.phase === "playing" && (
        <div className="pointer-events-auto absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-4 z-10 hidden items-center gap-2.5 font-mono text-[10.5px] tracking-[0.14em] text-white/40 min-[1200px]:flex">
          <div>
            BUILT BY{" "}
            <a
              href="https://abhiishek.is-a.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-white/70 underline decoration-white/20 transition-colors hover:text-amber hover:decoration-amber"
            >
              ABHISHEK ↗
            </a>
          </div>
          <span className="text-white/25">//</span>
          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            className="inline-flex items-center gap-1 font-bold text-amber underline decoration-amber/30 transition-colors hover:text-white"
          >
            <FeedbackIcon className="h-3.5 w-3.5" />
            <span>FEEDBACK</span>
          </button>
        </div>
      )}

      {/* Suggestion & Feedback Modal with Strix Security */}
      <FeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        stats={{ score: hud.score, best: hud.best, blocks: hud.blocks }}
      />

      <MultiplayerModal
        isOpen={mpOpen}
        onClose={() => {
          setMpOpen(false);
          if (!roomModeRef.current) {
            hostBridgeRef.current?.close();
            hostBridgeRef.current = null;
            guestLinkRef.current?.close();
            guestLinkRef.current = null;
            setRoomState(null);
            roomStateRef.current = null;
          }
        }}
        onHostRoom={handleHostRoom}
        onJoinRoom={handleJoinRoom}
        onStartMatch={handleStartRoomMatch}
        onKickPlayer={(pid) => hostBridgeRef.current?.kick(pid)}
        onLeaveRoom={() => {
          setMpOpen(false);
          handleExitRoom();
        }}
        initialRoomCode={initialRoomCode}
        hostRoomCode={roomState?.roomCode ?? null}
        players={roomState?.players ?? []}
        myId={myPlayerId}
        isHost={isHost}
        isConnecting={isConnecting}
        connectionError={connectionError}
      />
    </div>
  );
}
