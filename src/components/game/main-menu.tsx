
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

export function MainMenu() {
  const router = useRouter();
  const { toast } = useToast();
  const [roomId, setRoomId] = useState("");
  const [playerName, setPlayerName] = useState("");

  const handleCreateRoom = async () => {
    if (!playerName.trim()) {
      toast({ title: "Please enter your name.", variant: 'destructive' });
      return;
    }
    const newRoomId = Math.random().toString(36).substring(2, 8).toUpperCase();
    const player = { id: Date.now().toString(), name: playerName, score: 0, isHost: true };
    await createGame(player, newRoomId);
    sessionStorage.setItem('playerId', player.id);
    router.push(`/game/${newRoomId}`);
  };

  const handleJoinRoom = async () => {
    if (!playerName.trim()) {
        toast({ title: "Please enter your name.", variant: 'destructive' });
        return;
    }
    if (roomId.trim()) {
      const player = { id: Date.now().toString(), name: playerName, score: 0 };
      await addPlayerToGame(roomId.trim().toUpperCase(), player);
      sessionStorage.setItem('playerId', player.id);
      router.push(`/game/${roomId.trim().toUpperCase()}`);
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
        />
        <Button onClick={handleCreateRoom} className="w-full py-6 text-lg bg-primary hover:bg-primary/90 text-primary-foreground">
          Create New Game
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
          />
          <Button onClick={handleJoinRoom} variant="outline" className="w-full py-6 text-lg border-accent text-accent hover:bg-accent hover:text-accent-foreground">
            Join Game
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
