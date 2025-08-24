
"use client";

import { useEffect, useState } from 'react';
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { RajaIcon } from "@/components/icons/raja-icon";
import { RoleCard } from '@/components/game/role-card';
import { getGameStream, startGame, submitGuess, playerReady, removePlayer } from '@/services/gameService';
import { GameState, Player } from '@/lib/types';
import { Crown, DoorOpen, Loader2, Swords, Users, UserCheck, UserX, XCircle, Copy } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

export default function GamePage({ params: { roomId } }: { params: { roomId: string } }) {
  const router = useRouter();
  const { toast } = useToast();
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null);
  const [hasRevealed, setHasRevealed] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  useEffect(() => {
    if (!roomId) return;

    // Check if player exists in session storage, if not, redirect to home
    const storedPlayerId = sessionStorage.getItem('playerId');
    if (!storedPlayerId) {
        toast({ title: "Error", description: "Player information not found. Returning to main menu.", variant: 'destructive' });
        router.push('/');
        return;
    }
    setCurrentPlayerId(storedPlayerId);

    const unsub = getGameStream(roomId, (data) => {
      // If game data is null (e.g., host left and deleted game), redirect
      if (!data) {
        toast({ title: "Game Over", description: "The game room no longer exists.", variant: 'destructive' });
        sessionStorage.clear();
        router.push('/');
        return;
      }
      
      const amIStillInGame = data.players.some(p => p.id === storedPlayerId);

      // If current player is no longer in the player list, redirect
      if (storedPlayerId && !amIStillInGame) {
        toast({ title: "Removed from game", description: "You have been removed from the game.", variant: 'destructive'});
        sessionStorage.clear();
        router.push('/');
        return;
      }

      setGameState(data);
      if (data?.gamePhase === 'end') {
        router.push(`/scores/${roomId}`);
      }
      // Reset reveal state when a new round starts (back in role-assignment) or if game goes to lobby
      if (data?.gamePhase === 'role-assignment' || data?.gamePhase === 'lobby') {
        if (hasRevealed) setHasRevealed(false);
        if (countdown !== null) setCountdown(null);
      }
    });
    return () => unsub();
  }, [roomId, router, toast, hasRevealed, countdown]);

  useEffect(() => {
    if (gameState?.gamePhase === 'role-assignment' && !hasRevealed && countdown === null) {
      setCountdown(3);
    }
  }, [gameState?.gamePhase, hasRevealed, countdown]);

  useEffect(() => {
    if (countdown === null || countdown < 0) return;

    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else { // countdown is 0
      setHasRevealed(true);
      // Wait a moment after reveal before marking as ready
      const readyTimer = setTimeout(() => {
        if (currentPlayerId) {
          playerReady(roomId, currentPlayerId).catch(error => {
            toast({ title: "Error", description: "Could not confirm ready status.", variant: 'destructive' });
          });
        }
      }, 4000); // 4 second pause after reveal
      return () => clearTimeout(readyTimer);
    }
  }, [countdown, currentPlayerId, roomId, toast]);


  const handleStartGame = async () => {
    setIsProcessing(true);
    try {
      await startGame(roomId);
    } catch (error: any) {
      toast({ title: "Error starting game", description: error.message, variant: 'destructive' });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGuess = async (guessedPlayerId: string) => {
    if (!currentPlayerId) return;
    setIsProcessing(true);
    try {
      await submitGuess(roomId, currentPlayerId, guessedPlayerId);
    } catch (error: any) {
      toast({ title: "Error submitting guess", description: error.message, variant: 'destructive' });
    } finally {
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

  const handleRemovePlayer = async (playerIdToRemove: string) => {
      setIsProcessing(true);
      try {
          await removePlayer(roomId, playerIdToRemove);
          toast({title: "Player Removed", description: "The player has been removed from the lobby."});
      } catch (error: any) {
          toast({title: "Error", description: `Could not remove player: ${error.message}`, variant: "destructive"})
      } finally {
          setIsProcessing(false);
      }
  }

  const handleCopyRoomId = () => {
    navigator.clipboard.writeText(roomId);
    toast({ title: "Copied!", description: "Room ID copied to clipboard." });
  }

  const players = gameState?.players.map(p => ({ ...p, isYou: p.id === currentPlayerId })) ?? [];
  const you = players.find(p => p.isYou);
  const isHost = you?.isHost;
  
  const renderLobby = () => (
    <Card className="mb-8 bg-card/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Users /> Players in Lobby ({players.length}/4)</CardTitle>
        <CardDescription>Waiting for the host to start the game.</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {players.map(player => (
          <div key={player.id} className="relative flex flex-col items-center gap-2 p-4 rounded-lg bg-background/70 border border-border">
             {isHost && !player.isHost && (
                 <Button variant="ghost" size="icon" className="absolute top-1 right-1 h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => handleRemovePlayer(player.id)}>
                    <XCircle className="h-4 w-4" />
                 </Button>
             )}
            <Avatar className="w-12 h-12">
              <AvatarImage src={`https://placehold.co/40x40.png`} data-ai-hint="avatar" />
              <AvatarFallback>{player.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <p className="font-semibold">{player.name} {player.isYou && "(You)"}</p>
            <Badge variant={player.isHost ? "default" : "secondary"}>{player.isHost ? "Host" : "Player"}</Badge>
          </div>
        ))}
      </CardContent>
      {isHost && (
        <CardFooter className='justify-center'>
          <Button size="lg" onClick={handleStartGame} disabled={isProcessing || players.length < 4} className="bg-primary hover:bg-primary/90 text-primary-foreground">
            {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Swords className="mr-2" />}
            {players.length < 4 ? `Need ${4-players.length} more players` : "Start Game"}
          </Button>
        </CardFooter>
      )}
    </Card>
  );

  const renderRoleAssignment = () => {
    return (
        <div className="text-center mb-8 flex flex-col items-center">
            <h2 className="text-2xl font-bold text-primary mb-4">Round {gameState?.currentRound} - Role Assignment</h2>
            
            {countdown !== null && countdown > 0 && (
              <p className="text-4xl font-bold animate-ping">{countdown}</p>
            )}

            {countdown === 0 && !hasRevealed && (
                <p className="text-muted-foreground mb-6 text-xl">Revealing roles...</p>
            )}
            
            {hasRevealed && (
                <p className="text-muted-foreground mb-6 text-xl">Your role has been revealed!</p>
            )}


            <div className="mt-4">
                {you?.role && <RoleCard role={you.role} isRevealed={hasRevealed} />}
            </div>

            {hasRevealed && (
                 <p className='mt-8 text-lg animate-pulse text-muted-foreground'>The round will begin shortly...</p>
            )}
        </div>
    )
  };

  const renderGuessing = () => {
    if (!you || !gameState) return null;

    const isMantri = you.role === 'Mantri';
    const knownPlayers = new Map<string, string>();
    const unknownPlayers: Player[] = [];
    
    const raja = players.find(p => p.role === 'Raja');
    const mantri = players.find(p => p.role === 'Mantri');
    const sipahi = players.find(p => p.role === 'Sipahi');

    switch (you.role) {
      case 'Raja':
        if(mantri) knownPlayers.set(mantri.id, 'Mantri');
        break;
      case 'Mantri':
         if(raja) knownPlayers.set(raja.id, 'Raja');
        break;
      case 'Sipahi':
         if(raja) knownPlayers.set(raja.id, 'Raja');
         if(mantri) knownPlayers.set(mantri.id, 'Mantri');
        break;
      case 'Chor':
         if(raja) knownPlayers.set(raja.id, 'Raja');
         if(mantri) knownPlayers.set(mantri.id, 'Mantri');
         if(sipahi) knownPlayers.set(sipahi.id, 'Sipahi');
        break;
    }

    players.forEach(p => {
      if (p.id !== you.id && !knownPlayers.has(p.id)) {
        unknownPlayers.push(p);
      }
    });

    const guessablePlayers = isMantri ? unknownPlayers : [];

    return (
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-primary mb-4">Round {gameState.currentRound} - The Investigation</h2>
        <p className="text-muted-foreground mb-6">You are the <span className="font-bold text-accent">{you.role}</span>. Use your knowledge to your advantage.</p>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {players.map(p => (
            <Card key={p.id} className={`p-4 flex flex-col items-center gap-2 ${p.isYou ? 'border-primary' : ''}`}>
              <Avatar className="w-16 h-16">
                <AvatarImage src={`https://placehold.co/80x80.png`} data-ai-hint="avatar" />
                <AvatarFallback>{p.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <p className="font-semibold">{p.name} {p.isYou && "(You)"}</p>
              <Badge variant={p.isYou ? "default" : "secondary"}>
                {p.isYou ? you.role : knownPlayers.get(p.id) ?? '???'}
              </Badge>
            </Card>
          ))}
        </div>

        {isMantri ? (
          <>
            <p className="text-lg text-accent mb-4">As the Mantri, identify the Chor from the remaining players.</p>
            <div className="flex justify-center gap-4">
              {guessablePlayers.map(p => (
                <Button key={p.id} variant="outline" size="lg" className="h-32 w-32 flex-col" onClick={() => handleGuess(p.id)} disabled={isProcessing}>
                  <Avatar className="mb-2 w-16 h-16">
                    <AvatarImage src={`https://placehold.co/80x80.png`} data-ai-hint="avatar" />
                    <AvatarFallback>{p.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  {p.name}
                </Button>
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <p className="text-lg text-muted-foreground animate-pulse">{players.find(p => p.role === 'Mantri')?.name} (Mantri) is making a guess...</p>
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}
      </div>
    );
  };

 const renderReveal = () => {
    const lastRound = gameState?.roundHistory[gameState.roundHistory.length - 1];
    if (!lastRound) return <p>Loading reveal...</p>;

    const { correctGuess, roles, mantriGuess } = lastRound;
    const mantriPlayer = roles.find(r => r.id === mantriGuess.mantriId);
    const guessedPlayer = roles.find(r => r.id === mantriGuess.guessedPlayerId);
    const chor = roles.find(r => r.role === 'Chor');

    return (
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-primary mb-2">Round {gameState?.currentRound} - The Reveal!</h2>
        <div className="mb-6">
            <p className="text-lg">{mantriPlayer?.name} (Mantri) guessed that {guessedPlayer?.name} was the Chor.</p>
            {correctGuess ? (
                <div className="flex justify-center items-center gap-2 mt-2 text-green-400">
                    <UserCheck />
                    <p className="text-2xl font-bold">The guess was CORRECT!</p>
                </div>
            ) : (
                <div className="flex justify-center items-center gap-2 mt-2 text-red-500">
                    <UserX />
                    <p className="text-2xl font-bold">The guess was INCORRECT!</p>
                </div>
            )}
            <p className='text-muted-foreground mt-1'>The Chor was actually {chor?.name}.</p>
        </div>

        <Card className="mb-6 bg-card/50">
          <CardHeader><CardTitle>Roles & Scores for this Round</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {roles.map(p => {
                const player = players.find(pl => pl.id === p.id);
                return (
                    <div key={p.id} className="flex flex-col items-center gap-2 p-2 rounded-lg bg-background/70">
                         <Badge variant={p.role === 'Chor' ? 'destructive' : p.role === 'Raja' ? 'default' : 'secondary'} className="text-md">{p.role}</Badge>
                         <Avatar>
                            <AvatarImage src={`https://placehold.co/40x40.png`} data-ai-hint="avatar" />
                            <AvatarFallback>{player?.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <p className="font-semibold">{player?.name}</p>
                        <p className='font-bold text-primary'>+{lastRound.scores[p.id]} pts</p>
                    </div>
                )
            })}
          </CardContent>
        </Card>
        
        {isHost && (
            <div className="flex flex-col items-center gap-4">
                 <Button size="lg" onClick={handleStartGame} disabled={isProcessing} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                    {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Swords className="mr-2" />}
                    {gameState?.currentRound && gameState.currentRound >= 10 ? 'View Final Scores' : 'Start Next Round'}
                </Button>
            </div>
        )}
        {!isHost && <p className='text-muted-foreground animate-pulse'>Waiting for host to start next round...</p>}
      </div>
    );
  };


  const renderContent = () => {
    if (!gameState || !you) {
      return <div className="text-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /> <p>Joining game...</p></div>;
    }

    switch (gameState.gamePhase) {
      case 'lobby':
        return renderLobby();
      case 'role-assignment':
        return renderRoleAssignment();
      case 'guessing':
        return renderGuessing();
      case 'reveal':
        return renderReveal();
      case 'end':
        return (
             <div className="text-center">
                <h2 className="text-2xl font-bold text-primary mb-4">Game Over!</h2>
                <Link href={`/scores/${roomId}`}>
                    <Button size="lg" className="bg-accent hover:bg-accent/90">
                        <Crown className="mr-2" />
                        View Final Scores
                    </Button>
                </Link>
            </div>
        )
      default:
        return <p>Unknown game state.</p>;
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 sm:p-6 md:p-8">
      <Card className="w-full max-w-5xl shadow-2xl bg-card/80 backdrop-blur-sm border-primary/20">
        <CardHeader className="text-center">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <RajaIcon className="w-8 h-8 text-primary" />
              <h1 className="text-3xl font-headline text-primary">Royal Rumble</h1>
            </div>
            <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={handleCopyRoomId} className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-lg cursor-pointer">Room: {roomId}</Badge>
                    <Copy className="h-4 w-4" />
                </Button>
                <Button variant="destructive" size="sm" onClick={handleLeaveGame} disabled={isProcessing}>
                    <DoorOpen className="mr-2 h-4 w-4" />
                    Leave
                </Button>
            </div>
          </div>
           {gameState && gameState.gamePhase !== 'lobby' && (
                <p className="font-bold text-lg">Round {gameState.currentRound}/10</p>
            )}
          <Separator className="my-4" />
        </CardHeader>
        <CardContent>
          {renderContent()}
        </CardContent>
      </Card>
    </div>
  );
}

    

    
