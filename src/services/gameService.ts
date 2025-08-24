

import { db } from '@/lib/firebase';
import { GameState, Player, Role } from '@/lib/types';
import { collection, doc, onSnapshot, setDoc, updateDoc, arrayUnion, getDoc, DocumentReference, runTransaction, arrayRemove, deleteDoc } from 'firebase/firestore';

const gamesCollection = collection(db, 'games');
const MAX_ROUNDS = 10;
const MIN_PLAYERS = 4;
const MAX_PLAYERS = 7;

export const createGame = async (player: Player): Promise<GameState> => {
  try {
    const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
    const gameDocRef = doc(db, 'games', roomId);
    
    const newGame: GameState = {
      roomId,
      players: [{ ...player, isHost: true }],
      readyPlayers: [],
      currentRound: 0,
      gamePhase: 'lobby',
      scores: [],
      roundHistory: [],
    };
    
    await setDoc(gameDocRef, newGame);
    console.log("Game created successfully with ID:", roomId);
    return newGame;
  } catch (error) {
    console.error("Error creating game in Firestore: ", error);
    throw new Error("Failed to create game. Please check Firestore security rules and configuration.");
  }
};

export const getGameStream = (roomId: string, callback: (gameState: GameState | null) => void) => {
  const gameDocRef = doc(db, 'games', roomId);
  const unsubscribe = onSnapshot(gameDocRef, (docSnap) => {
    if (docSnap.exists()) {
      callback(docSnap.data() as GameState);
    } else {
      console.warn(`Game with ID "${roomId}" not found.`);
      callback(null);
    }
  }, (error) => {
    console.error("Error listening to game stream: ", error);
    callback(null);
  });
  return unsubscribe;
};

export const addPlayerToGame = async (roomId: string, player: Player) => {
    const gameDocRef = doc(db, 'games', roomId);
    try {
        await runTransaction(db, async (transaction) => {
            const gameSnap = await transaction.get(gameDocRef);
            if (!gameSnap.exists()) {
                throw new Error("Room not found.");
            }
            const gameData = gameSnap.data() as GameState;
            if (gameData.players.length >= MAX_PLAYERS) {
                throw new Error("Room is already full.");
            }
            if (gameData.gamePhase !== 'lobby') {
                throw new Error("Game has already started.");
            }
            transaction.update(gameDocRef, {
                players: arrayUnion(player)
            });
        });
        console.log(`Player ${player.name} added to game ${roomId}`);
    } catch (error: any) {
        console.error(`Error adding player to game ${roomId}:`, error);
        throw new Error(error.message || "Failed to add player.");
    }
};

export const startGame = async (roomId: string) => {
    const gameDocRef = doc(db, 'games', roomId);
    try {
        await runTransaction(db, async (transaction) => {
            const gameSnap = await transaction.get(gameDocRef);
            if (!gameSnap.exists()) throw "Game not found!";

            const game = gameSnap.data() as GameState;

            if (game.currentRound >= MAX_ROUNDS) {
                 transaction.update(gameDocRef, { gamePhase: 'end' });
                 return;
            }

            const players = game.players;
            const playerCount = players.length;
            
            if (playerCount < MIN_PLAYERS || playerCount > MAX_PLAYERS) {
                throw `Game requires ${MIN_PLAYERS}-${MAX_PLAYERS} players.`;
            }

            let roles: Role[] = ['Raja', 'Mantri', 'Chor', 'Sipahi'];
            if (playerCount >= 5) roles.push('Villager');
            if (playerCount >= 6) roles.push('Fool');
            if (playerCount >= 7) roles.push('Villager');

            const shuffledRoles = roles.sort(() => Math.random() - 0.5);

            const updatedPlayers = players.map((player, index) => ({
                ...player,
                role: shuffledRoles[index],
                bet: 'none',
                isAccused: false,
            }));

            transaction.update(gameDocRef, {
                players: updatedPlayers,
                gamePhase: 'role-assignment',
                currentRound: game.currentRound + 1,
                readyPlayers: [],
                mantriGuess: null,
                villagerBets: {},
                mantriAccusations: [],
            });
        });
    } catch (error) {
        console.error("Error starting game:", error);
        throw new Error(typeof error === 'string' ? error : "Failed to start game.");
    }
};

