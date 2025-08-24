

"use client";

import { useEffect, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Crown, Home, Loader2, PartyPopper, DoorOpen } from "lucide-react";
import { getGameStream, resetGame, removePlayer } from '@/services/gameService';
import { GameState, Player } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';


export default function ScoresPage({ params }: { params: { roomId: string } }) {
    const { roomId } = params;
    const router = useRouter();
    const { toast } = useToast();
    const [gameState, setGameState] = useState<GameState | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null);

    useEffect(() => {
        if (!roomId) return;
        const storedPlayerId = sessionStorage.getItem('playerId');
        if (!storedPlayerId) {
            toast({ title: "Error", description: "Player information not found. Returning to main menu.", variant: 'destructive' });
            router.push('/');
            return;
        }
        setCurrentPlayerId(storedPlayerId);

        const unsub = getGameStream(roomId, (data) => {
            if (!data) {
                toast({ title: "Game Over", description: "The game room no longer exists." });
                sessionStorage.clear();
                router.push('/');
                return;
            }
             // If player is no longer in the game, redirect home
            const amIStillInGame = data.players.some(p => p.id === storedPlayerId);
            if (storedPlayerId && !amIStillInGame && data.gamePhase !== 'lobby') {
                toast({ title: "Left the game", description: "Returning to main menu."});
                sessionStorage.clear();
                router.push('/');
                return;
            }
            // If game is reset, go back to game page
            if (data.gamePhase === 'lobby' && gameState?.gamePhase === 'end') {
                router.push(`/game/${roomId}`);
            }

            setGameState(data);
        });
        return () => unsub();
    }, [roomId, router, toast, gameState]);

    const handlePlayAgain = async () => {
        setIsProcessing(true);
        try {
            await resetGame(roomId);
            // The useEffect will handle the redirect
        } catch(error: any) {
            toast({ title: "Error", description: `Could not start a new game: ${error.message}`, variant: 'destructive' });
            setIsProcessing(false);
        }
    };

    const handleLeaveGame = async () => {
        if (!currentPlayerId) return;
        setIsProcessing(true);
        // Clear session storage immediately to prevent race conditions on re-render
        sessionStorage.clear();
        try {
            await removePlayer(roomId, currentPlayerId);
            router.push('/');
        } catch(error: any) {
            toast({ title: "Error leaving game", description: error.message, variant: 'destructive' });
            setIsProcessing(false);
        }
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
    const isHost = gameState.players.find(p => p.id === currentPlayerId)?.isHost ?? false;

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
                                                {score ?? '-'}
                                           </TableCell>
                                        )
                                    })}
                                    <TableCell className="text-right font-bold">{player.score}</TableCell>
                                 </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter className="flex justify-center gap-4">
                     {isHost ? (
                         <Button size="lg" onClick={handlePlayAgain} disabled={isProcessing} className="bg-accent text-accent-foreground hover:bg-accent/90">
                           {isProcessing ? <Loader2 className="mr-2 animate-spin"/> : <PartyPopper className="mr-2" />}
                           Play Again
                         </Button>
                     ) : (
                         <p className="text-muted-foreground">Waiting for host to start a new game...</p>
                     )}
                     <Button size="lg" variant="outline" onClick={handleLeaveGame} disabled={isProcessing} className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground">
                       <DoorOpen className="mr-2" />
                        Leave Game
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
