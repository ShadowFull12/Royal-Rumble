
import { db } from '@/lib/firebase';
import { GameState, Player, Role } from '@/lib/types';
import { collection, doc, onSnapshot, setDoc, updateDoc, arrayUnion, getDoc, DocumentReference, runTransaction } from 'firebase/firestore';

const gamesCollection = collection(db, 'games');
const MAX_ROUNDS = 10;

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
            if (gameData.players.length >= 4) {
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
            if (!gameSnap.exists()) {
                throw "Game not found!";
            }

            const game = gameSnap.data() as GameState;

            if (game.currentRound >= MAX_ROUNDS) {
                 transaction.update(gameDocRef, { gamePhase: 'end' });
                 return;
            }

            const players = game.players;
            
            if (players.length !== 4) {
                throw "Game requires exactly 4 players to start.";
            }

            const roles: Role[] = ['Raja', 'Mantri', 'Chor', 'Sipahi'];
            const shuffledRoles = roles.sort(() => Math.random() - 0.5);

            const updatedPlayers = players.map((player, index) => ({
                ...player,
                role: shuffledRoles[index]
            }));

            transaction.update(gameDocRef, {
                players: updatedPlayers,
                gamePhase: 'role-assignment',
                currentRound: game.currentRound + 1,
                readyPlayers: [], // Reset ready players for the new round
                mantriGuess: null, // Reset any previous guess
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
            
            // Prevent adding duplicate ready players
            if(game.readyPlayers.includes(playerId)) return;
            
            const newReadyPlayers = [...game.readyPlayers, playerId];

            transaction.update(gameDocRef, {
                readyPlayers: newReadyPlayers
            });
            
            // If all players are ready, move to guessing phase
            if (newReadyPlayers.length === game.players.length) {
                 transaction.update(gameDocRef, { gamePhase: 'guessing' });
            }
        });
    } catch(error) {
        console.error("Error setting player ready:", error);
        throw new Error("Could not set player to ready state.");
    }
};


export const submitGuess = async (roomId: string, mantriId: string, guessedPlayerId: string) => {
    const gameDocRef = doc(db, 'games', roomId);

    try {
        await runTransaction(db, async (transaction) => {
            const gameSnap = await transaction.get(gameDocRef);
            if (!gameSnap.exists()) {
                throw "Game not found!";
            }

            const game = gameSnap.data() as GameState;
            const players = game.players;
            
            const chor = players.find(p => p.role === 'Chor');
            if (!chor) throw "Chor not found!";

            const correctGuess = chor.id === guessedPlayerId;

            const roundScores: { [playerId: string]: number } = {};
            players.forEach(p => {
                switch(p.role) {
                    case 'Raja':
                        roundScores[p.id] = correctGuess ? 1000 : 800;
                        break;
                    case 'Mantri':
                        roundScores[p.id] = correctGuess ? 800 : 200;
                        break;
                    case 'Sipahi':
                        roundScores[p.id] = 500;
                        break;
                    case 'Chor':
                        roundScores[p.id] = correctGuess ? 0 : 800;
                        break;
                }
            });

            const updatedPlayers = players.map(p => ({
                ...p,
                score: (p.score || 0) + (roundScores[p.id] || 0)
            }));
            
            const newRoundHistory = {
                round: game.currentRound,
                scores: roundScores,
                mantriGuess: { mantriId, guessedPlayerId },
                correctGuess,
                roles: players.map(p => ({ id: p.id, name: p.name, role: p.role! }))
            };
            
            const isGameOver = game.currentRound >= MAX_ROUNDS;

            transaction.update(gameDocRef, {
                players: updatedPlayers,
                gamePhase: isGameOver ? 'end' : 'reveal',
                readyPlayers: [], // Reset for next round or end of game
                mantriGuess: { mantriId, guessedPlayerId },
                scores: arrayUnion(roundScores),
                roundHistory: arrayUnion(newRoundHistory)
            });
        });
    } catch (error) {
        console.error("Error submitting guess:", error);
        throw new Error("Failed to submit guess.");
    }
};


export const getGameRef = (getGameRef: any, roomId: string): DocumentReference => {
    return doc(db, 'games', roomId);
};
