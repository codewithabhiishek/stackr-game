import Peer, { type DataConnection } from "peerjs";
import type { ClientStackMsg, HostStackMsg } from "./types";

const PEER_PREFIX = "stackr-room-v1-";

const PEER_CONFIG = {
  debug: 0,
  config: {
    iceCandidatePoolSize: 10,
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
      { urls: "stun:stun2.l.google.com:19302" },
      { urls: "stun:global.stun.twilio.com:3478" },
    ],
  },
};

export function randomRoomCode(): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let res = "";
  for (let i = 0; i < 4; i++) {
    res += chars[Math.floor(Math.random() * chars.length)];
  }
  return res;
}

export function peerIdForRoom(code: string): string {
  return `${PEER_PREFIX}${code.trim().toLowerCase()}`;
}

export interface HostBridgeCallbacks {
  onGuestJoin: (playerId: string, name: string) => void;
  onGuestProgress: (
    playerId: string,
    payload: Extract<ClientStackMsg, { type: "progress" }>
  ) => void;
  onGuestLeave: (playerId: string) => void;
  onGuestRematch: (playerId: string) => void;
}

/**
 * Host-side multi-player WebRTC room bridge (supports 2-8 players).
 */
export class StackHostBridge {
  private peer: Peer | null = null;
  private conns = new Map<string, DataConnection>();
  private code: string;
  private closed = false;
  private callbacks: HostBridgeCallbacks;

  private onUnload = () => {
    this.close();
  };

  constructor(code: string, callbacks: HostBridgeCallbacks) {
    this.code = code;
    this.callbacks = callbacks;
    this.init();
    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", this.onUnload);
      window.addEventListener("beforeunload", this.onUnload);
    }
  }

  getCode(): string {
    return this.code;
  }

  private init() {
    if (this.closed) return;
    try {
      const id = peerIdForRoom(this.code);
      this.peer = new Peer(id, PEER_CONFIG);

      this.peer.on("connection", (conn) => {
        if (this.conns.size >= 7) {
          conn.close();
          return;
        }
        const playerId = `p-${conn.peer.slice(-6)}`;
        this.conns.set(playerId, conn);

        conn.on("data", (raw) => {
          try {
            const msg = (typeof raw === "string" ? JSON.parse(raw) : raw) as ClientStackMsg;
            if (msg.type === "join") {
              this.callbacks.onGuestJoin(playerId, msg.name);
            } else if (msg.type === "progress") {
              this.callbacks.onGuestProgress(playerId, msg);
            } else if (msg.type === "rematch") {
              this.callbacks.onGuestRematch(playerId);
            } else if (msg.type === "leave") {
              this.conns.delete(playerId);
              this.callbacks.onGuestLeave(playerId);
            }
          } catch {
            /* ignore malformed */
          }
        });

        const drop = () => {
          if (this.conns.has(playerId)) {
            this.conns.delete(playerId);
            this.callbacks.onGuestLeave(playerId);
          }
        };

        conn.on("close", drop);
        conn.on("error", drop);
      });

      this.peer.on("disconnected", () => {
        if (!this.closed) {
          try {
            this.peer?.reconnect();
          } catch {
            /* ignore */
          }
        }
      });

      this.peer.on("error", (err) => {
        if ((err as { type?: string }).type === "unavailable-id" && !this.closed) {
          try {
            this.peer?.destroy();
          } catch {
            /* ignore */
          }
          this.peer = null;
          window.setTimeout(() => {
            if (!this.closed) this.init();
          }, 1500);
        }
      });
    } catch {
      /* PeerJS unavailable */
    }
  }

  sendTo(playerId: string, msg: HostStackMsg) {
    const conn = this.conns.get(playerId);
    if (conn && conn.open) {
      try {
        conn.send(msg);
      } catch {
        /* ignore */
      }
    }
  }

  kick(playerId: string) {
    const conn = this.conns.get(playerId);
    if (conn) {
      try {
        if (conn.open) conn.send({ type: "kicked" });
        conn.close();
      } catch {
        /* ignore */
      }
      this.conns.delete(playerId);
    }
    this.callbacks.onGuestLeave(playerId);
  }

  broadcast(msg: HostStackMsg) {
    for (const conn of this.conns.values()) {
      if (conn.open) {
        try {
          conn.send(msg);
        } catch {
          /* ignore */
        }
      }
    }
  }

  close() {
    this.closed = true;
    if (typeof window !== "undefined") {
      window.removeEventListener("pagehide", this.onUnload);
      window.removeEventListener("beforeunload", this.onUnload);
    }
    for (const conn of this.conns.values()) {
      try {
        conn.close();
      } catch {
        /* ignore */
      }
    }
    this.conns.clear();
    try {
      this.peer?.destroy();
    } catch {
      /* ignore */
    }
    this.peer = null;
  }
}

