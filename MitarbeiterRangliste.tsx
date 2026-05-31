import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, Medal, Award, TrendingUp, Users, Gift, Calendar, Star, Sparkles, ShieldAlert, Clock } from "lucide-react";
import MitarbeiterLayout from "@/components/mitarbeiter/MitarbeiterLayout";
import { differenceInDays, addDays, format } from "date-fns";
import { de } from "date-fns/locale";
interface Prize {
  rank: number;
  prize: string;
}

const PRIZE_ICONS = [Trophy, Medal, Award, Star, Sparkles];
const PRIZE_COLORS = ["text-yellow-500", "text-gray-400", "text-amber-600", "text-blue-500", "text-purple-500"];
const PRIZE_BG_COLORS = [
  "bg-gradient-to-r from-yellow-100 to-yellow-50 dark:from-yellow-900/30 dark:to-yellow-800/20",
  "bg-gradient-to-r from-gray-100 to-gray-50 dark:from-gray-800/30 dark:to-gray-700/20",
  "bg-gradient-to-r from-amber-100 to-amber-50 dark:from-amber-900/30 dark:to-amber-800/20",
  "bg-gradient-to-r from-blue-50 to-white dark:from-blue-900/20 dark:to-blue-800/10",
  "bg-gradient-to-r from-purple-50 to-white dark:from-purple-900/20 dark:to-purple-800/10",
];

// Berechne den Startpunkt der aktuellen 2-Wochen-Periode
const getPeriodStart = () => {
  // Referenzdatum: Ein bekannter Startpunkt für die 2-Wochen-Zyklen (z.B. 1. Januar 2024, ein Montag)
  const referenceDate = new Date(2024, 0, 1); // 1. Januar 2024
  const now = new Date();
  
  // Berechne die Anzahl der Tage seit dem Referenzdatum
  const daysSinceReference = Math.floor((now.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));
  
  // Berechne in welcher 2-Wochen-Periode wir sind
  const periodNumber = Math.floor(daysSinceReference / 14);
  
  // Berechne den Startpunkt dieser Periode
  const periodStart = new Date(referenceDate);
  periodStart.setDate(referenceDate.getDate() + (periodNumber * 14));
  periodStart.setHours(0, 0, 0, 0);
  
  return periodStart;
};

// Berechne nächsten Auszahlungstermin (Ende der aktuellen 2-Wochen-Periode)
const getNextPayoutDate = () => {
  const periodStart = getPeriodStart();
  const nextPayout = new Date(periodStart);
  nextPayout.setDate(periodStart.getDate() + 14);
  return nextPayout;
};

