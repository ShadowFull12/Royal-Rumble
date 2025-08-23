
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RajaIcon } from "@/components/icons/raja-icon";
import { Swords } from "lucide-react";
import { createGame, addPlayerToGame } from "@/services/gameService";
import { useToast } from "@/hooks/use-toast";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export function MainMenu() {
  const router = useRouter();
  const { toast } = useToast();
  const [roomId, setRoomId] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  const handleCreateRoom = async () => {
    if (!playerName.trim()) {
      toast({ title: "Please enter your name.", variant: 'destructive' });
      return;
    }
    setIsCreating(true);
    try {
      const player = { id: `${Date.now()}-${Math.random()}`, name: playerName.trim(), score: 0, isHost: true };
      const newGame = await createGame(player);
      sessionStorage.setItem('playerId', player.id);
      router.push(`/game/${newGame.roomId}`);
    } catch (error: any) {
      console.error("Failed to create game:", error);
      toast({ title: "Error creating game.", description: error.message || "Please try again.", variant: 'destructive' });
      setIsCreating(false);
    }
  };

  const handleJoinRoom = async () => {
    const trimmedRoomId = roomId.trim().toUpperCase();
    if (!playerName.trim()) {
        toast({ title: "Please enter your name.", variant: 'destructive' });
        return;
    }
    if (!trimmedRoomId) {
        toast({ title: "Please enter a room ID.", variant: 'destructive' });
        return;
    }

    setIsJoining(true);
    try {
        const gameDocRef = doc(db, 'games', trimmedRoomId);
        const gameSnap = await getDoc(gameDocRef);

        if (gameSnap.exists()) {
          const player = { id: `${Date.now()}-${Math.random()}`, name: playerName.trim(), score: 0, isHost: false };
          await addPlayerToGame(trimmedRoomId, player);
          sessionStorage.setItem('playerId', player.id);
          router.push(`/game/${trimmedRoomId}`);
        } else {
            toast({ title: "Room not found.", description: "Please double-check the Room ID.", variant: 'destructive' });
        }
    } catch (error: any) {
        console.error("Failed to join game:", error);
        toast({ title: "Error joining game.", description: error.message || "Please try again.", variant: 'destructive' });
    } finally {
        setIsJoining(false);
    }
  };

  return (
    <Card className="w-full max-w-md shadow-2xl bg-card/80 backdrop-blur-sm border-primary/20">
      <CardHeader className="text-center">
        <div className="flex justify-center items-center gap-4 mb-4">
          <RajaIcon className="w-12 h-12 text-primary" />
          <Swords className="w-10 h-10 text-accent" />
        </div>
        <CardTitle className="text-5xl font-headline text-primary">Royal Rumble</CardTitle>
        <CardDescription className="text-lg">A game of wits and royalty. Who will reign supreme?</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-6">
        <Input
          type="text"
          placeholder="Enter Your Name"
          value={playerName}
          onChange={(e) => setPlayerName(e.target.value)}
          className="text-center text-lg h-12"
          disabled={isCreating || isJoining}
        />
        <Button onClick={handleCreateRoom} className="w-full py-6 text-lg bg-primary hover:bg-primary/90 text-primary-foreground" disabled={isCreating || isJoining}>
          {isCreating ? "Creating Game..." : "Create New Game"}
        </Button>
        <div className="flex items-center gap-2">
          <hr className="w-full border-muted-foreground/30" />
          <span className="text-muted-foreground">OR</span>
          <hr className="w-full border-muted-foreground/30" />
        </div>
        <div className="flex flex-col gap-2">
          <Input
            type="text"
            placeholder="Enter Room ID"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            className="text-center text-lg h-12"
            maxLength={6}
            disabled={isCreating || isJoining}
          />
          <Button onClick={handleJoinRoom} variant="outline" className="w-full py-6 text-lg border-accent text-accent hover:bg-accent hover:text-accent-foreground" disabled={isJoining || isCreating}>
            {isJoining ? "Joining Game..." : "Join Game"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
