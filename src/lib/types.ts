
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
  [playerId: string]: number;
}

export interface RoundHistory {
  round: number;
  scores: RoundScore;
  mantriGuess: { mantriId: string, guessedPlayerId: string };
  correctGuess: boolean;
  roles: { id: string, name: string, role: Role }[];
}

export interface GameState {
  roomId: string;
  players: Player[];
  readyPlayers: string[]; // List of player IDs who are ready for the next phase
  currentRound: number;
  gamePhase: 'lobby' | 'role-assignment' | 'guessing' | 'reveal' | 'scores' | 'end';
  mantriGuess?: { mantriId: string; guessedPlayerId: string };
  scores: RoundScore[];
  roundHistory: RoundHistory[];
}
