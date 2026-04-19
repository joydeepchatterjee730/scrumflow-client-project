/**
 * Architecture Visualization Component using Mermaid.js
 */
import React, { useEffect, useRef } from 'react';
import mermaid from 'mermaid';

interface ArchitectureData {
  mermaid: {
    graphTD: string[];
  };
  components: {
    frontend: string[];
    backend: string[];
    database: string[];
    infrastructure: string[];
  };
}

interface ArchitectureVisualizationProps {
  architecture: ArchitectureData;
  techStack: string[];
}

const ArchitectureVisualization: React.FC<ArchitectureVisualizationProps> = ({ architecture, techStack }) => {
  const mermaidRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (architecture && architecture.mermaid && mermaidRef.current) {
      // Initialize Mermaid
      mermaid.initialize({
        startOnLoad: true,
        theme: 'default',
        securityLevel: 'loose',
        fontFamily: 'monospace',
        fontSize: 16,
        flowchart: {
          useMaxWidth: true,
          htmlLabels: true,
          curve: 'basis'
        }
      });

      // Generate Mermaid diagram
      const diagram = `
        graph TD
          ${architecture.mermaid.graphTD.join('\n  ')}
        
        classDef frontend fill:#e1f5fe,stroke:#333,color:#333
        classDef backend fill:#f3e5f5,stroke:#333,color:#333
        classDef database fill:#e8f5e8,stroke:#333,color:#333
        classDef infrastructure fill:#fff3cd,stroke:#333,color:#333
      `;

      // Render the diagram
      mermaidRef.current.innerHTML = diagram;
      mermaid.run({
        querySelector: mermaidRef.current,
        suppressErrors: true
      });
    }
  }, [architecture]);

  return (
    <div className="space-y-6">
      {/* Mermaid Diagram */}
      <div className="border rounded-lg p-4 bg-white dark:bg-gray-800">
        <h3 className="text-lg font-semibold mb-4">Architecture Diagram</h3>
        <div 
          ref={mermaidRef} 
          className="overflow-auto border rounded p-4 bg-gray-50 dark:bg-gray-900"
          style={{ minHeight: '300px' }}
        />
      </div>

      {/* Components Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border rounded-lg p-4">
          <h4 className="font-semibold mb-2 text-blue-600">Frontend</h4>
          <ul className="space-y-1">
            {architecture.components.frontend.map((component, index) => (
              <li key={index} className="text-sm flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                {component}
              </li>
            ))}
          </ul>
        </div>

        <div className="border rounded-lg p-4">
          <h4 className="font-semibold mb-2 text-green-600">Backend</h4>
          <ul className="space-y-1">
            {architecture.components.backend.map((component, index) => (
              <li key={index} className="text-sm flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                {component}
              </li>
            ))}
          </ul>
        </div>

        <div className="border rounded-lg p-4">
          <h4 className="font-semibold mb-2 text-yellow-600">Database</h4>
          <ul className="space-y-1">
            {architecture.components.database.map((component, index) => (
              <li key={index} className="text-sm flex items-center gap-2">
                <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                {component}
              </li>
            ))}
          </ul>
        </div>

        <div className="border rounded-lg p-4">
          <h4 className="font-semibold mb-2 text-purple-600">Infrastructure</h4>
          <ul className="space-y-1">
            {architecture.components.infrastructure.map((component, index) => (
              <li key={index} className="text-sm flex items-center gap-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                {component}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Technology Stack */}
      <div className="border rounded-lg p-4">
        <h3 className="text-lg font-semibold mb-4">Technology Stack</h3>
        <div className="flex flex-wrap gap-2">
          {techStack.map((tech, index) => (
            <span 
              key={index}
              className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-full text-sm font-medium"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ArchitectureVisualization;
