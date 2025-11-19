// src/features/workflow/utils/persistenceExamples.ts
// Examples of integrating the workflow system with various persistence layers

import type { WorkflowVersion } from "@features/workflow/types/workflowVersion.types";

/**
 * EXAMPLE 1: REST API Persistence
 *
 * This example shows how to integrate with a REST API backend
 */
export class RestApiPersistence {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  /**
   * Save workflow to server
   */
  async saveWorkflow(workflowId: string, workflowData: unknown): Promise<{ id: string }> {
    const response = await fetch(`${this.baseUrl}/workflows/${workflowId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.getAuthToken()}`,
      },
      body: JSON.stringify(workflowData),
    });

    if (!response.ok) {
      throw new Error(`Failed to save workflow: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Load workflow from server
   */
  async loadWorkflow(workflowId: string): Promise<unknown> {
    const response = await fetch(`${this.baseUrl}/workflows/${workflowId}`, {
      headers: {
        Authorization: `Bearer ${this.getAuthToken()}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to load workflow: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * List all workflows
   */
  async listWorkflows(): Promise<Array<{ id: string; name: string; updatedAt: string }>> {
    const response = await fetch(`${this.baseUrl}/workflows`, {
      headers: {
        Authorization: `Bearer ${this.getAuthToken()}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to list workflows: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Delete workflow
   */
  async deleteWorkflow(workflowId: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/workflows/${workflowId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${this.getAuthToken()}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to delete workflow: ${response.statusText}`);
    }
  }

  /**
   * Save workflow version
   */
  async saveVersion(workflowId: string, version: WorkflowVersion): Promise<void> {
    const response = await fetch(`${this.baseUrl}/workflows/${workflowId}/versions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.getAuthToken()}`,
      },
      body: JSON.stringify(version),
    });

    if (!response.ok) {
      throw new Error(`Failed to save version: ${response.statusText}`);
    }
  }

  /**
   * Load version history
   */
  async loadVersionHistory(workflowId: string): Promise<WorkflowVersion[]> {
    const response = await fetch(`${this.baseUrl}/workflows/${workflowId}/versions`, {
      headers: {
        Authorization: `Bearer ${this.getAuthToken()}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to load version history: ${response.statusText}`);
    }

    return response.json();
  }

  private getAuthToken(): string {
    // Get auth token from your auth system
    return localStorage.getItem("auth_token") || "";
  }
}

/**
 * EXAMPLE 2: IndexedDB Persistence (Offline-first)
 *
 * This example shows how to use IndexedDB for offline-capable persistence
 */
export class IndexedDBPersistence {
  private dbName: string;
  private dbVersion: number;
  private db: IDBDatabase | null = null;

  constructor(dbName = "WorkflowDB", dbVersion = 1) {
    this.dbName = dbName;
    this.dbVersion = dbVersion;
  }

  /**
   * Initialize IndexedDB
   */
  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create object stores
        if (!db.objectStoreNames.contains("workflows")) {
          const workflowStore = db.createObjectStore("workflows", { keyPath: "id" });
          workflowStore.createIndex("updatedAt", "updatedAt", { unique: false });
        }

        if (!db.objectStoreNames.contains("versions")) {
          const versionStore = db.createObjectStore("versions", {
            keyPath: ["workflowId", "version"],
          });
          versionStore.createIndex("workflowId", "workflowId", { unique: false });
          versionStore.createIndex("timestamp", "timestamp", { unique: false });
        }
      };
    });
  }

  /**
   * Save workflow
   */
  async saveWorkflow(id: string, workflowData: unknown): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["workflows"], "readwrite");
      const store = transaction.objectStore("workflows");

      const workflow = {
        id,
        data: workflowData,
        updatedAt: new Date().toISOString(),
      };

      const request = store.put(workflow);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  /**
   * Load workflow
   */
  async loadWorkflow(id: string): Promise<unknown> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["workflows"], "readonly");
      const store = transaction.objectStore("workflows");
      const request = store.get(id);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        if (request.result) {
          resolve(request.result.data);
        } else {
          reject(new Error(`Workflow ${id} not found`));
        }
      };
    });
  }

  /**
   * List all workflows
   */
  async listWorkflows(): Promise<Array<{ id: string; updatedAt: string }>> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["workflows"], "readonly");
      const store = transaction.objectStore("workflows");
      const request = store.getAll();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const workflows = request.result.map((w: { id: string; updatedAt: string }) => ({
          id: w.id,
          updatedAt: w.updatedAt,
        }));
        resolve(workflows);
      };
    });
  }

  /**
   * Save version
   */
  async saveVersion(workflowId: string, version: WorkflowVersion): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["versions"], "readwrite");
      const store = transaction.objectStore("versions");

      const versionRecord = {
        workflowId,
        ...version,
      };

      const request = store.put(versionRecord);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  /**
   * Load version history
   */
  async loadVersionHistory(workflowId: string): Promise<WorkflowVersion[]> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["versions"], "readonly");
      const store = transaction.objectStore("versions");
      const index = store.index("workflowId");
      const request = index.getAll(workflowId);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }
}

