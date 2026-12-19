"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, RefreshCw, X } from "lucide-react";
import { cx, supportMeta } from "@/lib/format";

export function Eyebrow({ children, className }) {
  return (
    <p className={cx("text-[11px] font-bold uppercase tracking-[0.16em] text-stone-400", className)}>
      {children}
    </p>
  );
}

export function StatusPill({ status, className, short = false }) {
  const meta = supportMeta(status);
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold leading-none",
        meta.pill,
        className
      )}
      title={meta.label}
    >
      <span className={cx("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {short ? meta.short : meta.label}
    </span>
  );
}

export function Card({ children, className, as: Tag = "div", ...rest }) {
  return (
    <Tag
      className={cx(
        "rounded-3xl border border-sand-200/80 bg-white shadow-card",
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center rounded-3xl border border-dashed border-sand-300 bg-white/70 px-6 py-10 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand-navy">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-extrabold text-brand-navy">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-stone-500">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function LoadingRow({ label }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-14 text-sm font-semibold text-stone-500">
      <RefreshCw className="h-4 w-4 animate-spin text-brand-navy" />
      {label}
    </div>
  );
}

export function ErrorNote({ children, className }) {
  if (!children) return null;
  return (
    <div
      role="alert"
      className={cx(
        "flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs leading-5 text-rose-700",
        className
      )}
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export function PageHeading({ eyebrow, title, description, right }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="mt-1.5 text-2xl font-black tracking-tight text-brand-navy sm:text-3xl">{title}</h2>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500">{description}</p>
        ) : null}
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}

export function SectionTabs({ items, value, onChange, className }) {
  return (
    <div
      className={cx(
        "scrollbar-none flex gap-1.5 overflow-x-auto rounded-2xl border border-sand-200 bg-white/80 p-1.5",
        className
      )}
      role="tablist"
    >
      {items.map(({ id, label, icon: Icon, count }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(id)}
            className={cx(
              "inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition",
              active
                ? "bg-brand-navy text-white shadow-md shadow-brand-navy/20"
                : "text-stone-500 hover:bg-sand-100 hover:text-brand-navy"
            )}
          >
            {Icon ? <Icon className="h-4 w-4" /> : null}
            {label}
            {typeof count === "number" ? (
              <span
                className={cx(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none",
                  active ? "bg-white/20 text-white" : "bg-sand-100 text-stone-500"
                )}
              >
                {count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open || !mounted) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-brand-navy/45 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full animate-sheetUp flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-w-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3 border-b border-sand-200 px-5 py-4 sm:px-6">
          <h3 className="truncate text-base font-extrabold text-brand-navy sm:text-lg">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-xl border border-sand-200 p-2 text-stone-500 transition hover:bg-sand-100 hover:text-brand-navy"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer ? (
          <div className="border-t border-sand-200 bg-sand-50 px-5 py-3.5 sm:px-6">{footer}</div>
        ) : null}
      </div>
    </div>,
    document.body
  );
}

export function Field({ label, htmlFor, hint, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-bold text-stone-700">
        {label}
      </label>
      {children}
      {hint ? <p className="mt-1.5 text-[11px] leading-5 text-stone-400">{hint}</p> : null}
    </div>
  );
}

export const inputClass =
  "w-full rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5 text-sm font-medium text-brand-navy outline-none transition placeholder:text-stone-400 focus:border-brand-light focus:bg-white focus:ring-4 focus:ring-brand-soft";

export const selectClass = inputClass;