export const playerReady = async (roomId: string, playerId: string) => {
    const gameDocRef = doc(db, 'games', roomId);
    try {
        await runTransaction(db, async (transaction) => {
            const gameSnap = await transaction.get(gameDocRef);
            if (!gameSnap.exists()) throw "Game not found!";

            const game = gameSnap.data() as GameState;
            
            if(game.readyPlayers.includes(playerId)) return;
            
            const newReadyPlayers = [...game.readyPlayers, playerId];
            transaction.update(gameDocRef, { readyPlayers: newReadyPlayers });
            
            // All players are ready after role reveal, move to next phase
            if (newReadyPlayers.length === game.players.length) {
                const hasVillager = game.players.some(p => p.role === 'Villager');
                const nextPhase = hasVillager ? 'betting' : 'guessing';
                transaction.update(gameDocRef, { gamePhase: nextPhase, readyPlayers: [] });
            }
        });
    } catch(error) {
        console.error("Error setting player ready:", error);
        throw new Error("Could not set player to ready state.");
    }
};

export const submitBet = async (roomId: string, playerId: string, bet: 'win' | 'lose') => {
    const gameDocRef = doc(db, 'games', roomId);
    try {
        await runTransaction(db, async (transaction) => {
            const gameSnap = await transaction.get(gameDocRef);
            if (!gameSnap.exists()) throw "Game not found!";
            const game = gameSnap.data() as GameState;

            transaction.update(gameDocRef, {
                [`villagerBets.${playerId}`]: bet,
                readyPlayers: arrayUnion(playerId)
            });

            // After this player bets, check if all villagers have bet
            const villagers = game.players.filter(p => p.role === 'Villager');
            const readyPlayers = [...game.readyPlayers, playerId];
            const allVillagersReady = villagers.every(v => readyPlayers.includes(v.id));

            if(allVillagersReady) {
                transaction.update(gameDocRef, {
                    gamePhase: 'guessing',
                    readyPlayers: [], // Reset for next phase
                });
            }
        });
    } catch (error) {
        console.error("Error submitting bet:", error);
        throw new Error("Failed to submit bet.");
    }
}

export const submitGuess = async (
    roomId: string, 
    guesserId: string, // Sipahi or Mantri
    payload: {
        guessedPlayerId?: string; // Who Sipahi thinks is Chor/Fool
        accusedPlayerIds?: string[]; // Who Mantri thinks is a betting Villager
    }
) => {
    const gameDocRef = doc(db, 'games', roomId);

    try {
        await runTransaction(db, async (transaction) => {
            const gameSnap = await transaction.get(gameDocRef);
            if (!gameSnap.exists()) throw "Game not found!";

            const game = gameSnap.data() as GameState;
            const players = game.players;
            const playerCount = players.length;

            if (playerCount <= 3) throw "Invalid game state for guessing.";

            // Standard 4 player logic
            if (playerCount === 4) {
                 if (!payload.guessedPlayerId) throw "Guess is missing";
                 return handleStandardGame(transaction, gameDocRef, game, guesserId, payload.guessedPlayerId);
            }
            
            // 5+ player logic
            if (playerCount > 4) {
                return handleAdvancedGame(transaction, gameDocRef, game, guesserId, payload);
            }
        });
    } catch (error) {
        console.error("Error submitting guess:", error);
        throw new Error("Failed to submit guess.");
    }
};

