export type StackRoomStatus = "lobby" | "countdown" | "playing" | "round_over";

export interface StackPlayer {
  id: string;
  name: string;
  score: number;
  blocks: number;
  combo: number;
  maxCombo: number;
  perfects: number;
  alive: boolean;
  wins: number;
  connected: boolean;
  isHost: boolean;
}

export interface StackRoomState {
  roomCode: string;
  status: StackRoomStatus;
  round: number;
  countdown: number;
  winnerId: string | null;
  players: StackPlayer[];
}

export type ClientStackMsg =
  | { type: "join"; name: string }
  | {
      type: "progress";
      score: number;
      blocks: number;
      combo: number;
      maxCombo: number;
      perfects: number;
      alive: boolean;
    }
  | { type: "rematch" }
  | { type: "leave" };

export type HostStackMsg =
  | { type: "welcome"; playerId: string; state: StackRoomState }
  | { type: "state_sync"; state: StackRoomState }
  | { type: "start_round"; round: number }
  | { type: "kicked" };
