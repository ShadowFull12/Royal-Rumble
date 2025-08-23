
"use client";

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { RajaIcon } from "@/components/icons/raja-icon";
import Link from "next/link";
import { Swords, Users } from "lucide-react";
import { getGameStream } from '@/services/gameService';
import { GameState, Player } from '@/lib/types';

export default function GamePage({ params }: { params: { roomId: string } }) {
  const { roomId } = params;
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null);

  useEffect(() => {
    if (!roomId) return;
    const unsub = getGameStream(roomId, (data) => {
        setGameState(data);
    });
    return () => unsub();
  }, [roomId]);

  useEffect(() => {
    const storedPlayerId = sessionStorage.getItem('playerId');
    setCurrentPlayerId(storedPlayerId);
  }, []);

  const players = gameState?.players.map(p => ({...p, isYou: p.id === currentPlayerId})) ?? [];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 sm:p-6 md:p-8">
      <Card className="w-full max-w-4xl shadow-2xl bg-card/80 backdrop-blur-sm border-primary/20">
        <CardHeader className="text-center">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
                <RajaIcon className="w-8 h-8 text-primary" />
                <h1 className="text-3xl font-headline text-primary">Royal Rumble</h1>
            </div>
            <Badge variant="secondary" className="text-lg">Room: {roomId}</Badge>
          </div>
          <Separator className="my-4" />
        </CardHeader>
        <CardContent className="text-center">
            <div className="mb-8">
                <h2 className="text-2xl font-bold text-accent mb-4">
                  {gameState?.gamePhase === 'lobby' ? 'Waiting for players...' : 'Game in Progress'}
                </h2>
                <p className="text-muted-foreground">
                    This is where the game would be played. Players would see their roles, the Mantri would make a guess, and scores would be updated in real-time.
                </p>
            </div>
            
            <Card className="mb-8">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Users /> Players</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {players.map(player => (
                        <div key={player.id} className="flex flex-col items-center gap-2 p-2 rounded-lg bg-background">
                            <Avatar>
                                <AvatarImage src={`https://placehold.co/40x40.png`} />
                                <AvatarFallback>{player.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <p className="font-semibold">{player.name} {player.isYou && "(You)"}</p>
                            <Badge variant={player.isHost ? "default" : "outline"}>{player.isHost ? "Host" : "Player"}</Badge>
                        </div>
                    ))}
                </CardContent>
            </Card>

            <div className="mt-8">
                <p className="mb-4 text-muted-foreground">
                    Since this is a UI scaffold, the full game logic is not implemented.
                    Click below to see a mock score screen.
                </p>
                <Link href={`/scores/${roomId}`}>
                    <Button size="lg" className="bg-accent hover:bg-accent/90">
                        <Swords className="mr-2" />
                        View Final Scores
                    </Button>
                </Link>
            </div>
        </CardContent>
      </Card>
    </div>
  );
}