/**
 * EXAMPLE 3: Firebase/Firestore Persistence
 *
 * This example shows integration with Firebase Firestore
 */
export class FirestorePersistence {
  private firestore: any; // Firebase Firestore instance

  constructor(firestore: any) {
    this.firestore = firestore;
  }

  /**
   * Save workflow
   */
  async saveWorkflow(workflowId: string, workflowData: unknown): Promise<void> {
    const docRef = this.firestore.collection("workflows").doc(workflowId);

    await docRef.set({
      data: workflowData,
      updatedAt: new Date(),
      updatedBy: this.getCurrentUserId(),
    });
  }

  /**
   * Load workflow
   */
  async loadWorkflow(workflowId: string): Promise<unknown> {
    const docRef = this.firestore.collection("workflows").doc(workflowId);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    return doc.data().data;
  }

  /**
   * Save version
   */
  async saveVersion(workflowId: string, version: WorkflowVersion): Promise<void> {
    const versionRef = this.firestore
      .collection("workflows")
      .doc(workflowId)
      .collection("versions")
      .doc(version.version);

    await versionRef.set({
      ...version,
      createdAt: new Date(),
    });
  }

  /**
   * Load version history
   */
  async loadVersionHistory(workflowId: string): Promise<WorkflowVersion[]> {
    const versionsRef = this.firestore
      .collection("workflows")
      .doc(workflowId)
      .collection("versions")
      .orderBy("timestamp", "desc");

    const snapshot = await versionsRef.get();

    return snapshot.docs.map((doc: any) => doc.data());
  }

  /**
   * Subscribe to real-time updates
   */
  subscribeToWorkflow(workflowId: string, callback: (data: unknown) => void): () => void {
    const docRef = this.firestore.collection("workflows").doc(workflowId);

    const unsubscribe = docRef.onSnapshot((doc: any) => {
      if (doc.exists) {
        callback(doc.data().data);
      }
    });

    return unsubscribe;
  }

  private getCurrentUserId(): string {
    // Get current user ID from Firebase Auth
    return "user-id"; // Placeholder
  }
}

/**
 * EXAMPLE 4: GraphQL Persistence
 *
 * This example shows integration with a GraphQL backend
 */
export class GraphQLPersistence {
  private endpoint: string;

  constructor(endpoint: string) {
    this.endpoint = endpoint;
  }

  /**
   * Save workflow
   */
  async saveWorkflow(workflowId: string, workflowData: unknown): Promise<void> {
    const mutation = `
      mutation SaveWorkflow($id: ID!, $data: JSON!) {
        saveWorkflow(id: $id, data: $data) {
          id
          updatedAt
        }
      }
    `;

    await this.execute(mutation, {
      id: workflowId,
      data: workflowData,
    });
  }

  /**
   * Load workflow
   */
  async loadWorkflow(workflowId: string): Promise<unknown> {
    const query = `
      query GetWorkflow($id: ID!) {
        workflow(id: $id) {
          id
          data
          updatedAt
        }
      }
    `;

    const result = await this.execute(query, { id: workflowId });
    return result.workflow.data;
  }

  /**
   * Save version
   */
  async saveVersion(workflowId: string, version: WorkflowVersion): Promise<void> {
    const mutation = `
      mutation SaveVersion($workflowId: ID!, $version: VersionInput!) {
        saveVersion(workflowId: $workflowId, version: $version) {
          version
          timestamp
        }
      }
    `;

    await this.execute(mutation, {
      workflowId,
      version,
    });
  }

  /**
   * Load version history
   */
  async loadVersionHistory(workflowId: string): Promise<WorkflowVersion[]> {
    const query = `
      query GetVersionHistory($workflowId: ID!) {
        versionHistory(workflowId: $workflowId) {
          version
          timestamp
          author
          description
          workflowData
          tags
        }
      }
    `;

    const result = await this.execute(query, { workflowId });
    return result.versionHistory;
  }

