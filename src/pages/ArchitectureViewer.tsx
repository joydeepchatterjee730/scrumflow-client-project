/**
 * Architecture Viewer Page - System Architecture Visualization
 */
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Package, 
  Network, 
  Server, 
  Database, 
  GitBranch,
  Layers,
  Box,
  ArrowRight,
  Eye,
  Download,
  RefreshCw
} from 'lucide-react';
import { Skeleton } from '@/components/ui/loading-skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';

interface ArchitectureDiagram {
  id: string;
  title: string;
  type: 'system' | 'dependency' | 'api_flow' | 'user_role';
  description: string;
  diagram: string;
  lastUpdated: string;
  interactive: boolean;
}

interface ArchitectureStats {
  totalDiagrams: number;
  totalServices: number;
  totalDatabases: number;
  totalApis: number;
  lastAnalyzed: string;
  complexity: 'low' | 'medium' | 'high';
}

const ArchitectureViewer: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [diagrams, setDiagrams] = useState<ArchitectureDiagram[]>([]);
  const [stats, setStats] = useState<ArchitectureStats | null>(null);
  const [selectedDiagram, setSelectedDiagram] = useState<ArchitectureDiagram | null>(null);

  useEffect(() => {
    // Simulate API call
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Mock data
        const mockDiagrams: ArchitectureDiagram[] = [
          {
            id: '1',
            title: 'System Architecture',
            type: 'system',
            description: 'Overall system architecture showing all major components and their interactions',
            diagram: 'graph TD\n  A[React Frontend] --> B[FastAPI Backend]\n  B --> C[MySQL Database]\n  B --> D[GitHub Sync Engine]\n  C --> E[Redis Cache]\n  D --> F[Webhook Handler]',
            lastUpdated: new Date(Date.now() - 1000 * 60 * 24).toISOString(),
            interactive: true
          },
          {
            id: '2',
            title: 'Dependency Map',
            type: 'dependency',
            description: 'Module dependencies and their relationships',
            diagram: 'graph LR\n  components --> services\n  services --> models\n  models --> database\n  database --> cache',
            lastUpdated: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
            interactive: true
          },
          {
            id: '3',
            title: 'API Flow',
            type: 'api_flow',
            description: 'Request flow through API endpoints',
            diagram: 'graph TB\n  Client --> API\n  API --> Service\n  Service --> Database\n  Database --> Response',
            lastUpdated: new Date(Date.now() - 1000 * 60 * 6).toISOString(),
            interactive: true
          },
          {
            id: '4',
            title: 'User Role Flow',
            type: 'user_role',
            description: 'Access control and role-based permissions',
            diagram: 'graph TD\n  Developer --> FullAccess\n  ScrumMaster --> ReadOnly\n  ProductOwner --> Summary',
            lastUpdated: new Date(Date.now() - 1000 * 60 * 48).toISOString(),
            interactive: false
          }
        ];

        const mockStats: ArchitectureStats = {
          totalDiagrams: 4,
          totalServices: 8,
          totalDatabases: 2,
          totalApis: 12,
          lastAnalyzed: new Date().toISOString(),
          complexity: 'medium'
        };

        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setDiagrams(mockDiagrams);
        setStats(mockStats);
      } catch (err) {
        setError('Failed to fetch architecture diagrams');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getDiagramIcon = (type: string) => {
    switch (type) {
      case 'system': return <Package className="h-4 w-4 text-blue-600" />;
      case 'dependency': return <Network className="h-4 w-4 text-green-600" />;
      case 'api_flow': return <ArrowRight className="h-4 w-4 text-orange-600" />;
      case 'user_role': return <Layers className="h-4 w-4 text-purple-600" />;
      default: return <Box className="h-4 w-4 text-gray-600" />;
    }
  };

  const handleDiagramSelect = (diagram: ArchitectureDiagram) => {
    setSelectedDiagram(diagram);
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  const renderDiagramPreview = (diagram: string) => {
    // Simple Mermaid diagram preview (in real implementation, you'd use mermaid library)
    return (
      <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-4 font-mono text-sm">
        <pre className="whitespace-pre-wrap text-gray-800 dark:text-gray-200">
          {diagram}
        </pre>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid gap-6">
          <Skeleton className="h-32" />
          <Skeleton className="h-64" />
          <Skeleton className="h-48" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <ErrorState
          title="Architecture Viewer Error"
          description="Unable to load architecture diagrams"
          onRetry={handleRefresh}
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Architecture Viewer</h1>
        <p className="text-gray-600 dark:text-gray-400">System architecture and dependency visualization</p>
      </div>

      {/* Architecture Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-blue-900 dark:text-blue-100">Total Diagrams</CardTitle>
              <Package className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{stats.totalDiagrams}</div>
              <p className="text-xs text-blue-600 dark:text-blue-400">All diagrams</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-green-900 dark:text-green-100">Services</CardTitle>
              <Server className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-900 dark:text-green-100">{stats.totalServices}</div>
              <p className="text-xs text-green-600 dark:text-green-400">Microservices</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border-purple-200 dark:border-purple-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-purple-900 dark:text-purple-100">Databases</CardTitle>
              <Database className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">{stats.totalDatabases}</div>
              <p className="text-xs text-purple-600 dark:text-purple-400">Data stores</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border-orange-200 dark:border-orange-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-orange-900 dark:text-orange-100">APIs</CardTitle>
              <GitBranch className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-900 dark:text-orange-100">{stats.totalApis}</div>
              <p className="text-xs text-orange-600 dark:text-orange-400">Endpoints</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Architecture Diagrams */}
      <div className="space-y-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Architecture Diagrams</h2>
        
        {diagrams.length === 0 ? (
          <EmptyState
            title="No Architecture Diagrams"
            description="Architecture diagrams will appear here once system analysis is complete"
            icon={<Package className="h-12 w-12 text-gray-400" />}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {diagrams.map((diagram) => (
              <Card 
                key={diagram.id} 
                className={`hover:shadow-lg transition-shadow duration-200 cursor-pointer ${
                  selectedDiagram?.id === diagram.id ? 'ring-2 ring-blue-500' : ''
                }`}
                onClick={() => handleDiagramSelect(diagram)}
              >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="flex items-center space-x-2">
                    {getDiagramIcon(diagram.type)}
                    <span className="text-lg font-semibold text-gray-900 dark:text-white">
                      {diagram.title}
                    </span>
                    {diagram.interactive && (
                      <Badge variant="outline" className="ml-2">
                        Interactive
                      </Badge>
                    )}
                  </CardTitle>
                  <div className="flex items-center space-x-2">
                    <Badge variant={diagram.interactive ? 'default' : 'secondary'}>
                      {diagram.type}
                    </Badge>
                    <Button size="sm" variant="outline">
                      <Eye className="h-4 w-4 mr-2" />
                      View
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    {diagram.description}
                  </p>
                  
                  {selectedDiagram?.id === diagram.id && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Diagram Preview</h3>
                        <Button size="sm" variant="outline">
                          <Download className="h-4 w-4 mr-2" />
                          Export
                        </Button>
                      </div>
                      {renderDiagramPreview(diagram.diagram)}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Refresh Button */}
      <div className="flex justify-center">
        <Button onClick={handleRefresh} variant="outline" size="lg">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh Architecture
        </Button>
      </div>
    </div>
  );
};

export default ArchitectureViewer;
