import { AppShell } from "@/components/shell/AppShell";
import { CloudSyncProvider } from "@/store/CloudSyncContext";
import { PlannerProvider } from "@/store/PlannerContext";

export default function PlannerAppPage() {
  return (
    <PlannerProvider>
      <CloudSyncProvider>
        <AppShell />
      </CloudSyncProvider>
    </PlannerProvider>
  );
}
