import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { StackPlayer } from "../game/multiplayer/types";

interface MultiplayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onHostRoom: (name: string) => void;
  onJoinRoom: (code: string, name: string) => void;
  onStartMatch: () => void;
  onKickPlayer?: (playerId: string) => void;
  onLeaveRoom?: () => void;
  initialRoomCode?: string;
  hostRoomCode?: string | null;
  players: StackPlayer[];
  myId: string;
  isHost: boolean;
  isConnecting: boolean;
  connectionError: string | null;
}

export function MultiplayerModal({
  isOpen,
  onClose,
  onHostRoom,
  onJoinRoom,
  onStartMatch,
  onKickPlayer,
  onLeaveRoom,
  initialRoomCode = "",
  hostRoomCode,
  players,
  myId,
  isHost,
  isConnecting,
  connectionError,
}: MultiplayerModalProps) {
  const [tab, setTab] = useState<"create" | "join">(() =>
    initialRoomCode ? "join" : "create"
  );
  const [playerName, setPlayerName] = useState(() => {
    try {
      return localStorage.getItem("stackr.playerName") || "StackKing";
    } catch {
      return "StackKing";
    }
  });
  const [inputCode, setInputCode] = useState(() =>
    initialRoomCode.toUpperCase().slice(0, 4)
  );
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [qrZoomed, setQrZoomed] = useState(false);

  useEffect(() => {
    if (!qrZoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setQrZoomed(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [qrZoomed]);

  useEffect(() => {
    if (initialRoomCode) {
      setTab("join");
      setInputCode(initialRoomCode.toUpperCase().slice(0, 4));
    }
  }, [initialRoomCode]);

  useEffect(() => {
    if (isOpen && tab === "create" && !hostRoomCode) {
      onHostRoom(playerName);
    }
  }, [isOpen, tab, hostRoomCode, onHostRoom, playerName]);

  if (!isOpen) return null;

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const inviteUrl = hostRoomCode ? `${origin}?room=${hostRoomCode}` : "";

  const handleNameChange = (val: string) => {
    const trimmed = val.slice(0, 15);
    setPlayerName(trimmed);
    try {
      localStorage.setItem("stackr.playerName", trimmed);
    } catch {
      /* ignore */
    }
  };

  const copyCode = () => {
    if (!hostRoomCode) return;
    navigator.clipboard.writeText(hostRoomCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const copyLink = () => {
    if (!inviteUrl) return;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(4,8,16,0.84)] backdrop-blur-sm pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))] sm:p-5"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="relative w-full max-w-xl border-[3px] border-ink bg-[#0d1829] shadow-[8px_8px_0_#03060c] flex flex-col max-h-full sm:max-h-[92dvh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b-2 border-ink bg-[#08101c] shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg sm:text-xl text-white tracking-wider">
                STACKR <span className="text-coral">ARENA</span>
              </h2>
              <span className="px-2 py-0.5 text-[9px] font-bold tracking-widest bg-cyanx/15 border border-cyanx/40 text-cyanx">
                P2P ROOMS
              </span>
            </div>
            <p className="text-[11px] text-white/55 truncate">
              2–8 players · Live tower race &amp; leaderboard
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 border-2 border-ink bg-[#122036] text-white/70 hover:text-coral hover:border-coral font-bold flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-2 bg-[#070e19] border-b-2 border-ink shrink-0">
          <button
            type="button"
            onClick={() => {
              setTab("create");
              if (!hostRoomCode) onHostRoom(playerName);
            }}
            className={`py-2 font-display text-xs tracking-wider border-2 cursor-pointer transition-colors ${
              tab === "create"
                ? "border-amber bg-amber text-[#1c1402]"
                : "border-ink bg-[#0d1829] text-white/65 hover:text-white"
            }`}
          >
            HOST ROOM
          </button>
          <button
            type="button"
            onClick={() => setTab("join")}
            className={`py-2 font-display text-xs tracking-wider border-2 cursor-pointer transition-colors ${
              tab === "join"
                ? "border-cyanx bg-cyanx text-[#04141b]"
                : "border-ink bg-[#0d1829] text-white/65 hover:text-white"
            }`}
          >
            JOIN ROOM
          </button>
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-5 overflow-y-auto flex-1 flex flex-col gap-3.5 text-xs">
          {/* Gamer Tag */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 border-2 border-ink bg-[#08111e]">
            <div>
              <div className="text-[10px] font-bold tracking-[0.2em] text-cyanx uppercase">
                YOUR TAG
              </div>
              <div className="text-[11px] text-white/60">
                Shown on the live room leaderboard
              </div>
            </div>
            <input
              type="text"
              maxLength={15}
              value={playerName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Enter tag"
              className="px-3 py-1.5 border-2 border-ink bg-[#040a12] text-amber font-bold text-xs focus:outline-none focus:border-amber sm:w-44"
            />
          </div>

          {tab === "create" && (
            <>
              {/* Room Code + QR */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 border-2 border-ink bg-[#08111e]">
                <div className="flex flex-col justify-between gap-2.5">
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.18em] text-white/55">
                      <span>ROOM CODE</span>
                      <span className="text-lime">LIVE</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 mt-1.5">
                      {(hostRoomCode || "....").split("").map((ch, i) => (
                        <div
                          key={i}
                          className="py-2.5 border-2 border-ink bg-[#040a12] flex items-center justify-center font-display text-2xl text-amber"
                        >
                          {ch}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={copyCode}
                      className="btn btn-cyan w-full py-2 text-[11px]"
                    >
                      {copiedCode ? "✓ CODE COPIED" : "COPY ROOM CODE"}
                    </button>
                    <button
                      type="button"
                      onClick={copyLink}
                      className="btn btn-amber w-full py-2 text-[11px]"
                    >
                      {copiedLink ? "✓ INVITE LINK COPIED" : "COPY 1-CLICK INVITE LINK"}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setQrZoomed(true)}
                  className="flex flex-col items-center justify-center p-2.5 border-2 border-ink bg-[#050b14] hover:border-cyanx transition-colors cursor-pointer group"
                  title="Tap to enlarge QR code"
                >
                  <div className="p-2 bg-white border-2 border-ink group-hover:scale-[1.03] transition-transform">
                    <QRCodeSVG
                      value={inviteUrl || "https://stackr-game.vercel.app"}
                      size={96}
                      level="M"
                      includeMargin={false}
                    />
                  </div>
                  <div className="mt-2 text-[10px] font-bold text-white/80 group-hover:text-cyanx transition-colors">
                    Tap QR to enlarge
                  </div>
                </button>
              </div>

              {/* Players in Lobby */}
              <div className="p-3 border-2 border-ink bg-[#08111e]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold tracking-[0.2em] text-cyanx uppercase">
                    PLAYERS IN ROOM ({players.length}/8)
                  </span>
                  <span className="text-[10px] text-white/50">
                    {players.length < 2 ? "Waiting for friends..." : "Ready to drop!"}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5 max-h-36 overflow-y-auto">
                  {players.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between px-2.5 py-1.5 border border-white/15 bg-[#040a12]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 bg-lime shrink-0" />
                        <span className="font-bold text-white truncate">{p.name}</span>
                        {p.isHost && (
                          <span className="text-[9px] font-bold text-amber border border-amber/40 px-1">
                            HOST
                          </span>
                        )}
                        {p.id === myId && (
                          <span className="text-[9px] font-bold text-cyanx border border-cyanx/40 px-1">
                            YOU
                          </span>
                        )}
                      </div>
                      {isHost && !p.isHost && onKickPlayer && (
                        <button
                          type="button"
                          onClick={() => onKickPlayer(p.id)}
                          className="text-[10px] text-coral hover:underline cursor-pointer"
                        >
                          Kick
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={onStartMatch}
                disabled={players.length < 2}
                className={`btn w-full py-3 font-display text-base tracking-wider ${
                  players.length >= 2
                    ? "btn-amber"
                    : "bg-[#121e33] text-white/40 border-ink cursor-not-allowed"
                }`}
              >
                {players.length >= 2
                  ? `START ROOM MATCH (${players.length} PLAYERS)`
                  : "SHARE CODE TO START (MIN 2 PLAYERS)"}
              </button>
            </>
          )}

          {tab === "join" && (
            <div className="flex flex-col gap-3.5">
              {!isHost && hostRoomCode && players.length > 0 ? (
                <div className="p-4 border-2 border-ink bg-[#08111e] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold tracking-[0.2em] text-lime uppercase">
                        CONNECTED TO ROOM
                      </div>
                      <div className="font-display text-2xl text-amber tracking-[0.25em] mt-0.5">
                        {hostRoomCode}
                      </div>
                    </div>
                    <span className="px-2 py-1 text-[10px] font-bold bg-lime/15 border border-lime/40 text-lime">
                      WAITING FOR HOST
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto">
                    {players.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between px-2.5 py-1.5 border border-white/15 bg-[#040a12]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2 h-2 bg-lime shrink-0" />
                          <span className="font-bold text-white truncate">{p.name}</span>
                          {p.isHost && (
                            <span className="text-[9px] font-bold text-amber border border-amber/40 px-1">
                              HOST
                            </span>
                          )}
                          {p.id === myId && (
                            <span className="text-[9px] font-bold text-cyanx border border-cyanx/40 px-1">
                              YOU
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {onLeaveRoom && (
                    <button
                      type="button"
                      onClick={onLeaveRoom}
                      className="btn w-full py-2 text-xs border-2 border-coral/60 bg-coral/15 text-coral hover:bg-coral hover:text-[#1c0506] cursor-pointer"
                    >
                      LEAVE ROOM
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="p-4 border-2 border-ink bg-[#08111e] text-center">
                    <div className="font-display text-sm text-cyanx tracking-wider">
                      ENTER 4-LETTER ROOM CODE
                    </div>
                    <p className="text-[11px] text-white/60 mt-1">
                      Get the code or invite link from the room host
                    </p>
                    <input
                      type="text"
                      maxLength={4}
                      value={inputCode}
                      onChange={(e) => setInputCode(e.target.value.toUpperCase().slice(0, 4))}
                      placeholder="ABCD"
                      className="mt-3 w-full max-w-xs py-3 px-4 border-2 border-ink bg-[#040a12] text-center font-display text-3xl text-amber tracking-[0.35em] focus:outline-none focus:border-cyanx"
                    />
                    {connectionError && (
                      <div className="mt-3 p-2 border border-coral bg-coral/15 text-coral text-xs font-bold">
                        {connectionError}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onJoinRoom(inputCode, playerName)}
                    disabled={inputCode.length !== 4 || isConnecting}
                    className={`btn w-full py-3 font-display text-base tracking-wider ${
                      inputCode.length === 4 && !isConnecting
                        ? "btn-cyan"
                        : "bg-[#121e33] text-white/40 border-ink cursor-not-allowed"
                    }`}
                  >
                    {isConnecting ? "CONNECTING..." : "JOIN ROOM"}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {qrZoomed && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
          onClick={() => setQrZoomed(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Room QR Code"
        >
          <div
            className="relative w-full max-w-sm border-[3px] border-ink bg-[#0d1829] shadow-[8px_8px_0_#03060c] p-5 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQrZoomed(false)}
              className="absolute top-3 right-3 w-8 h-8 border-2 border-ink bg-[#122036] text-white/75 hover:text-coral hover:border-coral font-bold flex items-center justify-center cursor-pointer"
              aria-label="Close QR"
            >
              ✕
            </button>
            <div className="text-[10px] font-bold tracking-[0.22em] text-cyanx uppercase">
              SCAN TO JOIN
            </div>
            <div className="mt-1 font-display text-3xl tracking-[0.28em] text-amber">
              {hostRoomCode || "...."}
            </div>
            <p className="mt-1 text-[11px] text-white/60">
              Point your friend&apos;s camera here to join
            </p>
            <div className="mt-4 inline-block p-3.5 bg-white border-[3px] border-ink">
              <QRCodeSVG
                value={inviteUrl || "https://stackr-game.vercel.app"}
                size={232}
                level="M"
                includeMargin={false}
              />
            </div>
            <button
              type="button"
              onClick={copyLink}
              className="btn btn-amber w-full py-2.5 text-xs mt-4"
            >
              {copiedLink ? "✓ INVITE LINK COPIED" : "COPY INVITE LINK"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
