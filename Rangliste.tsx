import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Trophy, Medal, Award, Plus, Edit, Users, Euro } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  earned: number;
  balance: number;
  kyc_status: string;
}

const AdminRangliste = () => {
  const { toast } = useToast();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [bonusAmount, setBonusAmount] = useState("");
  const [bonusNote, setBonusNote] = useState("");

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    const { data, error } = await supabase
      .from("employees")
      .select("id, first_name, last_name, email, earned, balance, kyc_status")
      .eq("status", "active")
      .order("earned", { ascending: false });

    if (error) {
      console.error("Error fetching employees:", error);
    } else {
      setEmployees(data || []);
    }
    setLoading(false);
  };

  const handleAddBonus = async () => {
    if (!selectedEmployee || !bonusAmount) return;

    const amount = parseFloat(bonusAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Fehler",
        description: "Bitte geben Sie einen gültigen Betrag ein.",
        variant: "destructive",
      });
      return;
    }

    // Update employee balance and earned
    const { error: updateError } = await supabase
      .from("employees")
      .update({
        earned: (selectedEmployee.earned || 0) + amount,
        balance: (selectedEmployee.balance || 0) + amount,
      })
      .eq("id", selectedEmployee.id);

    if (updateError) {
      toast({
        title: "Fehler",
        description: "Bonus konnte nicht hinzugefügt werden.",
        variant: "destructive",
      });
      return;
    }

    // Create transaction record
    const { error: transactionError } = await supabase.from("transactions").insert({
      employee_id: selectedEmployee.id,
      amount: amount,
      type: "credit",
      source: "admin_bonus",
      description: bonusNote || `Admin-Bonus: €${amount.toFixed(2)}`,
    });

    if (transactionError) {
      console.error("Transaction error:", transactionError);
    }

    toast({
      title: "Erfolg",
      description: `€${amount.toFixed(2)} wurde erfolgreich gutgeschrieben.`,
    });

    setEditDialogOpen(false);
    setBonusAmount("");
    setBonusNote("");
    setSelectedEmployee(null);
    fetchEmployees();
  };

  const formatName = (firstName: string, lastName: string) => {
    return `${firstName} ${lastName.charAt(0)}.`;
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="h-5 w-5 text-yellow-500" />;
      case 2:
        return <Medal className="h-5 w-5 text-gray-400" />;
      case 3:
        return <Award className="h-5 w-5 text-amber-600" />;
      default:
        return <span className="font-medium text-muted-foreground">{rank}</span>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Rangliste verwalten</h1>
          <p className="text-muted-foreground">
            Mitarbeiter-Rankings basierend auf Verdienst. Fügen Sie manuelle Boni hinzu.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center">
                <Trophy className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Top Performer</p>
                <p className="text-lg font-bold">
                  {employees[0] ? formatName(employees[0].first_name, employees[0].last_name) : "-"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                <Users className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Aktive Mitarbeiter</p>
                <p className="text-lg font-bold">{employees.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <Euro className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Gesamt ausgezahlt</p>
                <p className="text-lg font-bold">
                  €{employees.reduce((sum, e) => sum + (e.earned || 0), 0).toFixed(2)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Leaderboard Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Vollständige Rangliste
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Rang</TableHead>
                <TableHead>Name (öffentlich)</TableHead>
                <TableHead>Voller Name</TableHead>
                <TableHead>E-Mail</TableHead>
                <TableHead>KYC Status</TableHead>
                <TableHead className="text-right">Verdient</TableHead>
                <TableHead className="text-right">Guthaben</TableHead>
                <TableHead className="w-24">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.map((employee, index) => (
                <TableRow
                  key={employee.id}
                  className={index < 3 ? "bg-muted/30" : ""}
                >
                  <TableCell className="font-medium">
                    <div className="flex items-center justify-center w-8 h-8">
                      {getRankIcon(index + 1)}
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    {formatName(employee.first_name, employee.last_name)}
                  </TableCell>
                  <TableCell>
                    {employee.first_name} {employee.last_name}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {employee.email}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        employee.kyc_status === "approved"
                          ? "bg-green-100 text-green-700 border-green-200"
                          : "bg-amber-100 text-amber-700 border-amber-200"
                      }
                    >
                      {employee.kyc_status === "approved" ? "Verifiziert" : "Ausstehend"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-semibold text-green-600">
                    €{(employee.earned || 0).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    €{(employee.balance || 0).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedEmployee(employee);
                        setEditDialogOpen(true);
                      }}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Bonus
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Bonus Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bonus hinzufügen</DialogTitle>
            <DialogDescription>
              Fügen Sie einen manuellen Bonus für{" "}
              {selectedEmployee
                ? `${selectedEmployee.first_name} ${selectedEmployee.last_name}`
                : ""}{" "}
              hinzu.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Betrag (€)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="z.B. 10.00"
                value={bonusAmount}
                onChange={(e) => setBonusAmount(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Notiz (optional)</Label>
              <Input
                placeholder="z.B. Leistungsbonus für Dezember"
                value={bonusNote}
                onChange={(e) => setBonusNote(e.target.value)}
              />
            </div>

            {selectedEmployee && (
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground mb-2">Aktuelle Werte:</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <span>Verdient:</span>
                  <span className="font-semibold text-green-600">
                    €{(selectedEmployee.earned || 0).toFixed(2)}
                  </span>
                  <span>Guthaben:</span>
                  <span className="font-semibold">
                    €{(selectedEmployee.balance || 0).toFixed(2)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Abbrechen
            </Button>
            <Button onClick={handleAddBonus} disabled={!bonusAmount}>
              Bonus gutschreiben
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminRangliste;
