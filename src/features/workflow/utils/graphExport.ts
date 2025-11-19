// src/features/workflow/utils/graphExport.ts
import { downloadBlob } from "@shared/utils/download";
import { toPng } from "html-to-image";

export type GraphExportData = {
  nodes: Array<{ id: string; position: { x: number; y: number }; data: unknown }>;
  edges: Array<{ source: string; target: string; label?: string; data?: unknown }>;
};

export function exportGraphToJson(data: GraphExportData, filename = "workflow-graph.json") {
  downloadBlob(JSON.stringify(data, null, 2), filename, "application/json");
}

export async function exportGraphToPng(
  element: HTMLElement,
  filename = "workflow-graph.png"
): Promise<void> {
  try {
    const dataUrl = await toPng(element, {
      backgroundColor: "#ffffff",
      pixelRatio: 2, // Higher quality
      filter: (node) => {
        // Filter out unwanted elements like controls, minimap
        if (node.classList) {
          return (
            !node.classList.contains("react-flow__controls") &&
            !node.classList.contains("react-flow__minimap") &&
            !node.classList.contains("react-flow__panel") &&
            !node.classList.contains("graph-toolbar")
          );
        }
        return true;
      },
    });

    // Convert data URL to blob and download
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    downloadBlob(blob, filename, "image/png");
  } catch (error) {
    console.error("Failed to export graph as PNG:", error);
    throw new Error("Failed to export graph as PNG");
  }
}
