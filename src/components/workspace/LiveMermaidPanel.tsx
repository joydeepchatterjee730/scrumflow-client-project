import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

interface LiveMermaidPanelProps {
  chart: string;
  className?: string;
}

/**
 * Renders a Mermaid diagram string. Loads mermaid via dynamic import (code-split).
 */
export function LiveMermaidPanel({ chart, className }: LiveMermaidPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const baseId = useId().replace(/:/g, "");

  useEffect(() => {
    let cancelled = false;

    const render = async () => {
      if (!containerRef.current) return;
      try {
        const { default: mermaid } = await import("mermaid");
        const dark = document.documentElement.classList.contains("dark");
        mermaid.initialize({
          startOnLoad: false,
          theme: dark ? "dark" : "default",
          securityLevel: "loose",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          flowchart: { useMaxWidth: true, htmlLabels: true },
        });

        const id = `mm-${baseId}-${chart.length}-${chart.slice(0, 12).replace(/\W/g, "")}`;
        const { svg } = await mermaid.render(id, chart);
        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML = svg;
        }
      } catch (err) {
        console.error("Mermaid render failed", err);
        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML =
            "<p class=\"p-4 text-center text-sm text-destructive\">Could not render diagram.</p>";
        }
      }
    };

    render();

    const obs = new MutationObserver(() => {
      void render();
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      cancelled = true;
      obs.disconnect();
    };
  }, [chart, baseId]);

  return <div ref={containerRef} className={cn("flex min-h-[220px] w-full justify-center overflow-auto p-2", className)} />;
}