// Extracted logic for 4-player games
const handleStandardGame = (transaction: any, gameDocRef: DocumentReference, game: GameState, mantriId: string, guessedPlayerId: string) => {
    const chor = game.players.find(p => p.role === 'Chor');
    if (!chor) throw "Chor not found!";

    const correctGuess = chor.id === guessedPlayerId;
    const roundScores = calculateScores(game.players, correctGuess);

    const updatedPlayers = game.players.map(p => ({
        ...p,
        score: p.score + (roundScores[p.id] || 0)
    }));

    const newRoundHistory = {
        round: game.currentRound,
        scores: roundScores,
        mantriGuess: { mantriId, guessedPlayerId },
        correctGuess,
        roles: game.players.map(p => ({ id: p.id, name: p.name, role: p.role! }))
    };

    transaction.update(gameDocRef, {
        players: updatedPlayers,
        gamePhase: 'reveal',
        readyPlayers: [],
        mantriGuess: { mantriId, guessedPlayerId },
        roundHistory: arrayUnion(newRoundHistory)
    });
};

// Extracted logic for 5+ player games
const handleAdvancedGame = async (
    transaction: any, 
    gameDocRef: DocumentReference, 
    game: GameState, 
    sipahiId: string, 
    payload: { guessedPlayerId?: string; accusedPlayerIds?: string[] }
) => {
    const { guessedPlayerId, accusedPlayerIds = [] } = payload;
    if (!guessedPlayerId) throw "Sipahi's guess is missing.";

    const players = game.players;
    const chor = players.find(p => p.role === 'Chor');
    if (!chor) throw "FATAL: Chor role not found in advanced game.";
    
    const sipahiGuessCorrect = chor.id === guessedPlayerId;
    const roundScores: { [playerId: string]: number } = {};
    const mantriAccusationsHistory: { playerId: string; wasCorrect: boolean }[] = [];

    // Score calculation
    players.forEach(p => {
        let score = 0;
        switch (p.role) {
            case 'Raja':
                score = sipahiGuessCorrect ? 1000 : 800;
                break;
            case 'Sipahi':
                const guessedPlayer = players.find(gp => gp.id === guessedPlayerId);
                if (guessedPlayer?.role === 'Chor') score = 800;
                else if (guessedPlayer?.role === 'Fool') score = 0; // Sipahi gets 0 for guessing Fool
                else score = 200; // Guessed wrong
                break;
            case 'Chor':
                score = sipahiGuessCorrect ? 0 : 800;
                break;
            case 'Fool':
                // Fool gets points ONLY if Sipahi guesses them as Chor
                score = guessedPlayerId === p.id ? 500 : 0;
                break;
            case 'Villager':
                const bet = game.villagerBets?.[p.id] || 'none';
                const wasAccused = accusedPlayerIds.includes(p.id);
                const actuallyBet = bet !== 'none';
                
                let wasAccusationCorrect = false;
                if(wasAccused) {
                    wasAccusationCorrect = actuallyBet;
                    mantriAccusationsHistory.push({ playerId: p.id, wasCorrect: wasAccusationCorrect });
                }

                if (wasAccused && wasAccusationCorrect) {
                    score = 0; // Caught gambling, gets nothing
                } else if (wasAccused && !wasAccusationCorrect) {
                     score = 200; // Mis-accused, gets default
                } else {
                    if (bet === 'win' && !sipahiGuessCorrect) score = 400; // Bet on Chor win, Chor won
                    else if (bet === 'lose' && sipahiGuessCorrect) score = 400; // Bet on Chor lose, Chor lost
                    else if (bet !== 'none') score = -400; // Bet and lost
                    else score = 200; // Didn't bet
                }
                break;
            case 'Mantri':
                let mantriScore = 800;
                if (accusedPlayerIds.length > 0) {
                     const accusations = accusedPlayerIds.map(accusedId => {
                         const villager = players.find(pl => pl.id === accusedId);
                         return villager && (game.villagerBets?.[villager.id] !== 'none');
                     });
                     // If any accusation is wrong, mantri gets penalty
                     if (accusations.some(correct => !correct)) {
                         mantriScore = 200;
                     }
                }
                score = mantriScore;
                break;
        }
        roundScores[p.id] = score;
    });

    const updatedPlayers = players.map(p => ({
        ...p,
        score: p.score + (roundScores[p.id] || 0)
    }));
    
    const newRoundHistory = {
        round: game.currentRound,
        scores: roundScores,
        mantriGuess: { mantriId: players.find(p=>p.role==='Mantri')?.id || '', guessedPlayerId },
        correctGuess: sipahiGuessCorrect,
        roles: players.map(p => ({ id: p.id, name: p.name, role: p.role! })),
        villagerBets: Object.entries(game.villagerBets || {}).map(([playerId, bet]) => ({ playerId, bet })),
        mantriAccusations: mantriAccusationsHistory,
    };

    transaction.update(gameDocRef, {
        players: updatedPlayers,
        gamePhase: 'reveal',
        readyPlayers: [],
        mantriGuess: { mantriId: players.find(p=>p.role==='Sipahi')?.id || '', guessedPlayerId },
        roundHistory: arrayUnion(newRoundHistory)
    });
};


