
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/types";
import { RajaIcon } from "../icons/raja-icon";
import { MantriIcon } from "../icons/mantri-icon";
import { ChorIcon } from "../icons/chor-icon";
import { SipahiIcon } from "../icons/sipahi-icon";
import { VillagerIcon } from "../icons/villager-icon";
import { FoolIcon } from "../icons/fool-icon";


interface RoleCardProps {
  role: Role;
  isRevealed: boolean;
}

const roleDetails: Record<
  Role,
  {
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
    color: string;
    points: string;
    description: string;
  }
> = {
  Raja: {
    icon: RajaIcon,
    color: "text-primary",
    points: "1000/800",
    description: "The King. Your fate rests on your protectors' wisdom.",
  },
  Mantri: {
    icon: MantriIcon,
    color: "text-blue-400",
    points: "800/200",
    description: "The Minister. Your wisdom is key. Find the culprit!",
  },
  Chor: {
    icon: ChorIcon,
    color: "text-red-500",
    points: "0/800",
    description: "The Thief. Stay hidden, and the treasure is yours.",
  },
  Sipahi: {
    icon: SipahiIcon,
    color: "text-green-500",
    points: "500-800",
    description: "The Soldier. Your duty is to find the Chor.",
  },
  Villager: {
    icon: VillagerIcon,
    color: "text-orange-400",
    points: "-400/200/400",
    description: "The Broker. Bet on the outcome to multiply your gains, but don't get caught!",
  },
  Fool: {
    icon: FoolIcon,
    color: "text-purple-400",
    points: "0/500",
    description: "The Fool. Your goal is to be mistaken for the Chor. Deceive the Sipahi!",
  }
};

export function RoleCard({ role, isRevealed }: RoleCardProps) {
  const details = roleDetails[role];
  const Icon = details.icon;

  return (
    <div className="w-64 h-80 perspective-1000">
      <div
        className={cn(
          "relative w-full h-full transform-style-3d transition-transform duration-700",
          isRevealed && "rotate-y-180"
        )}
      >
        {/* Back of the card (visible initially) */}
        <div className="absolute w-full h-full backface-hidden">
          <Card className="flex flex-col items-center justify-center w-full h-full bg-accent text-accent-foreground border-2 border-accent-foreground/50 shadow-lg">
            <CardContent className="p-6 text-center">
              <p className="text-2xl font-bold font-headline">Your Role</p>
              <p className="text-sm">Revealing in...</p>
            </CardContent>
          </Card>
        </div>

        {/* Front of the card (visible after reveal) */}
        <div className="absolute w-full h-full backface-hidden rotate-y-180">
          <Card className="flex flex-col items-center justify-between w-full h-full bg-card border-2 border-primary/50 shadow-2xl">
            <div className="w-full text-center p-4 bg-primary/10">
              <h2 className={cn("text-3xl font-bold font-headline", details.color)}>
                {role}
              </h2>
            </div>
            <CardContent className="flex flex-col items-center justify-center flex-grow p-4 text-center">
              <Icon className={cn("w-24 h-24 mb-4", details.color)} />
              <p className="text-sm text-muted-foreground">{details.description}</p>
            </CardContent>
            <div className="w-full text-center p-2 bg-muted/50">
              <p className="text-xl font-bold font-headline text-foreground">
                {details.points} pts
              </p>
               {role !== 'Sipahi' && <p className="text-xs text-muted-foreground">(Points based on outcome)</p>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
