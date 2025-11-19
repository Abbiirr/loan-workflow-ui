// src/features/workflow/utils/actionHandlers.example.ts
// This file demonstrates how to use and customize action handlers

import {
  actionHandlerRegistry,
  registerDefaultHandlers,
  type ActionHandler,
  type ActionContext,
} from "./actionHandlers";

/**
 * EXAMPLE 1: Using the default handlers
 *
 * Register all default handlers when your application starts
 */
export function initializeActionHandlers() {
  registerDefaultHandlers();
}

/**
 * EXAMPLE 2: Creating a custom validation handler
 *
 * This example shows how to create a custom validator for email fields
 */
export const emailValidationHandler: ActionHandler = (context: ActionContext) => {
  const { fieldValue } = context;

  if (typeof fieldValue !== "string") {
    return {
      success: false,
      error: "Email must be a string",
    };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(fieldValue)) {
    return {
      success: false,
      error: "Invalid email format",
    };
  }

  return {
    success: true,
    value: fieldValue,
  };
};

/**
 * EXAMPLE 3: Creating a custom calculation handler
 *
 * This example calculates monthly payment based on loan amount and interest rate
 */
export const loanCalculationHandler: ActionHandler = (context: ActionContext) => {
  const { formData } = context;

  const loanAmount = Number(formData.loan_amount);
  const interestRate = Number(formData.interest_rate) / 100 / 12; // Monthly rate
  const loanTerm = Number(formData.loan_term_months);

  if (isNaN(loanAmount) || isNaN(interestRate) || isNaN(loanTerm)) {
    return {
      success: false,
      error: "Invalid loan parameters",
    };
  }

  // Calculate monthly payment using standard loan formula
  const monthlyPayment =
    (loanAmount * interestRate * Math.pow(1 + interestRate, loanTerm)) /
    (Math.pow(1 + interestRate, loanTerm) - 1);

  return {
    success: true,
    value: monthlyPayment.toFixed(2),
    data: {
      monthlyPayment: monthlyPayment.toFixed(2),
      totalPayment: (monthlyPayment * loanTerm).toFixed(2),
      totalInterest: (monthlyPayment * loanTerm - loanAmount).toFixed(2),
    },
  };
};

/**
 * EXAMPLE 4: Creating a custom fetch handler
 *
 * This example fetches credit score from an external API
 */
export const creditScoreFetchHandler: ActionHandler = async (context: ActionContext) => {
  const { formData } = context;

  try {
    // Example API call (replace with actual endpoint)
    const response = await fetch("/api/credit-score", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ssn: formData.ssn,
        name: formData.applicant_name,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to fetch credit score");
    }

    const data = await response.json();

    return {
      success: true,
      value: data.creditScore,
      data: {
        creditScore: data.creditScore,
        creditRating: data.rating,
        reportDate: data.reportDate,
      },
    };
  } catch (error) {
    const err = error as Error;
    return {
      success: false,
      error: `Credit score fetch failed: ${err.message}`,
    };
  }
};

/**
 * EXAMPLE 5: Creating a custom autofill handler
 *
 * This example autofills address fields based on ZIP code
 */
export const zipCodeAutofillHandler: ActionHandler = async (context: ActionContext) => {
  const { fieldValue } = context;

  if (typeof fieldValue !== "string") {
    return {
      success: false,
      error: "ZIP code must be a string",
    };
  }

  try {
    // Example API call to get city/state from ZIP code
    const response = await fetch(`/api/zip-lookup/${fieldValue}`);

    if (!response.ok) {
      throw new Error("ZIP code not found");
    }

    const data = await response.json();

    return {
      success: true,
      value: fieldValue,
      data: {
        city: data.city,
        state: data.state,
        county: data.county,
      },
    };
  } catch (error) {
    const err = error as Error;
    return {
      success: false,
      error: `ZIP code lookup failed: ${err.message}`,
    };
  }
};

/**
 * EXAMPLE 6: Registering custom handlers
 *
 * This shows how to register your custom handlers
 */
export function registerCustomHandlers() {
  // Register a custom handler for a new action type
  actionHandlerRegistry.register("validateEmail", emailValidationHandler);
  actionHandlerRegistry.register("calculateLoanPayment", loanCalculationHandler);
  actionHandlerRegistry.register("fetchCreditScore", creditScoreFetchHandler);
  actionHandlerRegistry.register("autofillFromZip", zipCodeAutofillHandler);

  // Override a default handler
  actionHandlerRegistry.register("validate", emailValidationHandler);
}

/**
 * EXAMPLE 7: Using handlers in your application
 *
 * This shows how to execute handlers
 */
export async function executeFieldAction(
  actionType: string,
  fieldId: string,
  fieldValue: unknown,
  formData: Record<string, unknown>
) {
  const context = {
    fieldId,
    fieldValue,
    formData,
  };

  const result = await actionHandlerRegistry.execute(actionType, context);

  if (!result.success) {
    console.error(`Action ${actionType} failed:`, result.error);
    return null;
  }

  return result;
}

/**
 * EXAMPLE 8: Conditional handler registration
 *
 * This shows how to conditionally register handlers based on environment
 */
export function registerHandlersForEnvironment(env: "development" | "production") {
  registerDefaultHandlers();

  if (env === "development") {
    // Register mock handlers for development
    actionHandlerRegistry.register("fetch", async (context) => {
      console.log("Mock fetch in development:", context);
      return {
        success: true,
        value: "mocked_data",
        data: { mocked: true },
      };
    });
  } else {
    // Register real handlers for production
    actionHandlerRegistry.register("fetchCreditScore", creditScoreFetchHandler);
  }
}

/**
 * EXAMPLE 9: Creating a handler with logging/analytics
 *
 * This shows how to wrap handlers with additional functionality
 */
export function createHandlerWithLogging(handler: ActionHandler): ActionHandler {
  return async (context: ActionContext) => {
    console.log(`Action started for field: ${context.fieldId}`);
    const startTime = Date.now();

    const result = await handler(context);

    const duration = Date.now() - startTime;
    console.log(`Action completed in ${duration}ms, success: ${result.success}`);

    // Send analytics
    // analytics.track('field_action', { fieldId: context.fieldId, duration, success: result.success });

    return result;
  };
}

/**
 * EXAMPLE 10: Testing action handlers
 *
 * This shows how to test your custom handlers
 */
export function testActionHandlers() {
  // Test email validation
  const emailContext = {
    fieldId: "email",
    fieldValue: "test@example.com",
    formData: {},
  };

  const emailResult = emailValidationHandler(emailContext);
  console.assert(emailResult.success === true, "Email validation should succeed");

  // Test invalid email
  const invalidEmailContext = {
    fieldId: "email",
    fieldValue: "invalid-email",
    formData: {},
  };

  const invalidResult = emailValidationHandler(invalidEmailContext);
  console.assert(invalidResult.success === false, "Invalid email should fail validation");

  console.log("All handler tests passed!");
}
