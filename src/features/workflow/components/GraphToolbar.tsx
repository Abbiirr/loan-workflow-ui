// src/features/workflow/components/GraphToolbar.tsx
import React from "react";
import { Download, Image } from "lucide-react";
import "./GraphToolbar.css";

type GraphToolbarProps = {
  onExport?: () => void;
  onExportPng?: () => void;
  right?: React.ReactNode;
};

const GraphToolbar: React.FC<GraphToolbarProps> = ({ onExport, onExportPng, right }) => {
  return (
    <div className="graph-toolbar">
      {onExport && (
        <button onClick={onExport} className="gt-btn" title="Export as JSON">
          <Download size={14} />
          Export JSON
        </button>
      )}
      {onExportPng && (
        <button onClick={onExportPng} className="gt-btn" title="Export as PNG">
          <Image size={14} />
          Export PNG
        </button>
      )}
      {right}
    </div>
  );
};

export default GraphToolbar;
