"use client";

import { useState } from "react";

type CommonProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  required?: boolean;
  disabled?: boolean;
  hint?: string;
};

export function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  required,
  disabled,
  hint,
}: CommonProps) {
  return (
    <div className="min-w-0">
      <label className="field-label" htmlFor={id}>
        {label}
        {required ? <span className="text-red-600"> *</span> : null}
      </label>
      <input
        id={id}
        type="text"
        className="field-input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        required={required}
        disabled={disabled}
        inputMode="text"
      />
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

type NumberFieldProps = {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  suffix?: string;
  disabled?: boolean;
  externalError?: string;
};

export function NumberField({
  id,
  label,
  value,
  onChange,
  min = 0,
  max,
  suffix,
  disabled,
  externalError,
}: NumberFieldProps) {
  const [state, setState] = useState({ value, raw: String(value), message: "" });

  // Adjust derived state during render when the external value changes.
  if (state.value !== value) {
    setState({ value, raw: String(value), message: "" });
  }
  const { raw, message } = state;

  function handleChange(next: string) {
    let message = "";
    let parsedValue = 0;

    if (next.trim() === "") {
      parsedValue = 0;
    } else {
      const parsed = Number(next);
      if (!Number.isFinite(parsed)) {
        message = "Enter a valid number";
      } else if (parsed < min) {
        message = `Must be at least ${min}`;
        parsedValue = min;
      } else if (max !== undefined && parsed > max) {
        message = `Must be ${max} or less`;
        parsedValue = max;
      } else {
        parsedValue = parsed;
      }
    }

    setState({ value: parsedValue, raw: next, message });
    onChange(parsedValue);
  }

  const error = message || externalError;
  return (
    <div className="min-w-0">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="relative min-w-0">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          className={`field-input ${suffix ? "pr-12" : ""} ${error ? "border-red-500" : ""}`}
          value={raw}
          onChange={(event) => handleChange(event.target.value)}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {suffix ? (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-500">
            {suffix}
          </span>
        ) : null}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
