"use client";

/**
 * Reusable form building blocks for every public and admin form.
 *
 * <ActionForm action={serverAction}> wires a Server Action to the form, shows
 * success/error messages, and adds the hidden spam-protection fields.
 * Field components (<TextField>, <SelectField> …) automatically show the
 * validation message returned by the server for their `name`.
 */
import {
  createContext,
  useActionState,
  useContext,
  useEffect,
  useId,
  useRef,
  useTransition,
  type ComponentProps,
  type ReactNode,
} from "react";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { initialFormState, type FormState } from "@/lib/types";

const HONEYPOT_FIELD = "website_url_confirm";
const STARTED_AT_FIELD = "form_started_at";

const FormStateContext = createContext<{ state: FormState; pending: boolean }>({ state: initialFormState, pending: false });

export function useFieldError(name: string) {
  return useContext(FormStateContext).state.fieldErrors?.[name];
}

export function ActionForm({
  action,
  children,
  className,
  success,
  resetOnSuccess = true,
  spamProtection = true,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  children: ReactNode;
  className?: string;
  /** Custom success screen. Receives the server's success state. */
  success?: (state: FormState) => ReactNode;
  resetOnSuccess?: boolean;
  spamProtection?: boolean;
}) {
  const [state, formAction, actionPending] = useActionState(action, initialFormState);
  const [transitionPending, startTransition] = useTransition();
  const pending = actionPending || transitionPending;
  const formRef = useRef<HTMLFormElement>(null);
  const messageRef = useRef<HTMLDivElement>(null);
  // When the visitor opened the form (used by the spam check on the server).
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (state.status === "success" && resetOnSuccess) formRef.current?.reset();
    if (state.status !== "idle") messageRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [state, resetOnSuccess]);

  if (state.status === "success" && success) {
    return (
      <div ref={messageRef} role="status">
        {success(state)}
      </div>
    );
  }

  return (
    <FormStateContext value={{ state, pending }}>
      <form
        ref={formRef}
        className={className}
        noValidate
        onSubmit={(event) => {
          // Submitting manually (instead of <form action>) keeps what the visitor
          // typed in place when the server reports a validation error.
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          if (spamProtection) formData.set(STARTED_AT_FIELD, String(startedAt.current));
          startTransition(() => formAction(formData));
        }}
      >
        {spamProtection && (
          <>
            <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Leave this field empty
                <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" defaultValue="" />
              </label>
            </div>
          </>
        )}
        <div ref={messageRef}>
          {state.status === "error" && state.message && (
            <div role="alert" className="mb-5 flex items-start gap-3 rounded-lg border border-brand/40 bg-brand-tint px-4 py-3 text-sm text-brand-dark">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{state.message}</span>
            </div>
          )}
          {state.status === "success" && state.message && (
            <div role="status" className="mb-5 flex items-start gap-3 rounded-lg border border-ink/15 bg-paper px-4 py-3 text-sm text-ink">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <span>{state.message}</span>
            </div>
          )}
        </div>
        {children}
      </form>
    </FormStateContext>
  );
}

const inputBase =
  "block w-full rounded-md border bg-white px-3.5 py-2.5 text-[0.95rem] text-ink placeholder:text-muted/70 shadow-sm transition focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10 disabled:bg-paper";

function FieldShell({
  id,
  label,
  required,
  hint,
  error,
  children,
  className,
}: {
  id: string;
  label: ReactNode;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {required ? <span className="ml-0.5 text-brand" aria-hidden>*</span> : <span className="ml-1 text-xs font-normal text-muted">(optional)</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-brand">{error}</p>}
    </div>
  );
}

type BaseProps = { name: string; label: ReactNode; required?: boolean; hint?: ReactNode; className?: string };

export function TextField({ name, label, required, hint, className, ...rest }: BaseProps & Omit<ComponentProps<"input">, "name">) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <FieldShell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <input
        id={id}
        name={name}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={cn(inputBase, error ? "border-brand" : "border-line")}
        {...rest}
      />
    </FieldShell>
  );
}

