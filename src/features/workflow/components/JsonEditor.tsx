// src/features/workflow/components/JsonEditor.tsx
import React, { useState, useEffect } from "react";
import { AlertCircle, Check, AlertTriangle } from "lucide-react";
import { validateWorkflowJson } from "@features/workflow/utils/workflowValidator";
import type { ValidationError } from "@features/workflow/utils/workflowValidator";
import "./JsonEditor.css";

interface JsonEditorProps {
  value: string;
  onChange: (value: string) => void;
  onApply: () => void;
  error: string | null;
}

const JsonEditor: React.FC<JsonEditorProps> = ({
  value,
  onChange,
  onApply,
  error,
}) => {
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [isValid, setIsValid] = useState(true);

  useEffect(() => {
    if (value.trim()) {
      const result = validateWorkflowJson(value);
      setValidationErrors(result.errors);
      setIsValid(result.valid);
    } else {
      setValidationErrors([]);
      setIsValid(true);
    }
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
  };

  return (
    <div className="json-editor">
      <div className="json-editor-header">
        <h3 className="json-editor-title">Workflow JSON</h3>
        <button
          onClick={onApply}
          disabled={!isValid}
          className={`json-editor-apply ${isValid ? "valid" : "invalid"}`}
        >
          <Check size={14} />
          Apply Changes
        </button>
      </div>

      <div className="json-editor-body">
        <textarea
          value={value}
          onChange={handleChange}
          className="json-editor-textarea"
          spellCheck={false}
        />

        {validationErrors.length > 0 && (
          <div className="json-editor-validation">
            <div className="validation-summary">
              {validationErrors.filter((e) => e.severity === "error").length > 0 && (
                <div className="validation-count error">
                  <AlertCircle size={14} />
                  {validationErrors.filter((e) => e.severity === "error").length} error(s)
                </div>
              )}
              {validationErrors.filter((e) => e.severity === "warning").length > 0 && (
                <div className="validation-count warning">
                  <AlertTriangle size={14} />
                  {validationErrors.filter((e) => e.severity === "warning").length} warning(s)
                </div>
              )}
            </div>
            <div className="validation-errors">
              {validationErrors.map((err, idx) => (
                <div key={idx} className={`validation-error ${err.severity}`}>
                  {err.severity === "error" ? (
                    <AlertCircle size={14} />
                  ) : (
                    <AlertTriangle size={14} />
                  )}
                  <div className="error-content">
                    <div className="error-path">{err.path}</div>
                    <div className="error-message">{err.message}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && <div className="json-editor-server-error">{error}</div>}
      </div>
    </div>
  );
};

export default JsonEditor;
