"""
Simple HTTP Mock Server for ScrumFlow Demo
"""
from http.server import HTTPServer, BaseHTTPRequestHandler
import json
from datetime import datetime
import urllib.parse

class MockAPIHandler(BaseHTTPRequestHandler):
    
    def do_OPTIONS(self):
        """Handle CORS preflight requests"""
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.end_headers()
    
    def do_GET(self):
        """Handle GET requests"""
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        
        path = self.path
        response_data = {}
        
        if path == '/':
            response_data = {"message": "ScrumFlow Mock API", "version": "1.0.0"}
        elif path == '/health':
            response_data = {"status": "healthy"}
        elif path == '/api/users/me':
            response_data = {
                "id": 1,
                "email": "demo@example.com",
                "full_name": "Demo User",
                "role": "developer"
            }
        elif path == '/api/projects/':
            response_data = [
                {
                    "id": 1,
                    "name": "ScrumFlow Platform",
                    "description": "Premium SaaS Agile Project Management Platform",
                    "created_by": 1,
                    "members": [{
                        "id": 1,
                        "email": "demo@example.com",
                        "full_name": "Demo User",
                        "role": "developer"
                    }]
                }
            ]
        elif path.startswith('/api/workspace/'):
            response_data = self.get_workspace_data()
        elif path.startswith('/api/ai-insights/'):
            response_data = self.get_ai_insights()
        elif path == '/api/github-test/connection':
            response_data = {
                "status": "connected",
                "repository": "scrumflow-premium",
                "last_sync": datetime.utcnow().isoformat()
            }
        else:
            self.send_response(404)
            self.end_headers()
            self.wfile.write(json.dumps({"error": "Not found"}).encode())
            return
        
        self.wfile.write(json.dumps(response_data, indent=2).encode())
    
    def do_POST(self):
        """Handle POST requests"""
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        
        path = self.path
        response_data = {}
        
        if path == '/api/auth/signup':
            response_data = {
                "access_token": "mock_token_12345",
                "refresh_token": "mock_refresh_token_12345",
                "token_type": "bearer",
                "user": {
                    "id": 1,
                    "email": "demo@example.com",
                    "full_name": "Demo User",
                    "role": "developer"
                }
            }
        elif path == '/api/auth/login':
            response_data = {
                "access_token": "mock_token_12345",
                "refresh_token": "mock_refresh_token_12345",
                "token_type": "bearer",
                "user": {
                    "id": 1,
                    "email": "demo@example.com",
                    "full_name": "Demo User",
                    "role": "developer"
                }
            }
        elif path == '/api/users/unregister-all':
            response_data = {
                "message": "All emails have been successfully unregistered",
                "count": 0,
                "timestamp": datetime.utcnow().isoformat()
            }
        else:
            self.send_response(404)
            self.end_headers()
            self.wfile.write(json.dumps({"error": "Not found"}).encode())
            return
        
        self.wfile.write(json.dumps(response_data, indent=2).encode())
    
    def do_DELETE(self):
        """Handle DELETE requests"""
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        
        path = self.path
        response_data = {}
        
        if path == '/api/users/unregister-all':
            response_data = {
                "message": "All emails have been successfully unregistered",
                "count": 0,
                "timestamp": datetime.utcnow().isoformat()
            }
        elif path.startswith('/api/users/unregister/'):
            # Extract email from path
            email = path.split('/')[-1]
            response_data = {
                "message": f"Email {email} has been successfully unregistered",
                "email": email,
                "timestamp": datetime.utcnow().isoformat()
            }
        else:
            self.send_response(404)
            self.end_headers()
            self.wfile.write(json.dumps({"error": "Not found"}).encode())
            return
        
        self.wfile.write(json.dumps(response_data, indent=2).encode())
    
    def get_workspace_data(self):
        """Return mock workspace data"""
        return {
            "project": {
                "id": 1,
                "name": "ScrumFlow Platform",
                "description": "Premium SaaS Agile Project Management Platform with Live Engineering Workspace"
            },
            "repository": {
                "name": "scrumflow-premium",
                "owner": "demo-user",
                "branch": "main",
                "last_sync": datetime.utcnow().isoformat(),
                "default_branch": "main",
                "language": "TypeScript",
                "stars": 42,
                "forks": 8
            },
            "kpi_metrics": {
                "total_commits_week": 127,
                "active_contributors": 5,
                "files_changed": 34,
                "sprint_completion": 78,
                "open_tasks": 12,
                "velocity_score": 85,
                "risk_level": "low",
                "code_health_score": 92
            },
            "recent_commits": [
                {
                    "id": 1,
                    "commit_hash": "abc123",
                    "author_name": "John Doe",
                    "author_email": "john@example.com",
                    "message": "Add premium dashboard components",
                    "commit_timestamp": datetime.utcnow().isoformat(),
                    "additions": 245,
                    "deletions": 89,
                    "changed_files": 12,
                    "branch": "main"
                },
                {
                    "id": 2,
                    "commit_hash": "def456",
                    "author_name": "Jane Smith",
                    "author_email": "jane@example.com",
                    "message": "Implement real-time WebSocket updates",
                    "commit_timestamp": datetime.utcnow().isoformat(),
                    "additions": 156,
                    "deletions": 34,
                    "changed_files": 8,
                    "branch": "main"
                }
            ],
            "commit_analytics": {
                "daily_commits": [
                    {"date": "2024-04-12", "commits": 15},
                    {"date": "2024-04-13", "commits": 23},
                    {"date": "2024-04-14", "commits": 18},
                    {"date": "2024-04-15", "commits": 31},
                    {"date": "2024-04-16", "commits": 27},
                    {"date": "2024-04-17", "commits": 19},
                    {"date": "2024-04-18", "commits": 22}
                ],
                "weekly_activity": [
                    {"week": "Week 1", "contributors": 3, "commits": 45},
                    {"week": "Week 2", "contributors": 4, "commits": 67},
                    {"week": "Week 3", "contributors": 5, "commits": 89},
                    {"week": "Week 4", "contributors": 5, "commits": 127}
                ],
                "module_progress": [
                    {"module": "Frontend", "completion": 85},
                    {"module": "Backend", "completion": 92},
                    {"module": "Database", "completion": 78},
                    {"module": "Integration", "completion": 71}
                ],
                "commit_heatmap": [
                    {"day": "Mon", "hour": 9, "intensity": 3},
                    {"day": "Mon", "hour": 14, "intensity": 5},
                    {"day": "Tue", "hour": 10, "intensity": 2},
                    {"day": "Tue", "hour": 16, "intensity": 4}
                ],
                "sprint_velocity": [
                    {"sprint": "Sprint 1", "velocity": 45, "target": 50},
                    {"sprint": "Sprint 2", "velocity": 67, "target": 60},
                    {"sprint": "Sprint 3", "velocity": 89, "target": 80},
                    {"sprint": "Sprint 4", "velocity": 127, "target": 100}
                ]
            },
            "codebase_structure": {
                "frontend": [
                    {"name": "pages", "type": "folder", "changed": True},
                    {"name": "components", "type": "folder", "changed": True},
                    {"name": "hooks", "type": "folder", "changed": False},
                    {"name": "utils", "type": "folder", "changed": False}
                ],
                "backend": [
                    {"name": "routes", "type": "folder", "changed": True},
                    {"name": "services", "type": "folder", "changed": True},
                    {"name": "models", "type": "folder", "changed": False}
                ],
                "database": [
                    {"name": "migrations", "type": "folder", "changed": False},
                    {"name": "seeds", "type": "folder", "changed": False}
                ]
            },
            "architecture_diagrams": {
                "system_architecture": "graph TD\n  A[React Frontend] --> B[FastAPI Backend]\n  B --> C[MySQL Database]\n  B --> D[GitHub Sync Engine]",
                "dependency_map": "graph LR\n  components --> services\n  services --> models\n  models --> database",
                "api_flow": "graph TB\n  Client --> API\n  API --> Service\n  Service --> Database",
                "user_role_flow": "graph TD\n  Developer --> FullAccess\n  ScrumMaster --> ReadOnly\n  ProductOwner --> Summary"
            },
            "tech_stack": {
                "frontend": ["React", "TypeScript", "Tailwind CSS", "Vite"],
                "backend": ["FastAPI", "SQLAlchemy", "Pydantic"],
                "database": ["MySQL"],
                "other": ["GitHub Webhooks", "WebSockets", "JWT"]
            },
            "changed_files": [
                {
                    "filename": "src/pages/Workspace.tsx",
                    "author": "John Doe",
                    "timestamp": datetime.utcnow().isoformat(),
                    "type": "modified",
                    "size": 2456
                },
                {
                    "filename": "src/components/Dashboard.tsx",
                    "author": "Jane Smith",
                    "timestamp": datetime.utcnow().isoformat(),
                    "type": "added",
                    "size": 1234
                }
            ],
            "ui_previews": [
                {
                    "component": "Dashboard",
                    "preview_url": "/api/previews/dashboard",
                    "last_updated": datetime.utcnow().isoformat()
                }
            ],
            "notifications": [
                {
                    "id": 1,
                    "type": "push",
                    "message": "New push detected in main branch",
                    "timestamp": datetime.utcnow().isoformat(),
                    "read": False
                },
                {
                    "id": 2,
                    "type": "contributor",
                    "message": "New contributor joined the project",
                    "timestamp": datetime.utcnow().isoformat(),
                    "read": False
                }
            ],
            "user_role": "developer"
        }
    
    def get_ai_insights(self):
        """Return mock AI insights data"""
        return {
            "insights": [
                {
                    "id": 1,
                    "type": "weekly_summary",
                    "title": "Weekly Development Summary",
                    "description": "This week saw significant progress with 47 commits across 8 modules. Frontend development led with 65% of changes.",
                    "confidence": 92,
                    "priority": "high",
                    "data": {
                        "commits": 47,
                        "modules_changed": 8,
                        "contributors": 5,
                        "frontend_changes": 65,
                        "backend_changes": 35
                    },
                    "timestamp": datetime.utcnow().isoformat(),
                    "actionable": False
                },
                {
                    "id": 2,
                    "type": "risk_analysis",
                    "title": "Module Risk Analysis",
                    "description": "Authentication module shows increased complexity. Consider refactoring before next sprint.",
                    "confidence": 78,
                    "priority": "high",
                    "data": {
                        "at_risk_modules": ["Authentication", "Payment Processing"],
                        "risk_factors": ["High complexity", "Low test coverage", "Frequent changes"],
                        "recommended_action": "Refactor and add comprehensive tests"
                    },
                    "timestamp": datetime.utcnow().isoformat(),
                    "actionable": True
                },
                {
                    "id": 3,
                    "type": "sprint_prediction",
                    "title": "Sprint Completion Prediction",
                    "description": "Current sprint is 78% complete with 3 days remaining. On track to finish on time.",
                    "confidence": 85,
                    "priority": "medium",
                    "data": {
                        "completion_percentage": 78,
                        "days_remaining": 3,
                        "tasks_completed": 18,
                        "tasks_remaining": 5,
                        "predicted_completion": "On time"
                    },
                    "timestamp": datetime.utcnow().isoformat(),
                    "actionable": True
                },
                {
                    "id": 4,
                    "type": "workload_balance",
                    "title": "Team Workload Analysis",
                    "description": "John Doe has 40% more tasks than team average. Consider redistributing workload.",
                    "confidence": 88,
                    "priority": "medium",
                    "data": {
                        "team_average_tasks": 8,
                        "overloaded_members": ["John Doe"],
                        "underloaded_members": ["Jane Smith"],
                        "recommended_redistribution": ["Move 2 tasks from John Doe to Jane Smith"]
                    },
                    "timestamp": datetime.utcnow().isoformat(),
                    "actionable": True
                },
                {
                    "id": 5,
                    "type": "priority_suggestions",
                    "title": "Next Sprint Priorities",
                    "description": "Focus on API performance optimization and user experience improvements based on recent feedback.",
                    "confidence": 81,
                    "priority": "high",
                    "data": {
                        "suggested_priorities": [
                            "API Performance Optimization",
                            "Mobile Responsiveness",
                            "User Experience Improvements",
                            "Security Enhancements"
                        ],
                        "reasoning": "Based on user feedback and code analysis"
                    },
                    "timestamp": datetime.utcnow().isoformat(),
                    "actionable": True
                },
                {
                    "id": 6,
                    "type": "code_health",
                    "title": "Code Health Assessment",
                    "description": "Overall code health is good (92/100) but test coverage needs improvement in backend modules.",
                    "confidence": 90,
                    "priority": "low",
                    "data": {
                        "health_score": 92,
                        "test_coverage": 78,
                        "code_duplication": 12,
                        "technical_debt": "Low",
                        "recommendations": ["Increase test coverage", "Add integration tests"]
                    },
                    "timestamp": datetime.utcnow().isoformat(),
                    "actionable": True
                }
            ],
            "summary": {
                "total_insights": 6,
                "high_priority": 3,
                "medium_priority": 2,
                "low_priority": 1,
                "confidence_score": 86,
                "generated_at": datetime.utcnow().isoformat()
            },
            "weekly_summary": {
                "changes_this_week": 47,
                "modules_at_risk": ["Authentication", "Payment Processing"],
                "sprint_delayed": False,
                "team_workload_imbalance": True,
                "suggested_priorities": [
                    "API Performance Optimization",
                    "Mobile Responsiveness",
                    "User Experience Improvements",
                    "Security Enhancements"
                ],
                "most_active_developer": "John Doe",
                "unmaintained_modules": ["Documentation", "Legacy Components"],
                "code_complexity_warning": True
            }
        }

def run_server():
    """Run the mock API server"""
    server_address = ('', 8000)
    httpd = HTTPServer(server_address, MockAPIHandler)
    print("ScrumFlow Mock API Server running on http://localhost:8000")
    print("Press Ctrl+C to stop the server")
    httpd.serve_forever()

if __name__ == "__main__":
    run_server()