  /**
   * Execute GraphQL query/mutation
   */
  private async execute(query: string, variables: Record<string, unknown>): Promise<any> {
    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.getAuthToken()}`,
      },
      body: JSON.stringify({
        query,
        variables,
      }),
    });

    const result = await response.json();

    if (result.errors) {
      throw new Error(result.errors[0].message);
    }

    return result.data;
  }

  private getAuthToken(): string {
    return localStorage.getItem("auth_token") || "";
  }
}

/**
 * EXAMPLE 5: Hybrid Persistence (LocalStorage + REST API)
 *
 * This example combines local storage for quick access with remote sync
 */
export class HybridPersistence {
  private apiPersistence: RestApiPersistence;
  private localStorageKey: string;

  constructor(apiUrl: string, localStorageKey = "workflow_cache") {
    this.apiPersistence = new RestApiPersistence(apiUrl);
    this.localStorageKey = localStorageKey;
  }

  /**
   * Save workflow (local + remote)
   */
  async saveWorkflow(workflowId: string, workflowData: unknown): Promise<void> {
    // Save locally first for immediate access
    this.saveLocal(workflowId, workflowData);

    // Then sync to server
    try {
      await this.apiPersistence.saveWorkflow(workflowId, workflowData);
      this.markSynced(workflowId);
    } catch (error) {
      console.error("Failed to sync to server:", error);
      this.markUnsynced(workflowId);
    }
  }

  /**
   * Load workflow (local first, fallback to remote)
   */
  async loadWorkflow(workflowId: string): Promise<unknown> {
    // Try local first
    const localData = this.loadLocal(workflowId);
    if (localData) {
      // Async background sync from server
      this.backgroundSync(workflowId);
      return localData;
    }

    // Fallback to server
    const remoteData = await this.apiPersistence.loadWorkflow(workflowId);
    this.saveLocal(workflowId, remoteData);
    return remoteData;
  }

  /**
   * Sync unsynced changes to server
   */
  async syncAll(): Promise<void> {
    const cache = this.getCache();
    const unsyncedIds = Object.keys(cache).filter((id) => !cache[id].synced);

    for (const id of unsyncedIds) {
      try {
        await this.apiPersistence.saveWorkflow(id, cache[id].data);
        this.markSynced(id);
      } catch (error) {
        console.error(`Failed to sync ${id}:`, error);
      }
    }
  }

  private saveLocal(workflowId: string, data: unknown): void {
    const cache = this.getCache();
    cache[workflowId] = {
      data,
      synced: false,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(this.localStorageKey, JSON.stringify(cache));
  }

  private loadLocal(workflowId: string): unknown | null {
    const cache = this.getCache();
    return cache[workflowId]?.data || null;
  }

  private getCache(): Record<string, { data: unknown; synced: boolean; updatedAt: string }> {
    try {
      const data = localStorage.getItem(this.localStorageKey);
      return data ? JSON.parse(data) : {};
    } catch {
      return {};
    }
  }

  private markSynced(workflowId: string): void {
    const cache = this.getCache();
    if (cache[workflowId]) {
      cache[workflowId].synced = true;
      localStorage.setItem(this.localStorageKey, JSON.stringify(cache));
    }
  }

  private markUnsynced(workflowId: string): void {
    const cache = this.getCache();
    if (cache[workflowId]) {
      cache[workflowId].synced = false;
      localStorage.setItem(this.localStorageKey, JSON.stringify(cache));
    }
  }

  private async backgroundSync(workflowId: string): Promise<void> {
    try {
      const remoteData = await this.apiPersistence.loadWorkflow(workflowId);
      this.saveLocal(workflowId, remoteData);
      this.markSynced(workflowId);
    } catch (error) {
      console.error("Background sync failed:", error);
    }
  }
}

/**
 * EXAMPLE 6: Usage in React Application
 */
export function usePersistence() {
  // Choose your persistence strategy
  const persistence = new RestApiPersistence("/api");
  // Or: new IndexedDBPersistence()
  // Or: new HybridPersistence("/api")

  return {
    saveWorkflow: persistence.saveWorkflow.bind(persistence),
    loadWorkflow: persistence.loadWorkflow.bind(persistence),
    listWorkflows: persistence.listWorkflows.bind(persistence),
  };
}
