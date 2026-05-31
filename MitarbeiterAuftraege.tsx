import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Briefcase, RefreshCw, Search, CheckCircle, Clock, AlertTriangle, Play } from "lucide-react";
import MitarbeiterLayout from "@/components/mitarbeiter/MitarbeiterLayout";
import AvailableStandardJobs from "@/components/mitarbeiter/AvailableStandardJobs";
import TaskCard from "@/components/mitarbeiter/TaskCard";
import TaskDetailView from "@/components/mitarbeiter/TaskDetailView";
import TaskStepExecution from "@/components/mitarbeiter/TaskStepExecution";
import { toast } from "sonner";

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: string;
  work_hours: number | null;
  compensation: number | null;
  assigned_at: string;
  submitted_at: string | null;
  reviewed_at: string | null;
  admin_notes: string | null;
  ident_url: string | null;
  ident_code: string | null;
  ident_info: string | null;
  code: string | null;
  category: string | null;
  priority?: string | null;
  has_documents: boolean;
  has_video_chat: boolean;
  has_rating: boolean;
  demo_email: string | null;
  demo_password: string | null;
  work_steps?: unknown;
  required_attachments?: unknown;
  current_step?: number;
  flow_phase?: string;
  is_starter_job?: boolean;
}

type ViewMode = "list" | "detail" | "execution";