export function TextAreaField({ name, label, required, hint, className, rows = 5, ...rest }: BaseProps & Omit<ComponentProps<"textarea">, "name">) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <FieldShell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <textarea
        id={id}
        name={name}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={cn(inputBase, "leading-6", error ? "border-brand" : "border-line")}
        {...rest}
      />
    </FieldShell>
  );
}

export function SelectField({
  name,
  label,
  required,
  hint,
  className,
  options,
  placeholder = "Select…",
  ...rest
}: BaseProps & Omit<ComponentProps<"select">, "name"> & { options: Array<{ value: string; label: string }>; placeholder?: string }) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <FieldShell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <select
        id={id}
        name={name}
        required={required}
        aria-invalid={Boolean(error)}
        className={cn(inputBase, "pr-8", error ? "border-brand" : "border-line")}
        {...rest}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function CheckboxGroupField({
  name,
  label,
  required,
  hint,
  className,
  options,
  defaultValues = [],
  columns = 2,
}: BaseProps & { options: Array<{ value: string; label: string }>; defaultValues?: string[]; columns?: 1 | 2 | 3 }) {
  const error = useFieldError(name);
  const cols = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3" }[columns];
  return (
    <fieldset className={className}>
      <legend className="mb-2 text-sm font-medium text-ink">
        {label}
        {required ? <span className="ml-0.5 text-brand" aria-hidden>*</span> : <span className="ml-1 text-xs font-normal text-muted">(optional)</span>}
      </legend>
      <div className={cn("grid gap-2", cols)}>
        {options.map((o) => (
          <label key={o.value} className="flex cursor-pointer items-start gap-2.5 rounded-md border border-line bg-white px-3 py-2 text-sm hover:border-ink/40 has-[:checked]:border-ink has-[:checked]:bg-paper">
            <input type="checkbox" name={name} value={o.value} defaultChecked={defaultValues.includes(o.value)} className="mt-0.5 h-4 w-4 accent-[#C61000]" />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
      {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      {error && <p className="mt-1.5 text-xs font-medium text-brand">{error}</p>}
    </fieldset>
  );
}

export function CheckboxField({ name, label, className, defaultChecked }: { name: string; label: ReactNode; className?: string; defaultChecked?: boolean }) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <div className={className}>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-ink-soft">
        <input id={id} type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-1 h-4 w-4 shrink-0 accent-[#C61000]" aria-invalid={Boolean(error)} />
        <span>{label}</span>
      </label>
      {error && <p className="mt-1.5 pl-7 text-xs font-medium text-brand">{error}</p>}
    </div>
  );
}

export function FileField({ name, label, required, hint, className, accept }: BaseProps & { accept?: string }) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <FieldShell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <input
        id={id}
        type="file"
        name={name}
        accept={accept}
        className={cn(
          "block w-full text-sm text-muted file:mr-4 file:rounded-md file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-ink-soft",
        )}
      />
    </FieldShell>
  );
}

export function SubmitButton({ children, pendingLabel = "Submitting…", className, variant = "primary" }: { children: ReactNode; pendingLabel?: string; className?: string; variant?: "primary" | "dark" }) {
  const { pending } = useContext(FormStateContext);
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md px-6 py-3 text-sm font-semibold text-white shadow-sm transition disabled:opacity-70",
        variant === "primary" ? "bg-brand hover:bg-brand-dark" : "bg-ink hover:bg-ink-soft",
        className,
      )}
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {pending ? pendingLabel : children}
    </button>
  );
}

export function SuccessPanel({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-paper p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white">
        <CheckCircle2 className="h-6 w-6" />
      </div>
      <h3 className="mt-5 text-xl font-bold">{title}</h3>
      {children && <div className="mx-auto mt-3 max-w-lg text-sm leading-6 text-ink-soft">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
