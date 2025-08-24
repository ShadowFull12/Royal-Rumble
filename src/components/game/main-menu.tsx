
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RajaIcon } from "@/components/icons/raja-icon";
import { Loader2, Swords } from "lucide-react";
import { createGame, addPlayerToGame } from "@/services/gameService";
import { useToast } from "@/hooks/use-toast";

function generatePlayerId(name: string) {
    return `${name.replace(/\s+/g, '-')}-${Date.now()}`;
}

export function MainMenu() {
  const router = useRouter();
  const { toast } = useToast();
  const [roomId, setRoomId] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  // Load player name from local storage on initial render
  useEffect(() => {
    const savedName = localStorage.getItem('playerName');
    if (savedName) {
      setPlayerName(savedName);
    }
  }, []);

  // Clear any stale player session when the main menu loads
  useEffect(() => {
    if (sessionStorage.getItem('playerId')) {
      sessionStorage.removeItem('playerId');
    }
  }, []);


  const handleCreateRoom = async () => {
    if (!playerName.trim()) {
      toast({ title: "Please enter your name.", variant: 'destructive' });
      return;
    }
    setIsCreating(true);
    try {
      // Ensure stale data is cleared before creating a new game
      sessionStorage.clear(); 
      const player = { id: generatePlayerId(playerName.trim()), name: playerName.trim(), score: 0, isHost: true, bet: 'none' as const, isAccused: false };
      sessionStorage.setItem('playerId', player.id);
      const newGame = await createGame(player);
      router.push(`/game/${newGame.roomId}`);
    } catch (error: any) {
      console.error("Failed to create game:", error);
      toast({ title: "Error creating game.", description: error.message || "Please try again.", variant: 'destructive' });
      sessionStorage.clear(); // Clean up on failure
    } finally {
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
        // Ensure stale data is cleared before joining
        sessionStorage.clear();
        const player = { id: generatePlayerId(playerName.trim()), name: playerName.trim(), score: 0, isHost: false, bet: 'none' as const, isAccused: false };
        sessionStorage.setItem('playerId', player.id);
        await addPlayerToGame(trimmedRoomId, player);
        router.push(`/game/${trimmedRoomId}`);
    } catch (error: any) {
        console.error("Failed to join game:", error);
        toast({ title: "Error joining game.", description: error.message || "Please try again.", variant: 'destructive' });
        // Clear session storage if join fails
        sessionStorage.clear();
    } finally {
        setIsJoining(false);
    }
  };

  const handlePlayerNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newName = e.target.value;
    setPlayerName(newName);
    localStorage.setItem('playerName', newName);
  };


  return (
    <Card className="w-full max-w-md shadow-2xl bg-card/80 backdrop-blur-sm border-primary/20">
      <CardHeader className="text-center">
        <div className="flex justify-center items-center gap-4 mb-4">
          <RajaIcon className="w-12 h-12 text-primary" />
          <Swords className="w-10 h-10 text-accent" />
        </div>
        <CardTitle className="text-5xl font-headline text-primary">Royal Rumble</CardTitle>
        <CardDescription className="text-lg text-muted-foreground">A game of wits for 4-7 players. Who will reign supreme?</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-6">
        <Input
          type="text"
          placeholder="Enter Your Name"
          value={playerName}
          onChange={handlePlayerNameChange}
          className="text-center text-lg h-12 bg-background/50"
          disabled={isCreating || isJoining}
        />
        <Button onClick={handleCreateRoom} className="w-full py-6 text-lg bg-primary hover:bg-primary/90 text-primary-foreground" disabled={isCreating || isJoining || !playerName}>
          {isCreating ? <><Loader2 className="animate-spin" /> Creating Game...</> : "Create New Game"}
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
            onChange={(e) => setRoomId(e.target.value.toUpperCase())}
            className="text-center text-lg h-12 bg-background/50"
            maxLength={6}
            disabled={isCreating || isJoining}
          />
          <Button onClick={handleJoinRoom} variant="outline" className="w-full py-6 text-lg border-accent text-accent hover:bg-accent hover:text-accent-foreground" disabled={isJoining || isCreating || !playerName || !roomId}>
            {isJoining ? <><Loader2 className="animate-spin" /> Joining Game...</> : "Join Game"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
