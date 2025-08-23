import { db } from '@/lib/firebase';
import { GameState, Player } from '@/lib/types';
import { collection, doc, onSnapshot, setDoc, updateDoc, arrayUnion, getDoc, DocumentReference } from 'firebase/firestore';

const gamesCollection = collection(db, 'games');

export const createGame = async (player: Player): Promise<GameState> => {
  try {
    const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
    const gameDocRef = doc(db, 'games', roomId);
    
    const newGame: GameState = {
      roomId,
      players: [{ ...player, isHost: true }],
      currentRound: 1,
      gamePhase: 'lobby',
      scores: [],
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
        await updateDoc(gameDocRef, {
            players: arrayUnion(player)
        });
        console.log(`Player ${player.name} added to game ${roomId}`);
    } catch (error) {
        console.error(`Error adding player to game ${roomId}:`, error);
        throw new Error("Failed to add player. The room may be full or does not exist.");
    }
};

export const getGameRef = (roomId: string): DocumentReference => {
    return doc(db, 'games', roomId);
};
