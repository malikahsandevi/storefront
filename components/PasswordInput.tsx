"use client";

import { useState, type InputHTMLAttributes } from "react";
import { IconEye, IconEyeOff } from "@/components/icons";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

/** Password field with a show/hide eye toggle. The input itself is
 *  the house .input, untouched — the toggle is an absolutely
 *  positioned button inside a relative wrapper (.pw-field in
 *  globals.css reserves the right padding so text never runs under
 *  the button). The button is type="button" so it can never submit
 *  the surrounding form; every other attribute (id, value, onChange,
 *  autoComplete, required, minLength, placeholder) passes through
 *  exactly as a plain input would take it. */
export default function PasswordInput({ className = "", ...props }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="pw-field">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={`input ${className}`.trim()}
      />
      <button
        type="button"
        className="pw-field__toggle"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        onClick={() => setVisible((v) => !v)}
      >
        {visible ? <IconEyeOff /> : <IconEye />}
      </button>
    </div>
  );
}
