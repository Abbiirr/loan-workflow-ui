// src/features/workflow/utils/workflowVersioning.ts

import type {
  WorkflowVersion,
  WorkflowVersionHistory,
  VersionMetadata,
  VersionDiff,
  VersionChange,
} from "@features/workflow/types/workflowVersion.types";

/**
 * Calculate SHA-256 checksum of workflow data
 */
async function calculateChecksum(data: unknown): Promise<string> {
  const jsonString = JSON.stringify(data);
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(jsonString);
  const hashBuffer = await crypto.subtle.digest("SHA-256", dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Parse semantic version string
 */
function parseVersion(version: string): { major: number; minor: number; patch: number } {
  const parts = version.split(".").map(Number);
  return {
    major: parts[0] || 0,
    minor: parts[1] || 0,
    patch: parts[2] || 0,
  };
}

/**
 * Compare two semantic versions
 * Returns: -1 if v1 < v2, 0 if v1 === v2, 1 if v1 > v2
 */
function compareVersions(v1: string, v2: string): number {
  const ver1 = parseVersion(v1);
  const ver2 = parseVersion(v2);

  if (ver1.major !== ver2.major) {
    return ver1.major > ver2.major ? 1 : -1;
  }
  if (ver1.minor !== ver2.minor) {
    return ver1.minor > ver2.minor ? 1 : -1;
  }
  if (ver1.patch !== ver2.patch) {
    return ver1.patch > ver2.patch ? 1 : -1;
  }
  return 0;
}

/**
 * Increment version number
 */
export function incrementVersion(
  currentVersion: string,
  type: "major" | "minor" | "patch"
): string {
  const ver = parseVersion(currentVersion);

  switch (type) {
    case "major":
      return `${ver.major + 1}.0.0`;
    case "minor":
      return `${ver.major}.${ver.minor + 1}.0`;
    case "patch":
      return `${ver.major}.${ver.minor}.${ver.patch + 1}`;
  }
}

/**
 * Workflow Version Manager
 * Handles versioning, storage, and retrieval of workflow definitions
 */
export class WorkflowVersionManager {
  private storageKey: string;

  constructor(workflowId: string) {
    this.storageKey = `workflow_history_${workflowId}`;
  }

  /**
   * Get the complete version history from storage
   */
  private getHistory(): WorkflowVersionHistory | null {
    try {
      const data = localStorage.getItem(this.storageKey);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error("Failed to load version history:", error);
      return null;
    }
  }

  /**
   * Save version history to storage
   */
  private saveHistory(history: WorkflowVersionHistory): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(history));
    } catch (error) {
      console.error("Failed to save version history:", error);
    }
  }

  /**
   * Create a new version of the workflow
   */
  async createVersion(
    workflowData: unknown,
    options: {
      version?: string;
      author?: string;
      description?: string;
      tags?: string[];
      incrementType?: "major" | "minor" | "patch";
    } = {}
  ): Promise<WorkflowVersion> {
    const history = this.getHistory();
    const timestamp = new Date().toISOString();

    // Determine version number
    let version: string;
    if (options.version) {
      version = options.version;
    } else if (history && history.versions.length > 0) {
      const currentVersion = history.currentVersion;
      const incrementType = options.incrementType || "patch";
      version = incrementVersion(currentVersion, incrementType);
    } else {
      version = "1.0.0";
    }

    // Calculate checksum
    const checksum = await calculateChecksum(workflowData);

    // Create new version
    const newVersion: WorkflowVersion = {
      version,
      timestamp,
      author: options.author,
      description: options.description,
      workflowData,
      tags: options.tags,
      parentVersion: history?.currentVersion,
      checksum,
    };

    // Update history
    const updatedHistory: WorkflowVersionHistory = history
      ? {
          ...history,
          currentVersion: version,
          versions: [newVersion, ...history.versions],
        }
      : {
          workflowId: this.storageKey,
          currentVersion: version,
          versions: [newVersion],
        };

    this.saveHistory(updatedHistory);
    return newVersion;
  }

  /**
   * Get a specific version
   */
  getVersion(version: string): WorkflowVersion | null {
    const history = this.getHistory();
    if (!history) return null;

    return history.versions.find((v) => v.version === version) || null;
  }

  /**
   * Get the current version
   */
  getCurrentVersion(): WorkflowVersion | null {
    const history = this.getHistory();
    if (!history) return null;

    return this.getVersion(history.currentVersion);
  }

  /**
   * Get all version metadata (without full workflow data)
   */
  getAllVersions(): VersionMetadata[] {
    const history = this.getHistory();
    if (!history) return [];

    return history.versions.map((v) => ({
      version: v.version,
      timestamp: v.timestamp,
      author: v.author,
      description: v.description,
      tags: v.tags,
      isCurrent: v.version === history.currentVersion,
    }));
  }

  /**
   * Set a specific version as current
   */
  setCurrentVersion(version: string): boolean {
    const history = this.getHistory();
    if (!history) return false;

    const versionExists = history.versions.some((v) => v.version === version);
    if (!versionExists) return false;

    history.currentVersion = version;
    this.saveHistory(history);
    return true;
  }

  /**
   * Delete a version
   */
  deleteVersion(version: string): boolean {
    const history = this.getHistory();
    if (!history) return false;

    // Don't allow deleting the current version
    if (history.currentVersion === version) return false;

    const initialLength = history.versions.length;
    history.versions = history.versions.filter((v) => v.version !== version);

    if (history.versions.length < initialLength) {
      this.saveHistory(history);
      return true;
    }

    return false;
  }

  /**
   * Tag a version
   */
  tagVersion(version: string, tag: string): boolean {
    const history = this.getHistory();
    if (!history) return false;

    const versionObj = history.versions.find((v) => v.version === version);
    if (!versionObj) return false;

    versionObj.tags = versionObj.tags || [];
    if (!versionObj.tags.includes(tag)) {
      versionObj.tags.push(tag);
      this.saveHistory(history);
      return true;
    }

    return false;
  }

  /**
   * Remove a tag from a version
   */
  untagVersion(version: string, tag: string): boolean {
    const history = this.getHistory();
    if (!history) return false;

    const versionObj = history.versions.find((v) => v.version === version);
    if (!versionObj || !versionObj.tags) return false;

    const initialLength = versionObj.tags.length;
    versionObj.tags = versionObj.tags.filter((t) => t !== tag);

    if (versionObj.tags.length < initialLength) {
      this.saveHistory(history);
      return true;
    }

    return false;
  }

  /**
   * Get versions with a specific tag
   */
  getVersionsByTag(tag: string): WorkflowVersion[] {
    const history = this.getHistory();
    if (!history) return [];

    return history.versions.filter((v) => v.tags?.includes(tag));
  }

  /**
   * Verify checksum of a version
   */
  async verifyChecksum(version: string): Promise<boolean> {
    const versionObj = this.getVersion(version);
    if (!versionObj || !versionObj.checksum) return false;

    const calculatedChecksum = await calculateChecksum(versionObj.workflowData);
    return calculatedChecksum === versionObj.checksum;
  }

  /**
   * Compare two versions and get differences
   */
  compareVersions(version1: string, version2: string): VersionDiff | null {
    const v1 = this.getVersion(version1);
    const v2 = this.getVersion(version2);

    if (!v1 || !v2) return null;

    const changes = this.findDifferences(v1.workflowData, v2.workflowData, "");

    return {
      version1,
      version2,
      changes,
    };
  }

  /**
   * Recursively find differences between two objects
   */
  private findDifferences(
    obj1: unknown,
    obj2: unknown,
    path: string
  ): VersionChange[] {
    const changes: VersionChange[] = [];

    // Handle primitive types
    if (typeof obj1 !== "object" || typeof obj2 !== "object" || obj1 === null || obj2 === null) {
      if (obj1 !== obj2) {
        changes.push({
          path,
          type: "modified",
          oldValue: obj1,
          newValue: obj2,
        });
      }
      return changes;
    }

    // Handle objects
    const o1 = obj1 as Record<string, unknown>;
    const o2 = obj2 as Record<string, unknown>;

    const allKeys = new Set([...Object.keys(o1), ...Object.keys(o2)]);

    for (const key of allKeys) {
      const newPath = path ? `${path}.${key}` : key;

      if (!(key in o1)) {
        changes.push({
          path: newPath,
          type: "added",
          newValue: o2[key],
        });
      } else if (!(key in o2)) {
        changes.push({
          path: newPath,
          type: "removed",
          oldValue: o1[key],
        });
      } else {
        const nestedChanges = this.findDifferences(o1[key], o2[key], newPath);
        changes.push(...nestedChanges);
      }
    }

    return changes;
  }

  /**
   * Export version history to JSON
   */
  exportHistory(): string {
    const history = this.getHistory();
    return JSON.stringify(history, null, 2);
  }

  /**
   * Import version history from JSON
   */
  importHistory(jsonString: string): boolean {
    try {
      const history = JSON.parse(jsonString) as WorkflowVersionHistory;
      this.saveHistory(history);
      return true;
    } catch (error) {
      console.error("Failed to import version history:", error);
      return false;
    }
  }

  /**
   * Clear all version history
   */
  clearHistory(): void {
    localStorage.removeItem(this.storageKey);
  }
}

/**
 * Helper function to format version metadata for display
 */
export function formatVersionMetadata(version: VersionMetadata): string {
  const parts = [
    `Version ${version.version}`,
    version.isCurrent ? "(current)" : "",
    version.author ? `by ${version.author}` : "",
    new Date(version.timestamp).toLocaleString(),
  ];

  return parts.filter(Boolean).join(" ");
}

/**
 * Helper function to format version changes for display
 */
export function formatVersionChanges(diff: VersionDiff): string {
  const lines = [
    `Comparing ${diff.version1} → ${diff.version2}`,
    `${diff.changes.length} changes found:`,
    "",
  ];

  for (const change of diff.changes) {
    switch (change.type) {
      case "added":
        lines.push(`+ ${change.path}: ${JSON.stringify(change.newValue)}`);
        break;
      case "removed":
        lines.push(`- ${change.path}: ${JSON.stringify(change.oldValue)}`);
        break;
      case "modified":
        lines.push(
          `~ ${change.path}: ${JSON.stringify(change.oldValue)} → ${JSON.stringify(change.newValue)}`
        );
        break;
    }
  }

  return lines.join("\n");
}
