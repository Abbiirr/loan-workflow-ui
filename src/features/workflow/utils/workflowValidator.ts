// src/features/workflow/utils/workflowValidator.ts

export interface ValidationError {
  path: string;
  message: string;
  severity: "error" | "warning";
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

export function validateWorkflowJson(jsonString: string): ValidationResult {
  const errors: ValidationError[] = [];

  // Try to parse JSON
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch (e) {
    const error = e as Error;
    return {
      valid: false,
      errors: [
        {
          path: "root",
          message: `Invalid JSON: ${error.message}`,
          severity: "error",
        },
      ],
    };
  }

  // Check if it's an object
  if (typeof parsed !== "object" || parsed === null) {
    errors.push({
      path: "root",
      message: "Workflow must be an object",
      severity: "error",
    });
    return { valid: false, errors };
  }

  const workflow = parsed as Record<string, unknown>;

  // Check for Workflow property
  if (!("Workflow" in workflow)) {
    errors.push({
      path: "root",
      message: 'Missing required property "Workflow"',
      severity: "error",
    });
    return { valid: false, errors };
  }

  const wf = workflow.Workflow;
  if (typeof wf !== "object" || wf === null) {
    errors.push({
      path: "Workflow",
      message: "Workflow must be an object",
      severity: "error",
    });
    return { valid: false, errors };
  }

  const workflowObj = wf as Record<string, unknown>;

  // Validate States
  if (!("States" in workflowObj)) {
    errors.push({
      path: "Workflow",
      message: 'Missing required property "States"',
      severity: "error",
    });
  } else {
    const states = workflowObj.States;
    if (typeof states !== "object" || states === null) {
      errors.push({
        path: "Workflow.States",
        message: "States must be an object",
        severity: "error",
      });
    } else {
      const statesObj = states as Record<string, unknown>;
      if (Object.keys(statesObj).length === 0) {
        errors.push({
          path: "Workflow.States",
          message: "States object is empty. At least one state is required.",
          severity: "warning",
        });
      }

      // Validate each state
      Object.entries(statesObj).forEach(([stateName, state]) => {
        if (typeof state !== "object" || state === null) {
          errors.push({
            path: `Workflow.States.${stateName}`,
            message: `State "${stateName}" must be an object`,
            severity: "error",
          });
        } else {
          const stateObj = state as Record<string, unknown>;

          // Validate Form if present
          if ("Form" in stateObj) {
            const form = stateObj.Form;
            if (typeof form !== "object" || form === null) {
              errors.push({
                path: `Workflow.States.${stateName}.Form`,
                message: "Form must be an object",
                severity: "error",
              });
            } else {
              const formObj = form as Record<string, unknown>;

              // Validate Fields
              if ("Fields" in formObj) {
                const fields = formObj.Fields;
                if (!Array.isArray(fields)) {
                  errors.push({
                    path: `Workflow.States.${stateName}.Form.Fields`,
                    message: "Fields must be an array",
                    severity: "error",
                  });
                } else {
                  fields.forEach((field, index) => {
                    if (typeof field !== "object" || field === null) {
                      errors.push({
                        path: `Workflow.States.${stateName}.Form.Fields[${index}]`,
                        message: `Field at index ${index} must be an object`,
                        severity: "error",
                      });
                    } else {
                      const fieldObj = field as Record<string, unknown>;

                      // Check required field properties
                      if (!("ID" in fieldObj)) {
                        errors.push({
                          path: `Workflow.States.${stateName}.Form.Fields[${index}]`,
                          message: `Field at index ${index} is missing required property "ID"`,
                          severity: "error",
                        });
                      }
                      if (!("Name" in fieldObj)) {
                        errors.push({
                          path: `Workflow.States.${stateName}.Form.Fields[${index}]`,
                          message: `Field at index ${index} is missing required property "Name"`,
                          severity: "error",
                        });
                      }
                      if (!("Type" in fieldObj)) {
                        errors.push({
                          path: `Workflow.States.${stateName}.Form.Fields[${index}]`,
                          message: `Field at index ${index} is missing required property "Type"`,
                          severity: "error",
                        });
                      } else {
                        const validTypes = ["text", "textarea", "number", "select", "file", "date", "checkbox"];
                        const fieldType = fieldObj.Type;
                        if (typeof fieldType === "string" && !validTypes.includes(fieldType)) {
                          errors.push({
                            path: `Workflow.States.${stateName}.Form.Fields[${index}].Type`,
                            message: `Invalid field type "${fieldType}". Valid types: ${validTypes.join(", ")}`,
                            severity: "warning",
                          });
                        }
                      }
                    }
                  });
                }
              }
            }
          }
        }
      });
    }
  }

  // Validate Actions
  if (!("Actions" in workflowObj)) {
    errors.push({
      path: "Workflow",
      message: 'Missing property "Actions". Workflows should define actions for state transitions.',
      severity: "warning",
    });
  } else {
    const actions = workflowObj.Actions;
    if (typeof actions !== "object" || actions === null) {
      errors.push({
        path: "Workflow.Actions",
        message: "Actions must be an object",
        severity: "error",
      });
    } else {
      const actionsObj = actions as Record<string, unknown>;
      const statesObj = (workflowObj.States || {}) as Record<string, unknown>;
      const stateNames = Object.keys(statesObj);

      // Validate each action
      Object.entries(actionsObj).forEach(([actionName, action]) => {
        if (typeof action !== "object" || action === null) {
          errors.push({
            path: `Workflow.Actions.${actionName}`,
            message: `Action "${actionName}" must be an object`,
            severity: "error",
          });
        } else {
          const actionObj = action as Record<string, unknown>;

          // Check NextState
          if (!("NextState" in actionObj)) {
            errors.push({
              path: `Workflow.Actions.${actionName}`,
              message: `Action "${actionName}" is missing required property "NextState"`,
              severity: "error",
            });
          } else {
            const nextState = actionObj.NextState;
            if (typeof nextState === "string" && !stateNames.includes(nextState)) {
              errors.push({
                path: `Workflow.Actions.${actionName}.NextState`,
                message: `NextState "${nextState}" references undefined state. Available states: ${stateNames.join(", ")}`,
                severity: "error",
              });
            }
          }

          // Check Operation (optional but recommended)
          if (!("Operation" in actionObj)) {
            errors.push({
              path: `Workflow.Actions.${actionName}`,
              message: `Action "${actionName}" has no "Operation" property. Consider adding operations to describe what happens during this transition.`,
              severity: "warning",
            });
          }
        }
      });
    }
  }

  return {
    valid: errors.filter((e) => e.severity === "error").length === 0,
    errors,
  };
}
