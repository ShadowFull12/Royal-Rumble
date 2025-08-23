
"use client";

import { useEffect, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Crown, Home, Loader2 } from "lucide-react";
import Link from "next/link";
import { getGameStream } from '@/services/gameService';
import { GameState, Player, RoundHistory } from '@/lib/types';

export default function ScoresPage({ params }: { params: { roomId: string } }) {
    const { roomId } = params;
    const [gameState, setGameState] = useState<GameState | null>(null);

    useEffect(() => {
        if (!roomId) return;
        // We can just get the final state, no need to stream for the score page
        const unsub = getGameStream(roomId, (data) => {
            setGameState(data);
            unsub(); // Unsubscribe after first data fetch
        });
        return () => unsub();
    }, [roomId]);


    if (!gameState) {
        return (
            <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">Loading scores...</p>
            </div>
        );
    }
    
    const { players, roundHistory } = gameState;
    const winner = [...players].sort((a, b) => b.score - a.score)[0];


    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 sm:p-6 md:p-8">
            <Card className="w-full max-w-2xl shadow-2xl bg-card/80 backdrop-blur-sm border-primary/20">
                <CardHeader className="text-center">
                    <CardTitle className="text-4xl font-headline text-primary">Final Scores</CardTitle>
                    <CardDescription className="text-md">Room: {params.roomId}</CardDescription>
                </CardHeader>
                <CardContent>
                    {winner && (
                         <div className="text-center mb-6 p-4 bg-primary/10 rounded-lg">
                            <h3 className="text-xl font-bold">Congratulations!</h3>
                            <div className="flex justify-center items-center gap-2 mt-2">
                               <Crown className="w-8 h-8 text-primary" />
                               <p className="text-2xl font-headline text-primary-foreground">{winner?.name} is the Royal Rumble Champion!</p>
                            </div>
                        </div>
                    )}
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="font-bold">Player</TableHead>
                                {roundHistory.map(r => (
                                    <TableHead key={r.round} className="text-center font-bold">Round {r.round}</TableHead>
                                ))}
                                <TableHead className="text-right font-bold">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {players.map(player => (
                                <TableRow key={player.id} className={player.id === winner?.id ? "bg-primary/20" : ""}>
                                    <TableCell className="font-medium">{player.name}</TableCell>
                                    {roundHistory.map(r => (
                                        <TableCell key={`${player.id}-${r.round}`} className="text-center">
                                            {r.scores[player.id] ?? 0}
                                        </TableCell>
                                    ))}
                                    <TableCell className="text-right font-bold">{player.score}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter className="flex justify-center">
                     <Link href="/">
                        <Button size="lg" variant="outline">
                           <Home className="mr-2" />
                            Play Again
                        </Button>
                    </Link>
                </CardFooter>
            </Card>
        </div>
    );
}

