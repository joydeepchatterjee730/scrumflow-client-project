import { useMemo } from "react";
import { useProject } from "@/contexts/ProjectContext";
import {
  tasks as seedTasks,
  sprints as seedSprints,
  teamMembers as seedTeam,
  discussions as seedDiscussions,
  burndownData as seedBurndownStatic,
  velocityData as seedVelocityStatic,
} from "@/data/mock-data";

/**
 * Uses live ProjectContext data when present; otherwise falls back to bundled demo data
 * so role dashboards always render meaningful charts during first visit.
 */
export function useDashboardData() {
  const { tasks, sprints, teamMembers, discussions } = useProject();

  return useMemo(() => {
    const noUserData = tasks.length === 0 && sprints.length === 0;
    const noTeam = teamMembers.length === 0;

    return {
      tasks: noUserData ? seedTasks : tasks,
      sprints: noUserData ? seedSprints : sprints,
      teamMembers: noTeam ? seedTeam : teamMembers,
      discussions: discussions.length === 0 ? seedDiscussions : discussions,
      isDemoData: noUserData,
      isTeamDemo: noTeam && !noUserData,
      /** Pre-built chart series from mock-data when user data empty */
      seedBurndown: seedBurndownStatic,
      seedVelocity: seedVelocityStatic,
    };
  }, [tasks, sprints, teamMembers, discussions]);
}