const calculateScores = (players: Player[], correctGuess: boolean): { [playerId: string]: number } => {
    const scores: { [playerId: string]: number } = {};
    players.forEach(p => {
        switch (p.role) {
            case 'Raja':
                scores[p.id] = correctGuess ? 1000 : 800;
                break;
            case 'Mantri':
                scores[p.id] = correctGuess ? 800 : 200;
                break;
            case 'Sipahi':
                scores[p.id] = 500;
                break;
            case 'Chor':
                scores[p.id] = correctGuess ? 0 : 800;
                break;
            default:
                scores[p.id] = 0;
        }
    });
    return scores;
};


export const removePlayer = async (roomId: string, playerId: string) => {
    const gameDocRef = doc(db, 'games', roomId);
    try {
        await runTransaction(db, async (transaction) => {
            const gameSnap = await transaction.get(gameDocRef);
            if (!gameSnap.exists()) return;

            const gameData = gameSnap.data() as GameState;
            const playerToRemove = gameData.players.find(p => p.id === playerId);
            if (!playerToRemove) return;

            // If the host leaves, find a new host or delete the game
            if (playerToRemove.isHost) {
                const remainingPlayers = gameData.players.filter(p => p.id !== playerId);
                if (remainingPlayers.length > 0) {
                    // Make the next player the host
                    remainingPlayers[0].isHost = true;
                    transaction.update(gameDocRef, { players: remainingPlayers });
                } else {
                    // No players left, delete the game
                    transaction.delete(gameDocRef);
                }
            } else {
                // Otherwise, just remove the player
                transaction.update(gameDocRef, {
                    players: arrayRemove(playerToRemove)
                });
            }
        });
    } catch (error) {
        console.error("Error removing player:", error);
        throw new Error("Failed to remove player.");
    }
};


export const resetGame = async (roomId: string) => {
    const gameDocRef = doc(db, 'games', roomId);
    try {
        await runTransaction(db, async (transaction) => {
            const gameSnap = await transaction.get(gameDocRef);
            if (!gameSnap.exists()) throw new Error("Game not found.");

            const game = gameSnap.data() as GameState;

            // Reset player scores but keep players
            const resetPlayers = game.players.map(p => ({
                ...p,
                score: 0,
                role: undefined,
            }));

            transaction.update(gameDocRef, {
                players: resetPlayers,
                currentRound: 0,
                gamePhase: 'lobby',
                roundHistory: [],
                scores: [],
                readyPlayers: [],
                mantriGuess: null,
            });
        });
    } catch (error) {
        console.error("Error resetting game:", error);
        throw new Error("Failed to reset the game for a new match.");
    }
};


export const getGameRef = (getGameRef: any, roomId: string): DocumentReference => {
    return doc(db, 'games', roomId);
};
