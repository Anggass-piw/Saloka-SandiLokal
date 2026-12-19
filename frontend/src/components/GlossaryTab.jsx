"use client";

import { useEffect, useState } from "react";
import { BookOpen, RefreshCw, Search, X } from "lucide-react";
import { api } from "@/lib/api";
import { cx, riskMeta } from "@/lib/format";
import { Card, EmptyState, ErrorNote, LoadingRow, PageHeading } from "./ui";

export default function GlossaryTab() {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    const timer = setTimeout(() => {
      api
        .getGlossary(query.trim())
        .then((data) => {
          if (!cancelled) setItems(Array.isArray(data) ? data : []);
        })
        .catch((requestError) => {
          if (!cancelled) {
            setItems([]);
            setError(requestError.message || "Glosarium belum dapat dimuat.");
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="animate-fadeUp">
      <PageHeading
        eyebrow="Ensiklopedia konteks lokal"
        title="SandiPedia"
        description="Jelajahi istilah, ungkapan, dan makna pragmatis yang bisa berbeda bergantung pada konteks pemakaian."
        right={
          <span className="inline-flex items-center gap-2 rounded-xl border border-sand-200 bg-white px-3.5 py-2.5 text-xs font-bold text-stone-500 shadow-sm">
            <BookOpen className="h-4 w-4 text-clay" /> {items.length} istilah
          </span>
        }
      />

      <div className="mb-5 flex items-center gap-3 rounded-2xl border border-sand-200 bg-white px-4 py-3 shadow-sm focus-within:border-brand-light focus-within:ring-4 focus-within:ring-brand-soft">
        <Search className="h-4 w-4 shrink-0 text-stone-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari istilah, wilayah, atau makna…"
          className="w-full bg-transparent text-sm font-medium text-brand-navy outline-none placeholder:text-stone-400"
          aria-label="Cari istilah SandiPedia"
        />
        {query ? (
          <button type="button" onClick={() => setQuery("")} aria-label="Hapus pencarian" className="rounded-lg p-1 text-stone-400 hover:bg-sand-100 hover:text-brand-navy">
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <ErrorNote className="mb-4">{error}</ErrorNote>

      {loading ? (
        <LoadingRow label="Memuat glosarium…" />
      ) : items.length === 0 && !error ? (
        <EmptyState
          icon={Search}
          title="Istilah belum ditemukan"
          description="Coba kata kunci lain atau hapus pencarian untuk melihat seluruh istilah yang tersedia."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const meta = riskMeta(item.risk_level);
            return (
              <article
                key={item.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-sand-200/80 bg-white shadow-sm transition hover:-translate-y-1 hover:border-brand-light hover:shadow-lift"
              >
                <div className={cx("h-1.5 w-full", meta.bar)} />
                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-lg font-black tracking-tight text-brand-navy">“{item.term}”</h4>
                      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-stone-400">{item.region_or_group}</p>
                    </div>
                    <span className={cx("shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold", meta.pill)}>
                      {item.risk_level}
                    </span>
                  </div>
                  <div className="mt-4 border-t border-sand-100 pt-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Arti harfiah</p>
                    <p className="mt-1 text-xs leading-5 text-stone-600">{item.literal_meaning}</p>
                  </div>
                  <div className="mt-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Makna pragmatis</p>
                    <p className="mt-1 text-xs leading-5 text-stone-700">{item.pragmatic_meaning}</p>
                  </div>
                  <div className="mt-auto space-y-2 pt-4">
                    <div className="rounded-xl bg-emerald-50 px-3 py-2.5 text-[11px] leading-5 text-emerald-800">
                      <strong>Contoh tepat:</strong> {item.good_example}
                    </div>
                    <div className="rounded-xl bg-rose-50 px-3 py-2.5 text-[11px] leading-5 text-rose-800">
                      <strong>Contoh berisiko:</strong> {item.bad_example}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