const MitarbeiterAuftraege = () => {
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [isKycApproved, setIsKycApproved] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("active");
  const queryClient = useQueryClient();

  // Get employee ID and KYC status from current user
  useEffect(() => {
    const fetchEmployeeData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: employee } = await supabase
          .from("employees")
          .select("id, kyc_status")
          .eq("user_id", user.id)
          .maybeSingle();
        
        if (employee) {
          setEmployeeId(employee.id);
          setIsKycApproved(employee.kyc_status === "approved");
        }
      }
    };
    fetchEmployeeData();
  }, []);

  // Fetch tasks for current employee
  const { data: tasks = [], isLoading, refetch } = useQuery({
    queryKey: ["employee-tasks", employeeId],
    queryFn: async () => {
      if (!employeeId) return [];
      
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("employee_id", employeeId)
        .order("assigned_at", { ascending: false });

      if (error) throw error;
      return data as Task[];
    },
    enabled: !!employeeId,
  });

  // Start task mutation
  const startTaskMutation = useMutation({
    mutationFn: async (taskId: string) => {
      const { error } = await supabase
        .from("tasks")
        .update({ status: "in_progress" })
        .eq("id", taskId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-tasks"] });
      toast.success("Auftrag gestartet");
    },
    onError: () => {
      toast.error("Fehler beim Starten des Auftrags");
    },
  });

  // Submit task mutation
  const submitTaskMutation = useMutation({
    mutationFn: async (taskId: string) => {
      const { error } = await supabase
        .from("tasks")
        .update({ 
          status: "submitted",
          submitted_at: new Date().toISOString(),
        })
        .eq("id", taskId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-tasks"] });
      toast.success("Auftrag eingereicht");
      setViewMode("list");
      setSelectedTask(null);
    },
    onError: () => {
      toast.error("Fehler beim Einreichen des Auftrags");
    },
  });

  // Separate tasks into: active (in progress), pending (unprocessed), and completed
  const { activeTasks, pendingTasks, completedTasks } = useMemo(() => {
    const active: Task[] = [];
    const pending: Task[] = [];
    const completed: Task[] = [];
    
    tasks.forEach((task) => {
      // Completed tasks: approved, completed, or rejected
      if (task.status === "approved" || task.status === "completed" || task.status === "rejected") {
        completed.push(task);
      } else if (
        task.status === "in_progress" || 
        task.status === "submitted" ||
        (task.current_step && task.current_step > 0) ||
        (task.flow_phase && task.flow_phase !== "steps")
      ) {
        // Tasks already being worked on
        active.push(task);
      } else {
        // Unprocessed tasks (pending_ident, assigned with no progress)
        pending.push(task);
      }
    });
    
    return { activeTasks: active, pendingTasks: pending, completedTasks: completed };
  }, [tasks]);

  // Filter tasks by search
  const filterBySearch = (taskList: Task[]) => {
    if (!searchQuery.trim()) return taskList;
    const query = searchQuery.toLowerCase();
    return taskList.filter(
      (task) =>
        task.title.toLowerCase().includes(query) ||
        task.description?.toLowerCase().includes(query) ||
        task.category?.toLowerCase().includes(query)
    );
  };

  const filteredActiveTasks = useMemo(() => filterBySearch(activeTasks), [activeTasks, searchQuery]);
  const filteredPendingTasks = useMemo(() => filterBySearch(pendingTasks), [pendingTasks, searchQuery]);

  const filteredCompletedTasks = useMemo(() => {
    if (!searchQuery.trim()) return completedTasks;
    const query = searchQuery.toLowerCase();
    return completedTasks.filter(
      (task) =>
        task.title.toLowerCase().includes(query) ||
        task.description?.toLowerCase().includes(query) ||
        task.category?.toLowerCase().includes(query)
    );
  }, [completedTasks, searchQuery]);

  const handleViewDetails = (task: Task) => {
    setSelectedTask(task);
    setViewMode("detail");
  };

  const handleStartTask = (task: Task) => {
    // Start the task and go directly to step execution
    setSelectedTask(task);
    startTaskMutation.mutate(task.id);
    setViewMode("execution");
  };

  const handleStartExecution = () => {
    setViewMode("execution");
  };

  const handleBackToList = () => {
    setViewMode("list");
    setSelectedTask(null);
  };

  const handleBackToDetail = () => {
    setViewMode("detail");
  };

  const handleCompleteExecution = () => {
    if (selectedTask) {
      submitTaskMutation.mutate(selectedTask.id);
    }
  };

  // Render based on view mode
  if (viewMode === "detail" && selectedTask) {
    return (
      <MitarbeiterLayout title="" subtitle="">
        <TaskDetailView
          task={selectedTask}
          onBack={handleBackToList}
          onStartTask={() => handleStartTask(selectedTask)}
          onStartExecution={handleStartExecution}
        />
      </MitarbeiterLayout>
    );
  }

  if (viewMode === "execution" && selectedTask && employeeId) {
    return (
      <MitarbeiterLayout title="" subtitle="">
        <TaskStepExecution
          task={selectedTask}
          employeeId={employeeId}
          onBack={handleBackToDetail}
          onComplete={handleCompleteExecution}
        />
      </MitarbeiterLayout>
    );
  }

  return (
    <MitarbeiterLayout
      title="Meine Aufträge"
      subtitle="Verwalten Sie Ihre aktuellen Aufträge und sehen Sie Ihren Fortschritt ein."
      onRefresh={() => refetch()}
    >
      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-transparent border-b w-full justify-start rounded-none h-auto p-0 mb-4 overflow-x-auto flex-nowrap">
          <TabsTrigger
            value="active"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-2 sm:px-4 pb-2 whitespace-nowrap text-xs sm:text-sm"
          >
            <Play className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2 text-foreground" />
            <span className="hidden sm:inline">Aktive Aufträge</span>
            <span className="sm:hidden">Aktiv</span>
            {activeTasks.length > 0 && (
              <Badge variant="secondary" className="ml-1 sm:ml-2 text-xs h-5">
                {activeTasks.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="pending"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-2 sm:px-4 pb-2 whitespace-nowrap text-xs sm:text-sm"
          >
            <AlertTriangle className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2 text-amber-500" />
            Ausstehend
            {pendingTasks.length > 0 && (
              <Badge variant="secondary" className="ml-1 sm:ml-2 text-xs h-5">
                {pendingTasks.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="completed"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-2 sm:px-4 pb-2 whitespace-nowrap text-xs sm:text-sm"
          >
            <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2 text-green-500" />
            <span className="hidden sm:inline">Abgeschlossen</span>
            <span className="sm:hidden">Fertig</span>
            {completedTasks.length > 0 && (
              <Badge variant="secondary" className="ml-1 sm:ml-2 text-xs h-5">
                {completedTasks.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Header with Search and Refresh */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-4 sm:mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Suchen..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button
            variant="outline"
            onClick={() => refetch()}
            className="gap-2 shrink-0"
          >
            <RefreshCw className="h-4 w-4" />
            <span className="hidden sm:inline">Aktualisieren</span>
          </Button>
        </div>

        {isLoading ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              Lädt Aufträge...
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Active Tasks Tab */}
            <TabsContent value="active" className="mt-0 space-y-6">
              {filteredActiveTasks.length === 0 && searchQuery && (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Search className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">Keine Ergebnisse</h3>
                    <p className="text-muted-foreground">
                      Keine aktiven Aufträge gefunden für "{searchQuery}"
                    </p>
                  </CardContent>
                </Card>
              )}

              {filteredActiveTasks.length === 0 && !searchQuery && (
                <Card>
                  <CardContent className="py-12 text-center">
                    <CheckCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">Keine aktiven Aufträge</h3>
                    <p className="text-muted-foreground">
                      Sie haben derzeit keine Aufträge in Bearbeitung.
                    </p>
                  </CardContent>
                </Card>
              )}

              {filteredActiveTasks.length > 0 && (
                <div className="space-y-3">
                  {filteredActiveTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onViewDetails={handleViewDetails}
                      onStart={() => handleStartTask(task)}
                    />
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Pending Tasks Tab */}
            <TabsContent value="pending" className="mt-0 space-y-6">
              {/* Available Standard Jobs */}
              {employeeId && (
                <AvailableStandardJobs employeeId={employeeId} isVerified={isKycApproved} />
              )}

              {filteredPendingTasks.length === 0 && !isKycApproved && (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Briefcase className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">Keine Aufträge vorhanden</h3>
                    <p className="text-muted-foreground">
                      Schließen Sie zuerst Ihre KYC-Verifizierung ab, um Standard-Jobs zu sehen.
                    </p>
                  </CardContent>
                </Card>
              )}

              {filteredPendingTasks.length === 0 && isKycApproved && searchQuery && (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Search className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">Keine Ergebnisse</h3>
                    <p className="text-muted-foreground">
                      Keine ausstehenden Aufträge gefunden für "{searchQuery}"
                    </p>
                  </CardContent>
                </Card>
              )}

              {filteredPendingTasks.length === 0 && isKycApproved && !searchQuery && (
                <Card>
                  <CardContent className="py-12 text-center">
                    <CheckCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">Keine ausstehenden Aufträge</h3>
                    <p className="text-muted-foreground">
                      Schauen Sie in den verfügbaren Jobs nach neuen Aufgaben.
                    </p>
                  </CardContent>
                </Card>
              )}

              {filteredPendingTasks.length > 0 && (
                <div className="space-y-3">
                  {filteredPendingTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onViewDetails={handleViewDetails}
                      onStart={() => handleStartTask(task)}
                    />
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Completed Tasks Tab */}
            <TabsContent value="completed" className="mt-0 space-y-6">
              {filteredCompletedTasks.length === 0 && searchQuery && (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Search className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">Keine Ergebnisse</h3>
                    <p className="text-muted-foreground">
                      Keine abgeschlossenen Aufträge gefunden für "{searchQuery}"
                    </p>
                  </CardContent>
                </Card>
              )}

              {filteredCompletedTasks.length === 0 && !searchQuery && (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Briefcase className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">Noch keine abgeschlossenen Aufträge</h3>
                    <p className="text-muted-foreground">
                      Hier werden Ihre abgeschlossenen Aufträge angezeigt.
                    </p>
                  </CardContent>
                </Card>
              )}

              {filteredCompletedTasks.length > 0 && (
                <div className="space-y-3">
                  {filteredCompletedTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onViewDetails={handleViewDetails}
                      onStart={() => handleStartTask(task)}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          </>
        )}
      </Tabs>
    </MitarbeiterLayout>
  );
};

export default MitarbeiterAuftraege;
