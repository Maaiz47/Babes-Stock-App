'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Archive, Loader2, RefreshCw, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * The switch from two stock counts to one.
 *
 * Items the stocktake never reached are ARCHIVED rather than deleted, so this
 * is recoverable: the heavy type-the-number ceremony an irreversible delete
 * deserved would be theatre here. It still previews first and still lists what
 * is about to be put away — archiving several hundred items unexpectedly is
 * worth a second look even when nothing is destroyed.
 */

interface Preview {
  total: number;
  willKeep: number;
  willChangeQty: number;
  willArchive: number;
  archiveSample: { stock_number: string; name: string; quantity: number; location: string | null }[];
}

export function ConsolidateStocktake() {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showList, setShowList] = useState(false);
  const [applying, setApplying] = useState(false);
  const [done, setDone] = useState<{ updated: number; archived: number } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/stock/consolidate');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Could not load the preview');
      setPreview(json.preview);
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }, []);

  // Deferred a tick so the fetch is not kicked off synchronously inside the
  // effect, which trips react-hooks/set-state-in-effect via the setLoading in
  // `load`. Behaviourally identical — the preview still loads on mount.
  useEffect(() => {
    const id = setTimeout(load, 0);
    return () => clearTimeout(id);
  }, [load]);

  const apply = async () => {
    if (!preview) return;
    setApplying(true);
    setError('');
    try {
      const res = await fetch('/api/stock/consolidate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: true, expect_archive: preview.willArchive }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'That did not go through');
      setDone({ updated: json.updated, archived: json.archived });
      setPreview(null);
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
      load();
    } finally {
      setApplying(false);
    }
  };

  if (done) {
    return (
      <section className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
          <Check size={15} /> Stocktake applied
        </h2>
        <p className="mt-2 text-xs text-gray-300">
          <strong className="font-mono">{done.updated}</strong> items now use the counted figure as
          their stock count. <strong className="font-mono">{done.archived}</strong> items the count
          never reached were archived.
        </p>
        <p className="mt-1.5 text-[11px] text-gray-500">
          Nothing was deleted. The archived items are on the stock screen under{' '}
          <strong className="text-gray-400">Archived</strong>, and can be restored at any time.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-amber-500/25 bg-amber-500/[0.04] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-300">
            <AlertTriangle size={15} /> Apply stocktake — one count only
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-gray-400">
            Makes the counted figure the stock count for every item that has one, and{' '}
            <strong className="text-sky-300">archives</strong> every item the count never reached.
            Archived items are kept in full and can be restored. Run this after a full count.
          </p>
        </div>
        <Button variant="ghost" size="icon" onClick={load} title="Refresh the preview" disabled={loading}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </Button>
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      )}

      {loading && !preview && (
        <p className="mt-3 flex items-center gap-2 text-xs text-gray-500">
          <Loader2 size={13} className="animate-spin" /> Checking what would change…
        </p>
      )}

      {preview && (
        <>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Stat label="Items now" value={preview.total} tone="neutral" />
            <Stat label="Kept" value={preview.willKeep} tone="good" />
            <Stat label="Archived" value={preview.willArchive} tone="warn" />
          </div>
          <p className="mt-2 text-[11px] text-gray-500">
            Of the {preview.willKeep} kept, {preview.willChangeQty} have a stock number that will
            change to match what was counted.
          </p>

          {preview.willArchive > 0 && (
            <>
              <button
                type="button"
                onClick={() => setShowList((v) => !v)}
                className="mt-2.5 text-xs text-amber-300 underline decoration-dotted underline-offset-2"
              >
                {showList ? 'Hide' : 'Show'} what would be archived
                {preview.archiveSample.length < preview.willArchive &&
                  ` (first ${preview.archiveSample.length})`}
              </button>
              {showList && (
                <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-white/8 bg-black/20">
                  {preview.archiveSample.map((it) => (
                    <div
                      key={it.stock_number + it.name}
                      className="flex items-baseline justify-between gap-3 border-b border-white/5 px-3 py-1.5 text-[11px] last:border-b-0"
                    >
                      <span className="min-w-0 truncate text-gray-300">
                        <span className="font-mono text-gray-500">{it.stock_number}</span> {it.name}
                      </span>
                      <span className="shrink-0 font-mono text-gray-500 tabular-nums">
                        qty {it.quantity}
                        {it.location ? ` · ${it.location}` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/8 pt-3">
            <p className="text-[11px] text-gray-500">
              Reversible — archived items keep everything and can be restored.
            </p>
            <Button disabled={applying} onClick={apply}>
              {applying ? <Loader2 size={14} className="animate-spin" /> : <Archive size={14} />}
              {applying ? 'Applying…' : 'Apply stocktake'}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: 'neutral' | 'good' | 'warn' }) {
  return (
    <div className="rounded-lg border border-white/8 bg-white/[0.03] px-3 py-2">
      <p className="text-[10px] uppercase tracking-wide text-gray-500">{label}</p>
      <p
        className={
          'mt-0.5 font-mono text-xl font-bold tabular-nums ' +
          (tone === 'warn' ? 'text-sky-400' : tone === 'good' ? 'text-emerald-400' : 'text-white')
        }
      >
        {value}
      </p>
    </div>
  );
}