const getDaysUntilPayout = () => {
  const now = new Date();
  const nextPayout = getNextPayoutDate();
  const diffTime = nextPayout.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

interface LeaderboardEntry {
  id: string;
  first_name: string;
  last_name: string;
  earned: number;
  approved_tasks_count: number;
}

const REQUIRED_DAYS = 14;

const MitarbeiterRangliste = () => {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [currentEmployee, setCurrentEmployee] = useState<LeaderboardEntry | null>(null);
  const [currentRank, setCurrentRank] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [registeredAt, setRegisteredAt] = useState<string | null>(null);
  const [prizes, setPrizes] = useState<Prize[]>([
    { rank: 1, prize: "100€ Bonus" },
    { rank: 2, prize: "50€ Bonus" },
    { rank: 3, prize: "25€ Bonus" },
    { rank: 4, prize: "10€ Bonus" },
    { rank: 5, prize: "5€ Bonus" },
  ]);

  // Calculate days since registration
  const daysSinceRegistration = registeredAt 
    ? differenceInDays(new Date(), new Date(registeredAt))
    : 0;
  const canAccessLeaderboard = daysSinceRegistration >= REQUIRED_DAYS;
  const daysRemaining = Math.max(0, REQUIRED_DAYS - daysSinceRegistration);
  const leaderboardAvailableDate = registeredAt 
    ? addDays(new Date(registeredAt), REQUIRED_DAYS)
    : null;

  useEffect(() => {
    const fetchPrizes = async () => {
      const { data } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", "leaderboard_prizes")
        .maybeSingle();

      if (data?.value && Array.isArray(data.value)) {
        setPrizes(data.value as unknown as Prize[]);
      }
    };

    fetchPrizes();
  }, []);

  useEffect(() => {
    const fetchEmployeeData = async () => {
      if (!user) return;

      // First, fetch current user's employee data including registered_at
      const { data: empData } = await supabase
        .from("employees")
        .select("id, first_name, last_name, registered_at")
        .eq("user_id", user.id)
        .maybeSingle();

      if (empData) {
        setRegisteredAt(empData.registered_at);
      }

      setLoading(false);
    };

    fetchEmployeeData();
  }, [user]);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      if (!user || !canAccessLeaderboard) return;

      const periodStart = getPeriodStart();
      const periodStartISO = periodStart.toISOString();

      // Fetch all employees with approved KYC for leaderboard
      const { data: employees } = await supabase
        .from("employees")
        .select("id, first_name, last_name")
        .eq("kyc_status", "approved")
        .eq("status", "active");

      if (employees) {
        // Fetch period earnings and task counts for each employee
        const leaderboardWithData = await Promise.all(
          employees.map(async (emp) => {
            // Sum transactions (credits only) within the current 2-week period
            const { data: transactions } = await supabase
              .from("transactions")
              .select("amount")
              .eq("employee_id", emp.id)
              .eq("type", "credit")
              .gte("created_at", periodStartISO);

            const periodEarned = transactions?.reduce((sum, t) => sum + Number(t.amount || 0), 0) || 0;

            // Count approved tasks in this period
            const { count } = await supabase
              .from("tasks")
              .select("*", { count: "exact", head: true })
              .eq("employee_id", emp.id)
              .eq("status", "approved")
              .gte("reviewed_at", periodStartISO);

            return {
              ...emp,
              earned: periodEarned,
              approved_tasks_count: count || 0,
            };
          })
        );

        // Sort by period earned (descending)
        const sortedLeaderboard = leaderboardWithData.sort(
          (a, b) => (b.earned || 0) - (a.earned || 0)
        );

        setLeaderboard(sortedLeaderboard);

        // Find current user's employee
        const { data: empData } = await supabase
          .from("employees")
          .select("id, first_name, last_name")
          .eq("user_id", user.id)
          .maybeSingle();

        if (empData) {
          const rank = sortedLeaderboard.findIndex((e) => e.id === empData.id) + 1;
          const empWithData = sortedLeaderboard.find((e) => e.id === empData.id);
          setCurrentEmployee(empWithData || { ...empData, earned: 0, approved_tasks_count: 0 });
          setCurrentRank(rank > 0 ? rank : null);
        }
      }
    };

    fetchLeaderboard();
  }, [user, canAccessLeaderboard]);

  const formatName = (firstName: string, lastName: string) => {
    return `${firstName} ${lastName.charAt(0)}.`;
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="h-6 w-6 text-yellow-500" />;
      case 2:
        return <Medal className="h-6 w-6 text-gray-400" />;
      case 3:
        return <Award className="h-6 w-6 text-amber-600" />;
      default:
        return (
          <span className="w-6 h-6 flex items-center justify-center font-bold text-muted-foreground">
            {rank}
          </span>
        );
    }
  };

  const getRankBadgeClass = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-gradient-to-r from-yellow-400 to-yellow-500 text-black border-0 shadow-lg shadow-yellow-500/30";
      case 2:
        return "bg-gradient-to-r from-gray-300 to-gray-400 text-black border-0 shadow-lg shadow-gray-400/30";
      case 3:
        return "bg-gradient-to-r from-amber-500 to-amber-600 text-white border-0 shadow-lg shadow-amber-500/30";
      default:
        return "bg-muted text-muted-foreground border-muted";
    }
  };

  if (loading) {
    return (
      <MitarbeiterLayout title="Rangliste" subtitle="Laden...">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </MitarbeiterLayout>
    );
  }

  // Show restriction message if user hasn't been registered for 2 weeks
  if (!canAccessLeaderboard) {
    return (
      <MitarbeiterLayout
        title="Rangliste"
        subtitle="Ranglisten-Zugang noch nicht freigeschaltet"
      >
        <div className="space-y-6">
          <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center flex-shrink-0">
                  <Clock className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-2">
                    Rangliste noch nicht verfügbar
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Die Rangliste ist erst nach einer Registrierungsdauer von {REQUIRED_DAYS} Tagen verfügbar.
                    Dies stellt sicher, dass alle Teilnehmer faire Ausgangsbedingungen haben.
                  </p>
                    <div className="flex flex-wrap gap-4">
                    <div className="bg-background rounded-lg p-3 border">
                      <p className="text-xs text-muted-foreground">Registriert seit</p>
                      <p className="font-bold text-foreground">{daysSinceRegistration} {daysSinceRegistration === 1 ? 'Tag' : 'Tagen'}</p>
                    </div>
                    <div className="bg-background rounded-lg p-3 border">
                      <p className="text-xs text-muted-foreground">Noch verbleibend</p>
                      <p className="font-bold text-amber-600 dark:text-amber-400">{daysRemaining} {daysRemaining === 1 ? 'Tag' : 'Tage'}</p>
                    </div>
                    {leaderboardAvailableDate && (
                      <div className="bg-background rounded-lg p-3 border">
                        <p className="text-xs text-muted-foreground">Verfügbar ab</p>
                        <p className="font-bold text-foreground">
                          {format(leaderboardAvailableDate, "dd.MM.yyyy", { locale: de })}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Preview of prizes (teaser) */}
          <Card className="opacity-60 pointer-events-none">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold flex items-center gap-2 text-foreground">
                <Gift className="h-5 w-5 text-primary" />
                Zweiwöchentliche Preise (Vorschau)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Die Top {prizes.length} Mitarbeiter gewinnen alle zwei Wochen folgende Preise:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {prizes.map((prize, index) => {
                  const IconComponent = PRIZE_ICONS[index] || Star;
                  const color = PRIZE_COLORS[index] || "text-muted-foreground";
                  const bgColor = PRIZE_BG_COLORS[index] || "bg-muted/50";
                  return (
                    <div 
                      key={prize.rank} 
                      className={`${bgColor} rounded-lg p-4 text-center border border-border/50`}
                    >
                      <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-background flex items-center justify-center shadow-sm">
                        <IconComponent className={`h-5 w-5 ${color}`} />
                      </div>
                      <p className="text-xs text-muted-foreground mb-1">Platz {prize.rank}</p>
                      <p className="font-bold text-foreground">{prize.prize}</p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </MitarbeiterLayout>
    );
  }

  return (
    <MitarbeiterLayout
      title="Rangliste"
      subtitle="Sehen Sie, wie Sie im Vergleich zu anderen Mitarbeitern abschneiden"
    >
      <div className="space-y-6">
        {/* Biweekly Prizes Info */}
        <Card className="border-2 border-dashed border-primary/30 bg-gradient-to-br from-primary/5 via-transparent to-accent/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-semibold flex items-center gap-2 text-foreground">
              <Gift className="h-5 w-5 text-primary" />
              Zweiwöchentliche Preise
            </CardTitle>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>Nächste Vergabe in <span className="font-bold text-primary">{getDaysUntilPayout()} Tagen</span></span>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Die Top {prizes.length} Mitarbeiter gewinnen alle zwei Wochen folgende Preise:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {prizes.map((prize, index) => {
                const IconComponent = PRIZE_ICONS[index] || Star;
                const color = PRIZE_COLORS[index] || "text-muted-foreground";
                const bgColor = PRIZE_BG_COLORS[index] || "bg-muted/50";
                return (
                  <div 
                    key={prize.rank} 
                    className={`${bgColor} rounded-lg p-4 text-center border border-border/50 transition-transform hover:scale-105`}
                  >
                    <div className={`w-10 h-10 mx-auto mb-2 rounded-full bg-background flex items-center justify-center shadow-sm`}>
                      <IconComponent className={`h-5 w-5 ${color}`} />
                    </div>
                    <p className="text-xs text-muted-foreground mb-1">Platz {prize.rank}</p>
                    <p className="font-bold text-foreground">{prize.prize}</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Current User's Rank Card */}
        {currentEmployee && currentRank && (
          <Card className="border-2 border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-white font-bold text-2xl shadow-lg shadow-primary/30">
                    #{currentRank}
                  </div>
                  <div>
                    <p className="text-lg font-bold text-foreground">Ihre Position</p>
                    <p className="text-sm text-muted-foreground">
                      {formatName(currentEmployee.first_name, currentEmployee.last_name)}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                    €{(currentEmployee.earned || 0).toFixed(2)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {currentEmployee.approved_tasks_count} Aufträge abgeschlossen
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Top 3 Podium */}
        {leaderboard.length >= 3 && (
          <div className="grid grid-cols-3 gap-4">
            {/* 2nd Place */}
            <Card className="text-center pt-8 bg-gradient-to-b from-gray-100 to-transparent dark:from-gray-800/50 mt-4">
              <CardContent>
                <div className="w-16 h-16 rounded-full bg-gradient-to-r from-gray-300 to-gray-400 flex items-center justify-center mx-auto mb-3 shadow-lg">
                  <Medal className="h-8 w-8 text-gray-700" />
                </div>
                <p className="text-lg font-bold text-foreground">
                  {formatName(leaderboard[1].first_name, leaderboard[1].last_name)}
                </p>
                <p className="text-xl font-bold text-green-600 dark:text-green-400">
                  €{(leaderboard[1].earned || 0).toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {leaderboard[1].approved_tasks_count} Aufträge
                </p>
              </CardContent>
            </Card>

            {/* 1st Place */}
            <Card className="text-center pt-6 bg-gradient-to-b from-yellow-100 to-transparent dark:from-yellow-900/30 border-yellow-300 dark:border-yellow-700 shadow-xl">
              <CardContent>
                <div className="w-20 h-20 rounded-full bg-gradient-to-r from-yellow-400 to-yellow-500 flex items-center justify-center mx-auto mb-3 shadow-xl shadow-yellow-500/40">
                  <Trophy className="h-10 w-10 text-yellow-900" />
                </div>
                <p className="text-xl font-bold text-foreground">
                  {formatName(leaderboard[0].first_name, leaderboard[0].last_name)}
                </p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  €{(leaderboard[0].earned || 0).toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {leaderboard[0].approved_tasks_count} Aufträge
                </p>
              </CardContent>
            </Card>

            {/* 3rd Place */}
            <Card className="text-center pt-8 bg-gradient-to-b from-amber-100 to-transparent dark:from-amber-900/30 mt-6">
              <CardContent>
                <div className="w-14 h-14 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-amber-500/30">
                  <Award className="h-7 w-7 text-white" />
                </div>
                <p className="text-lg font-bold text-foreground">
                  {formatName(leaderboard[2].first_name, leaderboard[2].last_name)}
                </p>
                <p className="text-xl font-bold text-green-600 dark:text-green-400">
                  €{(leaderboard[2].earned || 0).toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {leaderboard[2].approved_tasks_count} Aufträge
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Full Leaderboard */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Users className="h-5 w-5" />
              Vollständige Rangliste
            </CardTitle>
          </CardHeader>
          <CardContent>
            {leaderboard.length > 0 ? (
              <div className="space-y-2">
                {leaderboard.map((entry, index) => {
                  const rank = index + 1;
                  const isCurrentUser = currentEmployee?.id === entry.id;

                  return (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between p-4 rounded-lg transition-all ${
                        isCurrentUser
                          ? "bg-primary/10 border-2 border-primary/30"
                          : rank <= 3
                          ? "bg-muted/70"
                          : "bg-muted/30 hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 flex justify-center">
                          {getRankIcon(rank)}
                        </div>
                        <div>
                          <p className={`font-semibold ${isCurrentUser ? "text-primary" : "text-foreground"}`}>
                            {formatName(entry.first_name, entry.last_name)}
                            {isCurrentUser && (
                              <Badge variant="outline" className="ml-2 text-xs">
                                Sie
                              </Badge>
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {entry.approved_tasks_count} Aufträge abgeschlossen
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className={getRankBadgeClass(rank)}>
                          #{rank}
                        </Badge>
                        <div className="text-right min-w-[80px]">
                          <p className="font-bold text-green-600 dark:text-green-400">
                            €{(entry.earned || 0).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                  <TrendingUp className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground">
                  Noch keine Mitarbeiter in der Rangliste.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MitarbeiterLayout>
  );
};

export default MitarbeiterRangliste;
