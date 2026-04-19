import { useAuth } from "@/contexts/AuthContext";
import ProductOwnerDashboard from "@/pages/dashboards/ProductOwnerDashboard";
import ScrumMasterDashboard from "@/pages/dashboards/ScrumMasterDashboard";
import DeveloperDashboard from "@/pages/dashboards/DeveloperDashboard";

/**
 * Role-based home route (`/`): dedicated dashboards per Phase 2 spec.
 */
export default function RoleHome() {
  const { user } = useAuth();

  switch (user?.role) {
    case "product_owner":
      return <ProductOwnerDashboard />;
    case "scrum_master":
    case "admin":
      return <ScrumMasterDashboard />;
    case "developer":
    case "freelancer":
      return <DeveloperDashboard />;
    default:
      return <ScrumMasterDashboard />;
  }
}
