

export type Role = 'Raja' | 'Mantri' | 'Chor' | 'Sipahi' | 'Villager' | 'Fool';

export interface Player {
  id: string;
  name: string;
  role?: Role;
  score: number;
  isHost?: boolean;
  isYou?: boolean;
  bet?: 'win' | 'lose' | 'none'; // For Villager
  isAccused?: boolean; // If Mantri accuses this player
}

export interface RoundScore {
  [playerId:string]: number;
}

export interface RoundHistory {
  round: number;
  scores: RoundScore;
  mantriGuess: { mantriId: string; guessedPlayerId: string };
  correctGuess: boolean;
  roles: { id: string; name: string; role: Role }[];
  villagerBets?: { playerId: string; bet: 'win' | 'lose' | 'none' }[];
  mantriAccusations?: { playerId: string; wasCorrect: boolean }[];
}

export interface GameState {
  roomId: string;
  players: Player[];
  readyPlayers: string[]; // List of player IDs who are ready for the next phase
  currentRound: number;
  gamePhase: 'lobby' | 'role-assignment' | 'betting' | 'guessing' | 'reveal' | 'scores' | 'end';
  mantriGuess?: { mantriId: string; guessedPlayerId: string };
  scores: RoundScore[];
  roundHistory: RoundHistory[];
  villagerBets?: { [playerId: string]: 'win' | 'lose' | 'none' };
  mantriAccusations?: string[]; // IDs of players accused by Mantri
}
