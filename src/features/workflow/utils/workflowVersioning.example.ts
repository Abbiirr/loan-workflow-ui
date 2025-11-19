// src/features/workflow/utils/workflowVersioning.example.ts
// This file demonstrates how to use the workflow versioning system

import {
  WorkflowVersionManager,
  incrementVersion,
  formatVersionMetadata,
  formatVersionChanges,
} from "./workflowVersioning";

/**
 * EXAMPLE 1: Creating and managing workflow versions
 */
export async function exampleBasicVersioning() {
  // Initialize version manager for a specific workflow
  const versionManager = new WorkflowVersionManager("loan-approval-workflow");

  // Create initial version
  const workflowData = {
    Workflow: {
      States: {
        Application: { Form: { Fields: [] } },
        Review: { Form: { Fields: [] } },
      },
      Actions: {
        Submit: { NextState: "Review", Operation: "Validate" },
      },
    },
  };

  const v1 = await versionManager.createVersion(workflowData, {
    author: "John Doe",
    description: "Initial workflow definition",
    tags: ["draft"],
  });

  console.log("Created version:", v1.version); // "1.0.0"

  // Update workflow and create new version
  const updatedWorkflow = {
    ...workflowData,
    Workflow: {
      ...workflowData.Workflow,
      States: {
        ...workflowData.Workflow.States,
        Approved: {},
      },
    },
  };

  const v2 = await versionManager.createVersion(updatedWorkflow, {
    author: "John Doe",
    description: "Added approval state",
    incrementType: "minor",
    tags: ["draft"],
  });

  console.log("Created version:", v2.version); // "1.1.0"
}

/**
 * EXAMPLE 2: Retrieving and switching versions
 */
export function exampleRetrievingVersions() {
  const versionManager = new WorkflowVersionManager("loan-approval-workflow");

  // Get current version
  const current = versionManager.getCurrentVersion();
  if (current) {
    console.log("Current version:", current.version);
    console.log("Workflow data:", current.workflowData);
  }

  // Get all versions
  const allVersions = versionManager.getAllVersions();
  console.log("All versions:", allVersions);

  // Switch to a previous version
  const success = versionManager.setCurrentVersion("1.0.0");
  console.log("Switched to v1.0.0:", success);
}

/**
 * EXAMPLE 3: Tagging versions for deployment
 */
export async function exampleVersionTagging() {
  const versionManager = new WorkflowVersionManager("loan-approval-workflow");

  // Tag version for production
  versionManager.tagVersion("1.0.0", "production");
  versionManager.tagVersion("1.0.0", "stable");

  // Tag another version for staging
  versionManager.tagVersion("1.1.0", "staging");

  // Get all production versions
  const productionVersions = versionManager.getVersionsByTag("production");
  console.log("Production versions:", productionVersions);

  // Remove a tag
  versionManager.untagVersion("1.0.0", "stable");
}

/**
 * EXAMPLE 4: Comparing versions
 */
export function exampleComparingVersions() {
  const versionManager = new WorkflowVersionManager("loan-approval-workflow");

  // Compare two versions
  const diff = versionManager.compareVersions("1.0.0", "1.1.0");

  if (diff) {
    console.log(formatVersionChanges(diff));
    // Output:
    // Comparing 1.0.0 → 1.1.0
    // 3 changes found:
    //
    // + Workflow.States.Approved: {}
    // ~ Workflow.Actions.Submit.Operation: "Validate" → "Validate, Save"
  }
}

/**
 * EXAMPLE 5: Version integrity verification
 */
export async function exampleVerifyingIntegrity() {
  const versionManager = new WorkflowVersionManager("loan-approval-workflow");

  // Verify checksum of a version
  const isValid = await versionManager.verifyChecksum("1.0.0");

  if (isValid) {
    console.log("Version 1.0.0 integrity verified");
  } else {
    console.error("Version 1.0.0 has been corrupted!");
  }
}

/**
 * EXAMPLE 6: Export and import version history
 */
export function exampleExportImport() {
  const versionManager = new WorkflowVersionManager("loan-approval-workflow");

  // Export version history to JSON
  const historyJson = versionManager.exportHistory();
  console.log("Exported history:", historyJson);

  // Save to file or send to server
  // downloadBlob(historyJson, "workflow-history.json", "application/json");

  // Import version history from JSON
  const importSuccess = versionManager.importHistory(historyJson);
  console.log("Import successful:", importSuccess);
}

/**
 * EXAMPLE 7: Version increment utilities
 */
