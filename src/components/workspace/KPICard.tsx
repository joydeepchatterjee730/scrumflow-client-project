/**
 * KPI Card Component - Reusable metric card
 */
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle: string;
  icon: LucideIcon;
  trend?: 'up' | 'down' | 'neutral';
  badge?: string;
  badgeVariant?: 'default' | 'secondary' | 'destructive' | 'outline';
  className?: string;
  gradient?: 'blue' | 'purple' | 'green' | 'orange' | 'red';
}

const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  badge,
  badgeVariant = 'secondary',
  className,
  gradient = 'blue'
}) => {
  const gradientClasses = {
    blue: 'from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200/50 dark:border-blue-700/50',
    purple: 'from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 border-purple-200/50 dark:border-purple-700/50',
    green: 'from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-green-200/50 dark:border-green-700/50',
    orange: 'from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 border-orange-200/50 dark:border-orange-700/50',
    red: 'from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 border-red-200/50 dark:border-red-700/50'
  };

  const iconColors = {
    blue: 'bg-blue-500/20 text-blue-600 dark:text-blue-400',
    purple: 'bg-purple-500/20 text-purple-600 dark:text-purple-400',
    green: 'bg-green-500/20 text-green-600 dark:text-green-400',
    orange: 'bg-orange-500/20 text-orange-600 dark:text-orange-400',
    red: 'bg-red-500/20 text-red-600 dark:text-red-400'
  };

  return (
    <Card className={cn(
      'bg-gradient-to-br',
      gradientClasses[gradient],
      className
    )}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className={cn(
            'p-2 rounded-lg',
            iconColors[gradient]
          )}>
            <Icon className="h-6 w-6" />
          </div>
          <div className="flex items-center gap-2">
            {trend && (
              <div className={`w-4 h-4 rounded-full ${
                trend === 'up' ? 'bg-green-500' : 
                trend === 'down' ? 'bg-red-500' : 'bg-gray-400'
              }`}></div>
            )}
            {badge && (
              <Badge variant={badgeVariant} className="text-xs">
                {badge}
              </Badge>
            )}
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {value}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">{subtitle}</p>
        </div>
      </CardContent>
    </Card>
  );
};

export { KPICard };