export interface StackGuestLink {
  send: (msg: ClientStackMsg) => void;
  onMessage: (cb: (msg: HostStackMsg) => void) => () => void;
  onDisconnect: (cb: () => void) => () => void;
  close: () => void;
}

export function tryStackGuestLink(roomCode: string, timeoutMs = 10000): Promise<StackGuestLink> {
  return new Promise((resolve, reject) => {
    const cleanCode = roomCode.trim().toUpperCase();
    if (cleanCode.length !== 4) {
      reject(new Error("Please enter a valid 4-letter room code."));
      return;
    }
    const targetId = peerIdForRoom(cleanCode);
    let settled = false;
    let peer: Peer | null = null;
    let conn: DataConnection | null = null;
    let manuallyClosed = false;
    const listeners = new Set<(msg: HostStackMsg) => void>();
    const disconnectListeners = new Set<() => void>();

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        try {
          conn?.close();
          peer?.destroy();
        } catch {
          /* ignore */
        }
        reject(new Error("Connection timed out. Check the room code and try again."));
      }
    }, timeoutMs);

    const link: StackGuestLink = {
      send: (msg) => {
        if (conn && conn.open) {
          try {
            conn.send(msg);
          } catch {
            /* ignore */
          }
        }
      },
      onMessage: (cb) => {
        listeners.add(cb);
        return () => listeners.delete(cb);
      },
      onDisconnect: (cb) => {
        disconnectListeners.add(cb);
        return () => disconnectListeners.delete(cb);
      },
      close: () => {
        manuallyClosed = true;
        clearTimeout(timer);
        try {
          conn?.close();
          peer?.destroy();
        } catch {
          /* ignore */
        }
      },
    };

    try {
      peer = new Peer(PEER_CONFIG);
    } catch (err) {
      clearTimeout(timer);
      reject(err);
      return;
    }

    peer.on("open", () => {
      try {
        conn = peer!.connect(targetId, { reliable: true });

        conn.on("open", () => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve(link);
          }
        });

        conn.on("data", (raw) => {
          try {
            const msg = (typeof raw === "string" ? JSON.parse(raw) : raw) as HostStackMsg;
            listeners.forEach((cb) => cb(msg));
          } catch {
            /* ignore malformed */
          }
        });

        conn.on("close", () => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(new Error("Host closed the room."));
          } else if (!manuallyClosed) {
            disconnectListeners.forEach((cb) => cb());
          }
        });

        conn.on("error", (err) => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(err);
          } else if (!manuallyClosed) {
            disconnectListeners.forEach((cb) => cb());
          }
        });
      } catch (err) {
        clearTimeout(timer);
        reject(err);
      }
    });

    peer.on("error", (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        const type = (err as { type?: string }).type;
        if (type === "peer-unavailable") {
          reject(new Error("Room not found. Check the 4-letter code and ensure host is live."));
        } else {
          reject(err);
        }
      }
    });
  });
}
