// src/features/workflow/components/WorkflowGraph.tsx
import React, { useState, useCallback, useMemo, useRef } from "react";
import ReactFlow, {
  Controls,
  Background,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  ConnectionMode,
  Panel,
  useReactFlow,
} from "reactflow";
import type { Node, Edge, Connection } from "reactflow";
import "reactflow/dist/style.css";
import StateNode from "./StateNode";
import DetailPanel from "./DetailPanel";
import GraphToolbar from "./GraphToolbar";
import { exportGraphToJson, exportGraphToPng } from "@features/workflow/utils/graphExport";

const nodeTypes = {
  stateNode: StateNode,
};

interface WorkflowGraphProps {
  nodes: Node[];
  edges: Edge[];
  onNodeFormView?: (nodeId: string) => void;
}

const WorkflowGraph: React.FC<WorkflowGraphProps> = ({
  nodes: initialNodes,
  edges: initialEdges,
  onNodeFormView,
}) => {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<Edge | null>(null);
  const reactFlowRef = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback((_e: React.MouseEvent, node: Node) => {
    setSelectedNode(node);
    setSelectedEdge(null);
  }, []);

  const onEdgeClick = useCallback((_e: React.MouseEvent, edge: Edge) => {
    setSelectedEdge(edge);
    setSelectedNode(null);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
    setSelectedEdge(null);
  }, []);

  const exportData = useMemo(
    () => ({
      nodes: nodes.map((n) => ({
        id: n.id,
        position: n.position,
        data: n.data,
      })),
      edges: edges.map((e) => ({
        source: e.source,
        target: e.target,
        label: typeof e.label === "string" ? e.label : undefined,
        data: e.data,
      })),
    }),
    [nodes, edges]
  );

  const exportGraph = () => exportGraphToJson(exportData);

  const exportGraphAsPng = useCallback(async () => {
    if (reactFlowRef.current) {
      const reactFlowElement = reactFlowRef.current.querySelector(
        ".react-flow"
      ) as HTMLElement;
      if (reactFlowElement) {
        try {
          await exportGraphToPng(reactFlowElement);
        } catch (error) {
          console.error("Failed to export PNG:", error);
          alert("Failed to export graph as PNG. Please try again.");
        }
      }
    }
  }, []);

  return (
    <div ref={reactFlowRef} style={{ width: "100%", height: "100%", position: "relative" }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        connectionMode={ConnectionMode.Loose}
        fitView
      >
        <Background gap={12} size={1} />
        <Controls />
        <MiniMap
          style={{
            height: 100,
            width: 120,
          }}
          zoomable
          pannable
        />

        <Panel position="top-left">
          <GraphToolbar onExport={exportGraph} onExportPng={exportGraphAsPng} />
        </Panel>
      </ReactFlow>

      <DetailPanel
        selectedNode={selectedNode}
        selectedEdge={selectedEdge}
        onClose={() => {
          setSelectedNode(null);
          setSelectedEdge(null);
        }}
        onViewForm={onNodeFormView}
      />
    </div>
  );
};

export default WorkflowGraph;
