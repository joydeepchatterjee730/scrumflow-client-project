import { useAuth } from "@/contexts/AuthContext";
import Dashboard from "@/pages/Dashboard";
import Backlog from "@/pages/Backlog";
import Board from "@/pages/Board";

export default function RoleHome() {
  const { user } = useAuth();
  
  switch (user?.role) {
    case "scrum_master":
    case "admin":
      return <Dashboard />;
    case "product_owner":
      return <Backlog />;
    case "developer":
    case "freelancer":
      return <Board />;
    default:
      return <Dashboard />;
  }
}
