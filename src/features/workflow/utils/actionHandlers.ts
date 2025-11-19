// src/features/workflow/utils/actionHandlers.ts

export interface ActionContext {
  fieldId: string;
  fieldValue: unknown;
  formData: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export interface ActionResult {
  success: boolean;
  value?: unknown;
  error?: string;
  data?: Record<string, unknown>;
}

export type ActionHandler = (context: ActionContext) => Promise<ActionResult> | ActionResult;

/**
 * Registry for pluggable action handlers
 * This allows custom implementations of field actions like validate, calculate, fetch, etc.
 */
class ActionHandlerRegistry {
  private handlers: Map<string, ActionHandler> = new Map();

  /**
   * Register a handler for a specific action type
   * @param actionType - The action type (e.g., 'validate', 'calculate', 'fetch')
   * @param handler - The handler function
   */
  register(actionType: string, handler: ActionHandler): void {
    this.handlers.set(actionType, handler);
  }

  /**
   * Unregister a handler for a specific action type
   * @param actionType - The action type to unregister
   */
  unregister(actionType: string): void {
    this.handlers.delete(actionType);
  }

  /**
   * Get a handler for a specific action type
   * @param actionType - The action type
   * @returns The handler function or undefined if not registered
   */
  getHandler(actionType: string): ActionHandler | undefined {
    return this.handlers.get(actionType);
  }

  /**
   * Execute an action
   * @param actionType - The action type
   * @param context - The action context
   * @returns The action result
   */
  async execute(actionType: string, context: ActionContext): Promise<ActionResult> {
    const handler = this.handlers.get(actionType);

    if (!handler) {
      return {
        success: false,
        error: `No handler registered for action type: ${actionType}`,
      };
    }

    try {
      const result = await handler(context);
      return result;
    } catch (error) {
      const err = error as Error;
      return {
        success: false,
        error: `Action handler error: ${err.message}`,
      };
    }
  }

  /**
   * Check if a handler is registered for an action type
   * @param actionType - The action type
   * @returns True if registered, false otherwise
   */
  hasHandler(actionType: string): boolean {
    return this.handlers.has(actionType);
  }

  /**
   * Get all registered action types
   * @returns Array of registered action types
   */
  getRegisteredActions(): string[] {
    return Array.from(this.handlers.keys());
  }
}

// Singleton instance
export const actionHandlerRegistry = new ActionHandlerRegistry();

// Default action handlers

/**
 * Default validate handler
 * Validates field values based on common rules
 */
export const defaultValidateHandler: ActionHandler = (context) => {
  const { fieldValue } = context;

  // Basic validation - check if value exists
  if (fieldValue === undefined || fieldValue === null || fieldValue === "") {
    return {
      success: false,
      error: "Field is required",
    };
  }

  return {
    success: true,
    value: fieldValue,
  };
};

/**
 * Default calculate handler
 * Example: Calculate derived values
 */
export const defaultCalculateHandler: ActionHandler = (context) => {
  const { fieldValue, formData } = context;

  // Example calculation - this would be customized based on business logic
  // For now, just return the value as-is
  return {
    success: true,
    value: fieldValue,
    data: formData,
  };
};

/**
 * Default fetch handler
 * Fetches external data
 */
export const defaultFetchHandler: ActionHandler = async (context) => {
  const { fieldValue } = context;

  // Example fetch - this would be customized to call actual APIs
  // For now, just return a mock result
  return {
    success: true,
    value: fieldValue,
    data: {
      message: "Fetch would happen here",
    },
  };
};

/**
 * Default autofill handler
 * Auto-populates related fields
 */
export const defaultAutofillHandler: ActionHandler = (context) => {
  const { fieldValue } = context;

  // Example autofill logic
  return {
    success: true,
    value: fieldValue,
    data: {
      message: "Autofill would populate related fields here",
    },
  };
};

/**
 * Default upload handler
 * Handles file uploads
 */
export const defaultUploadHandler: ActionHandler = async (context) => {
  const { fieldValue } = context;

  // Example upload - this would be customized to upload to actual storage
  if (fieldValue instanceof File) {
    return {
      success: true,
      value: fieldValue.name,
      data: {
        fileName: fieldValue.name,
        fileSize: fieldValue.size,
        fileType: fieldValue.type,
      },
    };
  }

  return {
    success: false,
    error: "Invalid file",
  };
};

/**
 * Default notify handler
 * Triggers notifications
 */
export const defaultNotifyHandler: ActionHandler = (context) => {
  const { fieldValue } = context;

  // Example notification - this would be customized to send actual notifications
  console.log(`Notification would be sent for field value: ${fieldValue}`);

  return {
    success: true,
    value: fieldValue,
    data: {
      message: "Notification sent",
    },
  };
};

/**
 * Register all default handlers
 */
export function registerDefaultHandlers(): void {
  actionHandlerRegistry.register("validate", defaultValidateHandler);
  actionHandlerRegistry.register("calculate", defaultCalculateHandler);
  actionHandlerRegistry.register("fetch", defaultFetchHandler);
  actionHandlerRegistry.register("autofill", defaultAutofillHandler);
  actionHandlerRegistry.register("upload", defaultUploadHandler);
  actionHandlerRegistry.register("notify", defaultNotifyHandler);
}

/**
 * Example: Custom validation handler
 * This demonstrates how users can create and register custom handlers
 */
export const exampleCustomValidateHandler: ActionHandler = (context) => {
  const { fieldId, fieldValue } = context;

  // Custom validation logic
  if (fieldId === "loan_amount") {
    const amount = Number(fieldValue);
    if (isNaN(amount)) {
      return {
        success: false,
        error: "Loan amount must be a number",
      };
    }
    if (amount < 1000) {
      return {
        success: false,
        error: "Loan amount must be at least $1,000",
      };
    }
    if (amount > 1000000) {
      return {
        success: false,
        error: "Loan amount cannot exceed $1,000,000",
      };
    }
  }

  return {
    success: true,
    value: fieldValue,
  };
};
