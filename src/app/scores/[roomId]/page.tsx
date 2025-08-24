
"use client";

import { useEffect, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Crown, Home, Loader2 } from "lucide-react";
import Link from "next/link";
import { getGameStream } from '@/services/gameService';
import { GameState, Player, RoundHistory } from '@/lib/types';
import { useRouter } from 'next/navigation';

export default function ScoresPage({ params }: { params: { roomId: string } }) {
    const { roomId } = params;
    const router = useRouter();
    const [gameState, setGameState] = useState<GameState | null>(null);

    useEffect(() => {
        if (!roomId) return;
        const unsub = getGameStream(roomId, (data) => {
            if (data?.gamePhase === 'end') {
                setGameState(data);
                unsub(); // Unsubscribe once we have the final 'end' state
            } else {
                 setGameState(data);
            }
        });
        return () => unsub();
    }, [roomId]);

    const handlePlayAgain = () => {
        sessionStorage.clear();
        router.push('/');
    }

    if (!gameState) {
        return (
            <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">Loading scores...</p>
            </div>
        );
    }
    
    // Sort players by final score
    const finalPlayers = [...gameState.players].sort((a, b) => b.score - a.score);
    const winner = finalPlayers[0];

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 sm:p-6 md:p-8">
            <Card className="w-full max-w-4xl shadow-2xl bg-card/80 backdrop-blur-sm border-primary/20">
                <CardHeader className="text-center">
                    <CardTitle className="text-4xl font-headline text-primary">Final Scores</CardTitle>
                    <CardDescription className="text-md text-muted-foreground">Room: {params.roomId}</CardDescription>
                </CardHeader>
                <CardContent>
                    {winner && (
                         <div className="text-center mb-6 p-4 bg-primary/10 rounded-lg">
                            <h3 className="text-xl font-bold text-accent">Congratulations!</h3>
                            <div className="flex justify-center items-center gap-2 mt-2">
                               <Crown className="w-8 h-8 text-yellow-400" />
                               <p className="text-2xl font-bold text-primary">{winner.name} is the Royal Rumble Champion!</p>
                               <Crown className="w-8 h-8 text-yellow-400" />
                            </div>
                            <p className="text-xl font-semibold mt-1">Final Score: {winner.score}</p>
                        </div>
                    )}
                    <Table>
                        <TableHeader>
                            <TableRow className="hover:bg-transparent">
                                <TableHead className="font-bold w-[150px]">Player</TableHead>
                                {Array.from({ length: 10 }, (_, i) => i + 1).map(roundNum => (
                                    <TableHead key={roundNum} className="text-center font-bold">R{roundNum}</TableHead>
                                ))}
                                <TableHead className="text-right font-bold">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {finalPlayers.map(player => (
                                <TableRow key={player.id} className={`hover:bg-primary/10 ${player.id === winner?.id ? "bg-primary/20" : ""}`}>
                                    <TableCell className="font-medium">{player.name}</TableCell>
                                    {Array.from({ length: 10 }, (_, i) => i).map(index => {
                                        const roundData = gameState.roundHistory.find(r => r.round === index + 1);
                                        const score = roundData ? roundData.scores[player.id] : '-';
                                        return (
                                           <TableCell key={`${player.id}-round-${index + 1}`} className="text-center">
                                                {score}
                                           </TableCell>
                                        )
                                    })}
                                    <TableCell className="text-right font-bold">{player.score}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter className="flex justify-center">
                     <Button size="lg" variant="outline" onClick={handlePlayAgain} className="border-accent text-accent hover:bg-accent hover:text-accent-foreground">
                       <Home className="mr-2" />
                        Play Again
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
