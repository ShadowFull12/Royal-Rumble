import { db } from '@/lib/firebase';
import { GameState, Player } from '@/lib/types';
import { collection, doc, onSnapshot, setDoc, updateDoc, arrayUnion } from 'firebase/firestore';

const gamesCollection = collection(db, 'games');

export const createGame = async (player: Player, roomId: string): Promise<GameState> => {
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

export const getGameStream = (roomId: string, callback: (gameState: GameState) => void) => {
  const gameDoc = doc(db, 'games', roomId);
  return onSnapshot(gameDoc, (doc) => {
    if (doc.exists()) {
      callback(doc.data() as GameState);
    } else {
      console.error("Game not found!");
    }
  });
};

export const addPlayerToGame = async (roomId: string, player: Player) => {
    const gameDoc = doc(db, 'games', roomId);
    await updateDoc(gameDoc, {
        players: arrayUnion(player)
    });
};
