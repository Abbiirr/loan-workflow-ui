// src/features/workflow/types/workflowVersion.types.ts

export interface WorkflowVersion {
  version: string; // Semantic version (e.g., "1.0.0")
  timestamp: string; // ISO 8601 timestamp
  author?: string; // Who created this version
  description?: string; // Description of changes
  workflowData: unknown; // The actual workflow JSON
  tags?: string[]; // Optional tags (e.g., "production", "staging", "draft")
  parentVersion?: string; // Parent version for tracking lineage
  checksum?: string; // Hash of workflowData for integrity verification
}

export interface WorkflowVersionHistory {
  workflowId: string; // Unique identifier for the workflow
  currentVersion: string; // Currently active version
  versions: WorkflowVersion[]; // All versions, sorted by timestamp (newest first)
}

export interface VersionMetadata {
  version: string;
  timestamp: string;
  author?: string;
  description?: string;
  tags?: string[];
  isCurrent: boolean;
}

export interface VersionDiff {
  version1: string;
  version2: string;
  changes: VersionChange[];
}

export interface VersionChange {
  path: string;
  type: "added" | "removed" | "modified";
  oldValue?: unknown;
  newValue?: unknown;
}
