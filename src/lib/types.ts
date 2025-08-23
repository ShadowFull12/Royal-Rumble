export type Role = 'Raja' | 'Mantri' | 'Chor' | 'Sipahi';

export interface Player {
  id: string;
  name: string;
  role?: Role;
  score: number;
  isHost?: boolean;
  isYou?: boolean;
}

export interface RoundScore {
  round: number;
  scores: { [playerId: string]: number };
}

export interface GameState {
  roomId: string;
  players: Player[];
  currentRound: number;
  gamePhase: 'lobby' | 'role-assignment' | 'guessing' | 'reveal' | 'scores';
  mantriGuess?: { mantriId: string; guessedPlayerId: string };
  scores: RoundScore[];
}
