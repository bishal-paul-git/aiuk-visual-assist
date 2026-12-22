import { cloneElement, forwardRef, isValidElement, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cx } from "./cx";

/**
 * Form controls. The label is always visible; hints and errors are linked to the
 * control with aria-describedby; an error sets aria-invalid. Controls are 44px
 * tall on touch screens and 36px with a pointer.
 */
export const CONTROL =
  "w-full rounded-md border bg-surface text-[15px] text-ink placeholder:text-muted transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-muted lg:text-sm";
const SHAPE = "h-11 px-3 lg:h-9";
const BORDER = (invalid?: boolean) => (invalid ? "border-danger focus-visible:outline-danger" : "border-line-strong hover:border-ink-2/40");

type Describable = { invalid?: boolean; hint?: ReactNode; error?: ReactNode };

export function describedBy(id: string | undefined, hint?: ReactNode, error?: ReactNode): string | undefined {
  if (!id) return undefined;
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

export function Field({
  id,
  label,
  hint,
  error,
  optional,
  children,
  className,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("min-w-0", className)}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink">
        {label}
        {optional && <span className="ml-1 font-normal text-muted">(optional)</span>}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mb-1.5 text-xs text-muted">
          {hint}
        </p>
      )}
      {isValidElement<Describable & { id?: string }>(children) && !children.props.id
        ? cloneElement(children, { id, hint: children.props.hint ?? hint, error: children.props.error ?? error, invalid: children.props.invalid ?? Boolean(error) })
        : isValidElement<Describable>(children)
          ? cloneElement(children, { hint: children.props.hint ?? hint, error: children.props.error ?? error, invalid: children.props.invalid ?? Boolean(error) })
          : children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}


export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & Describable>(function Input({ invalid, hint, error, className, id, ...rest }, ref) {
  return <input ref={ref} id={id} aria-invalid={invalid || undefined} aria-describedby={describedBy(id, hint, error)} className={cx(CONTROL, SHAPE, BORDER(invalid), className)} {...rest} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & Describable>(function Textarea({ invalid, hint, error, className, id, rows = 3, ...rest }, ref) {
  return <textarea ref={ref} id={id} rows={rows} aria-invalid={invalid || undefined} aria-describedby={describedBy(id, hint, error)} className={cx(CONTROL, "px-3 py-2", BORDER(invalid), className)} {...rest} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & Describable>(function Select({ invalid, hint, error, className, id, children, ...rest }, ref) {
  return (
    <select ref={ref} id={id} aria-invalid={invalid || undefined} aria-describedby={describedBy(id, hint, error)} className={cx(CONTROL, SHAPE, BORDER(invalid), "pr-8", className)} {...rest}>
      {children}
    </select>
  );
});