export function exampleVersionIncrement() {
  const currentVersion = "1.2.3";

  console.log("Patch:", incrementVersion(currentVersion, "patch")); // "1.2.4"
  console.log("Minor:", incrementVersion(currentVersion, "minor")); // "1.3.0"
  console.log("Major:", incrementVersion(currentVersion, "major")); // "2.0.0"
}

/**
 * EXAMPLE 8: Integration with workflow editor
 */
export async function exampleWorkflowEditorIntegration() {
  const versionManager = new WorkflowVersionManager("loan-approval-workflow");

  // When user saves workflow changes
  async function saveWorkflow(workflowData: unknown, saveType: "draft" | "publish") {
    const options = {
      author: "Current User", // Get from auth context
      description: "User-provided description",
      incrementType: saveType === "publish" ? ("minor" as const) : ("patch" as const),
      tags: [saveType],
    };

    const newVersion = await versionManager.createVersion(workflowData, options);

    if (saveType === "publish") {
      // Tag as production-ready
      versionManager.tagVersion(newVersion.version, "production-ready");
    }

    return newVersion;
  }

  // When user wants to rollback
  function rollbackWorkflow(version: string) {
    const success = versionManager.setCurrentVersion(version);

    if (success) {
      const workflowData = versionManager.getCurrentVersion()?.workflowData;
      // Update UI with rolled-back workflow data
      return workflowData;
    }

    return null;
  }

  // Example usage
  const workflowData = { /* ... */ };
  const newVersion = await saveWorkflow(workflowData, "draft");
  console.log("Saved as version:", newVersion.version);

  // Later, rollback
  const rolledBackData = rollbackWorkflow("1.0.0");
  console.log("Rolled back to:", rolledBackData);
}

/**
 * EXAMPLE 9: Automated versioning workflow
 */
export async function exampleAutomatedVersioning() {
  const versionManager = new WorkflowVersionManager("loan-approval-workflow");

  // Auto-save drafts every 5 minutes
  let autoSaveInterval: NodeJS.Timeout;

  function startAutoSave(getWorkflowData: () => unknown) {
    autoSaveInterval = setInterval(async () => {
      const workflowData = getWorkflowData();
      await versionManager.createVersion(workflowData, {
        author: "AutoSave",
        description: "Automatic draft save",
        incrementType: "patch",
        tags: ["autosave", "draft"],
      });
      console.log("Auto-saved draft");
    }, 5 * 60 * 1000); // 5 minutes
  }

  function stopAutoSave() {
    clearInterval(autoSaveInterval);
  }

  // Cleanup old autosave versions (keep last 10)
  function cleanupAutosaves() {
    const autosaves = versionManager.getVersionsByTag("autosave");
    const sortedAutosaves = autosaves.sort((a, b) =>
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    // Delete old autosaves (keep most recent 10)
    for (let i = 10; i < sortedAutosaves.length; i++) {
      versionManager.deleteVersion(sortedAutosaves[i].version);
    }
  }

  return { startAutoSave, stopAutoSave, cleanupAutosaves };
}

/**
 * EXAMPLE 10: Version history UI component data
 */
export function exampleVersionHistoryUI() {
  const versionManager = new WorkflowVersionManager("loan-approval-workflow");

  // Get data for version history component
  const versions = versionManager.getAllVersions();

  const historyData = versions.map((v) => ({
    version: v.version,
    displayText: formatVersionMetadata(v),
    timestamp: new Date(v.timestamp).toLocaleString(),
    author: v.author || "Unknown",
    description: v.description || "No description",
    tags: v.tags || [],
    isCurrent: v.isCurrent,
  }));

  console.log("History UI data:", historyData);

  // Example output:
  // [
  //   {
  //     version: "1.1.0",
  //     displayText: "Version 1.1.0 (current) by John Doe 12/1/2024, 3:45 PM",
  //     timestamp: "12/1/2024, 3:45 PM",
  //     author: "John Doe",
  //     description: "Added approval state",
  //     tags: ["draft", "staging"],
  //     isCurrent: true
  //   },
  //   {
  //     version: "1.0.0",
  //     displayText: "Version 1.0.0 by John Doe 11/30/2024, 2:30 PM",
  //     timestamp: "11/30/2024, 2:30 PM",
  //     author: "John Doe",
  //     description: "Initial workflow definition",
  //     tags: ["draft", "production"],
  //     isCurrent: false
  //   }
  // ]

  return historyData;
}
