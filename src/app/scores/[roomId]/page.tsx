import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Crown, Home } from "lucide-react";
import Link from "next/link";

const MOCK_SCORES = {
    players: [
        { id: 'p1', name: 'Aarav' },
        { id: 'p2', name: 'Priya' },
        { id: 'p3', name: 'Rohan' },
        { id: 'p4', name: 'Saanvi' },
    ],
    rounds: [
        { round: 1, scores: { p1: 1000, p2: 800, p3: 500, p4: 0 } },
        { round: 2, scores: { p1: 500, p2: 200, p3: 800, p4: 1000 } },
        { round: 3, scores: { p1: 0, p2: 500, p3: 800, p4: 1000 } },
    ]
};

const calculateTotals = () => {
    const totals: { [key: string]: number } = {};
    MOCK_SCORES.players.forEach(p => totals[p.id] = 0);
    MOCK_SCORES.rounds.forEach(round => {
        for (const playerId in round.scores) {
            totals[playerId] += round.scores[playerId as keyof typeof round.scores];
        }
    });
    return totals;
};

const getWinner = (totals: { [key: string]: number }) => {
    let winnerId = '';
    let maxScore = -1;
    for (const playerId in totals) {
        if (totals[playerId] > maxScore) {
            maxScore = totals[playerId];
            winnerId = playerId;
        }
    }
    return MOCK_SCORES.players.find(p => p.id === winnerId);
}


export default function ScoresPage({ params }: { params: { roomId: string } }) {
    const totalScores = calculateTotals();
    const winner = getWinner(totalScores);

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 sm:p-6 md:p-8">
            <Card className="w-full max-w-2xl shadow-2xl bg-card/80 backdrop-blur-sm border-primary/20">
                <CardHeader className="text-center">
                    <CardTitle className="text-4xl font-headline text-primary">Final Scores</CardTitle>
                    <CardDescription className="text-md">Room: {params.roomId}</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="text-center mb-6 p-4 bg-primary/10 rounded-lg">
                        <h3 className="text-xl font-bold">Congratulations!</h3>
                        <div className="flex justify-center items-center gap-2 mt-2">
                           <Crown className="w-8 h-8 text-primary" />
                           <p className="text-2xl font-headline text-primary-foreground">{winner?.name} is the Royal Rumble Champion!</p>
                        </div>
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="font-bold">Player</TableHead>
                                {MOCK_SCORES.rounds.map(r => (
                                    <TableHead key={r.round} className="text-center font-bold">Round {r.round}</TableHead>
                                ))}
                                <TableHead className="text-right font-bold">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {MOCK_SCORES.players.map(player => (
                                <TableRow key={player.id} className={player.id === winner?.id ? "bg-primary/20" : ""}>
                                    <TableCell className="font-medium">{player.name}</TableCell>
                                    {MOCK_SCORES.rounds.map(r => (
                                        <TableCell key={`${player.id}-${r.round}`} className="text-center">
                                            {r.scores[player.id as keyof typeof r.scores]}
                                        </TableCell>
                                    ))}
                                    <TableCell className="text-right font-bold">{totalScores[player.id]}</TableCell>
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
