/**
 * Metrics Visualization Component using Recharts
 */
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, AreaChart, Area
} from 'recharts';
import { TrendingUp, Activity, Clock, Users } from 'lucide-react';

interface Metric {
  metric_type: string;
  metric_value: number;
  recorded_at: string;
  data?: any;
}

interface MetricsVisualizationProps {
  metrics: Metric[];
}

const MetricsVisualization: React.FC<MetricsVisualizationProps> = ({ metrics }) => {
  // Group metrics by type
  const groupedMetrics = metrics.reduce((acc, metric) => {
    if (!acc[metric.metric_type]) {
      acc[metric.metric_type] = [];
    }
    acc[metric.metric_type].push(metric);
    return acc;
  }, {} as Record<string, Metric[]>);

  // Prepare data for charts
  const commitFrequencyData = groupedMetrics['commit_frequency']?.map(m => ({
    date: new Date(m.recorded_at).toLocaleDateString(),
    commits: m.metric_value
  })) || [];

  const contributorData = groupedMetrics['total_contributors']?.map(m => ({
    date: new Date(m.recorded_at).toLocaleDateString(),
    contributors: m.metric_value
  })) || [];

  const velocityData = groupedMetrics['sprint_velocity']?.map(m => ({
    sprint: `Sprint ${groupedMetrics['sprint_velocity']?.indexOf(m) + 1}`,
    velocity: m.metric_value
  })) || [];

  const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7c7c'];

  return (
    <div className="space-y-6">
      {/* Commit Frequency */}
      {commitFrequencyData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Commit Frequency
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={commitFrequencyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Area 
                    type="monotone" 
                    dataKey="commits" 
                    stroke="#8884d8" 
                    fill="#8884d8" 
                    fillOpacity={0.3}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Contributors */}
      {contributorData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Team Contributors
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={contributorData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line 
                    type="monotone" 
                    dataKey="contributors" 
                    stroke="#82ca9d" 
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sprint Velocity */}
      {velocityData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Sprint Velocity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={velocityData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="sprint" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="velocity" fill="#ffc658" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.entries(groupedMetrics).map(([type, metrics]) => {
          const latestMetric = metrics[metrics.length - 1];
          if (!latestMetric) return null;

          return (
            <Card key={type}>
              <CardContent className="text-center">
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {latestMetric.metric_value}
                </div>
                <div className="text-sm text-gray-500 capitalize">
                  {type.replace(/_/g, ' ')}
                </div>
                <div className="text-xs text-gray-400">
                  {new Date(latestMetric.recorded_at).toLocaleDateString()}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Time-based Metrics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Project Timeline
          </CardTitle>
        </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {metrics.slice(0, 10).map((metric, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded">
                  <div>
                    <div className="font-medium capitalize">
                      {metric.metric_type.replace(/_/g, ' ')}
                    </div>
                    <div className="text-sm text-gray-500">
                      {new Date(metric.recorded_at).toLocaleString()}
                    </div>
                  </div>
                  <div className="text-lg font-bold text-blue-600">
                    {metric.metric_value}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
    </div>
  );
};

export default MetricsVisualization;
