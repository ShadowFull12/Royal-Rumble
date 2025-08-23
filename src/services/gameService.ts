import { db } from '@/lib/firebase';
import { GameState, Player } from '@/lib/types';
import { collection, doc, onSnapshot, setDoc, updateDoc, arrayUnion, getDoc } from 'firebase/firestore';

const gamesCollection = collection(db, 'games');

export const createGame = async (player: Player): Promise<GameState> => {
  const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
  const newGame: GameState = {
    roomId,
    players: [{ ...player, isHost: true }],
    currentRound: 1,
    gamePhase: 'lobby',
    scores: [],
  };
  const gameDoc = doc(db, 'games', roomId);
  await setDoc(gameDoc, newGame);
  return newGame;
};

export const getGameStream = (roomId: string, callback: (gameState: GameState | null) => void) => {
  const gameDoc = doc(db, 'games', roomId);
  return onSnapshot(gameDoc, (doc) => {
    if (doc.exists()) {
      callback(doc.data() as GameState);
    } else {
      console.error("Game not found!");
      callback(null);
    }
  });
};

export const addPlayerToGame = async (roomId: string, player: Player) => {
    const gameDoc = doc(db, 'games', roomId);
    await updateDoc(gameDoc, {
        players: arrayUnion(player)
    });
};
