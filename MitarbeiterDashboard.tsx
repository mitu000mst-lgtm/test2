import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  AlertTriangle, 
  ArrowRight, 
  CheckCircle2, 
  ClipboardList, 
  Euro, 
  FileText,
  Building2,
  Clock
} from "lucide-react";
import MitarbeiterLayout from "@/components/mitarbeiter/MitarbeiterLayout";

interface Employee {
  id: string;
  kyc_status: string;
  first_name: string;
  last_name: string;
  balance: number;
  earned: number;
}

interface Task {
  id: string;
  title: string;
  status: string;
  assigned_at: string;
  category: string | null;
}

interface JobTemplate {
  id: string;
  title: string;
  description: string | null;
  work_hours: number | null;
  compensation: number | null;
  category: string;
}

const MitarbeiterDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [availableJobs, setAvailableJobs] = useState<JobTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      // Fetch employee data
      const { data: empData } = await supabase
        .from("employees")
        .select("id, kyc_status, first_name, last_name, balance, earned")
        .eq("user_id", user.id)
        .maybeSingle();

      if (empData) {
        setEmployee(empData);

        // Fetch tasks for this employee
        const { data: tasksData } = await supabase
          .from("tasks")
          .select("id, title, status, assigned_at, category")
          .eq("employee_id", empData.id)
          .not("status", "in", '("approved","completed")')
          .order("assigned_at", { ascending: false })
          .limit(5);

        if (tasksData) {
          setTasks(tasksData);
        }

        // Fetch available standard jobs
        const { data: jobsData } = await supabase
          .from("job_templates")
          .select("id, title, description, work_hours, compensation, category")
          .eq("is_starter_job", true)
          .eq("is_active", true)
          .limit(5);

        if (jobsData) {
          // Filter out jobs that employee already has
          const existingTitles = tasksData?.map(t => t.title) || [];
          const filteredJobs = jobsData.filter(job => !existingTitles.includes(job.title));
          setAvailableJobs(filteredJobs);
        }
      }
      setLoading(false);
    };

    fetchData();
  }, [user]);

  const needsKYC = employee && employee.kyc_status !== "approved";

  // Calculate stats
  const completedTasks = tasks.filter(t => t.status === "completed" || t.status === "approved").length;
  const activeTasks = tasks.filter(t => t.status === "assigned" || t.status === "in_progress" || t.status === "pending_ident").length;

  if (loading) {
    return (
      <MitarbeiterLayout
        title="Mitarbeiter Dashboard"
        subtitle="Laden..."
      >
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </MitarbeiterLayout>
    );
  }

  return (
    <MitarbeiterLayout
      title="Mitarbeiter Dashboard"
      subtitle={`Willkommen zurück, ${employee?.first_name || ""} ${employee?.last_name || ""}. Hier ist ein Überblick über Ihre Aktivitäten.`}
    >
      {needsKYC ? (
        <div className="flex items-center justify-center min-h-[400px]">
          <Card className="max-w-md w-full border-amber-200 bg-amber-50">
            <CardContent className="pt-8 pb-6 text-center">
              <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="h-6 w-6 text-amber-600" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Verifizierung erforderlich
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                Bitte vervollständigen Sie Ihre KYC-Verifizierung, um auf Aufgaben zugreifen zu können.
              </p>
              <Button 
                onClick={() => navigate("/mitarbeiter/verifizierung")}
                className="bg-black hover:bg-black/90 text-white"
              >
                Jetzt verifizieren
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Verification Success Banner */}
          <div className="flex justify-end">
            <div className="flex items-center gap-2 px-4 py-2 bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-400 rounded-lg border border-green-300 shadow-lg shadow-green-500/20">
              <CheckCircle2 className="h-4 w-4" />
              <span className="font-medium text-sm">Verifizierung erfolgreich</span>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Completed Tasks */}
            <Card className="bg-background border-green-300">
              <CardContent className="p-3 sm:pt-6 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-muted flex items-center justify-center shrink-0">
                    <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm text-muted-foreground truncate">Abgeschlossen</p>
                    <p className="text-xl sm:text-2xl font-bold">{completedTasks}</p>
                    <p className="text-xs text-muted-foreground hidden sm:block">Gesamt</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Active Tasks */}
            <Card className="bg-background border-green-300">
              <CardContent className="p-3 sm:pt-6 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-green-100 dark:bg-green-950/30 flex items-center justify-center shrink-0">
                    <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm text-muted-foreground truncate">Aktiv</p>
                    <p className="text-xl sm:text-2xl font-bold">{activeTasks}</p>
                    <p className="text-xs text-muted-foreground hidden sm:block">In Bearbeitung</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Current Balance */}
            <Card className="bg-background border-green-300 border-t-4 border-t-green-500">
              <CardContent className="p-3 sm:pt-6 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-green-100 dark:bg-green-950/30 flex items-center justify-center shrink-0">
                    <Euro className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm text-foreground font-medium truncate">Guthaben</p>
                    <p className="text-lg sm:text-2xl font-bold text-green-600 dark:text-green-400">€{Math.max(0, employee?.balance || 0).toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground hidden sm:block">Verfügbar</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Total Earned */}
            <Card className="bg-background border-green-300">
              <CardContent className="p-3 sm:pt-6 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-muted flex items-center justify-center shrink-0">
                    <FileText className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm text-foreground font-medium truncate">Verdient</p>
                    <p className="text-lg sm:text-2xl font-bold text-green-600 dark:text-green-400">€{(employee?.earned || 0).toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground hidden sm:block">Gesamt</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* My Tasks Section */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 px-3 sm:px-6">
              <CardTitle className="text-base sm:text-lg font-semibold flex items-center gap-2">
                <Building2 className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="hidden sm:inline">Meine Aufträge</span>
                <span className="sm:hidden">Aufträge</span>
              </CardTitle>
              <Link to="/mitarbeiter/auftraege" className="text-xs sm:text-sm text-foreground font-medium hover:underline">
                Alle
              </Link>
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              {tasks.length > 0 ? (
                <div className="space-y-2 sm:space-y-3">
                  {tasks.slice(0, 5).map((task) => (
                    <div 
                      key={task.id} 
                      className="flex items-center justify-between p-2 sm:p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer gap-2"
                      onClick={() => navigate("/mitarbeiter/auftraege")}
                    >
                      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                        <ClipboardList className="h-4 w-4 text-muted-foreground shrink-0" />
                        <p className="font-medium text-xs sm:text-sm truncate">{task.title}</p>
                      </div>
                      <Badge 
                        variant="outline"
                        className={`shrink-0 text-xs ${
                          task.status === "completed" || task.status === "approved"
                            ? "bg-green-100 text-green-700 border-green-200"
                            : task.status === "in_progress"
                            ? "bg-blue-100 text-blue-700 border-blue-200"
                            : task.status === "pending_ident" || task.status === "assigned"
                            ? "bg-amber-100 text-amber-700 border-amber-200"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <span className="hidden sm:inline">
                          {task.status === "completed" || task.status === "approved"
                            ? "Abgeschlossen"
                            : task.status === "in_progress"
                            ? "In Bearbeitung"
                            : "Neu"}
                        </span>
                        <span className="sm:hidden">
                          {task.status === "completed" || task.status === "approved"
                            ? "✓"
                            : task.status === "in_progress"
                            ? "⏳"
                            : "Neu"}
                        </span>
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : availableJobs.length > 0 ? (
                <div className="space-y-2 sm:space-y-3">
                  <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">
                    Verfügbare Aufträge:
                  </p>
                  {availableJobs.slice(0, 3).map((job) => (
                    <div 
                      key={job.id} 
                      className="flex items-center justify-between p-2 sm:p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer gap-2"
                      onClick={() => navigate("/mitarbeiter/auftraege")}
                    >
                      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                        <ClipboardList className="h-4 w-4 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <p className="font-medium text-xs sm:text-sm truncate">{job.title}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            <span>{job.work_hours || 1}h</span>
                            {job.compensation && job.compensation > 0 && (
                              <span className="text-green-600">€{job.compensation.toFixed(0)}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <Badge className="bg-amber-500 text-gray-900 border-0 hover:bg-amber-500 font-semibold shrink-0 text-xs">
                        <span className="hidden sm:inline">Verfügbar</span>
                        <span className="sm:hidden">Neu</span>
                      </Badge>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    className="w-full mt-2 text-sm"
                    onClick={() => navigate("/mitarbeiter/auftraege")}
                  >
                    <span className="hidden sm:inline">Alle Aufträge anzeigen</span>
                    <span className="sm:hidden">Alle anzeigen</span>
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              ) : (
                <div className="text-center py-8 sm:py-12">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3 sm:mb-4">
                    <Building2 className="h-5 w-5 sm:h-6 sm:w-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground mb-3 sm:mb-4">Keine aktiven Aufträge.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("/mitarbeiter/auftraege")}
                  >
                    Zur Auftragsübersicht
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </MitarbeiterLayout>
  );
};

export default MitarbeiterDashboard;
