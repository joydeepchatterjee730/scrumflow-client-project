/**
 * Mobile Sidebar Component
 */
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { X, Menu } from 'lucide-react';
import { sidebarItems } from './Sidebar';

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const MobileSidebar: React.FC<MobileSidebarProps> = ({ isOpen, onClose }) => {
  const location = useLocation();

  const renderItem = (item: any, level: number = 0) => {
    const isActive = location.pathname === item.href;

    return (
      <Link
        to={item.href}
        key={item.title}
        onClick={onClose}
        className={cn(
          "flex items-center justify-between w-full px-3 py-2 rounded-lg transition-all duration-200 group",
          "hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 dark:hover:from-blue-950 dark:hover:to-purple-950",
          isActive && "bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900",
          level === 0 && "font-medium"
        )}
      >
        <div className="flex items-center gap-3">
          <div className={cn(
            "p-1.5 rounded-md transition-all duration-200",
            isActive 
              ? "bg-gradient-to-r from-blue-500 to-purple-500 text-white" 
              : "text-gray-500 group-hover:text-gray-700 dark:text-gray-400 dark:group-hover:text-gray-200"
          )}>
            {item.icon}
          </div>
          <span className={cn(
            "transition-all duration-200",
            isActive 
              ? "text-gray-900 dark:text-white font-semibold" 
              : "text-gray-700 dark:text-gray-300"
          )}>
            {item.title}
          </span>
        </div>
        
        {item.badge && (
          <Badge variant={item.badgeVariant} className="text-xs px-2 py-0.5">
            {item.badge}
          </Badge>
        )}
      </Link>
    );
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Mobile sidebar */}
      <div className={cn(
        "fixed top-0 left-0 h-full w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 z-50 transform transition-transform duration-300 ease-in-out lg:hidden",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        {/* Mobile header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Menu className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                ScrumFlow
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Engineering Intelligence
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="p-2"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Mobile navigation */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {sidebarItems.map((item) => renderItem(item))}
        </nav>

        {/* Mobile footer */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Live Status
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-600 dark:text-gray-400">
                GitHub Connected
              </span>
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export { MobileSidebar };
