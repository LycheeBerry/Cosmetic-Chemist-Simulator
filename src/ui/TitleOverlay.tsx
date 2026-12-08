import { FlaskConical, Briefcase, Sparkles, Check } from 'lucide-react';
import { useLabStore } from '../store/useLabStore';
import { Portrait } from './Portrait';

export function TitleOverlay() {
  const quickSkip = useLabStore((s) => s.quickSkipAirlock);
  const setQuickSkip = useLabStore((s) => s.setQuickSkipAirlock);
  const startGame = useLabStore((s) => s.startGame);
  const lastMode = useLabStore((s) => s.gameMode);

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center">
      <div className="pointer-events-auto ml-[6vw] w-[380px] max-w-[calc(100vw-2rem)] panel p-7">
        <div className="mb-1 flex items-center gap-2 text-rose">
          <FlaskConical className="h-5 w-5" />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em]">Contract Formulation Studio</span>
        </div>
        <h1 className="text-[34px] font-extrabold leading-tight tracking-tight text-ink">
          Atelier <span className="text-rose">R&amp;D</span>
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Accept brand commissions, formulate at the bench, verify in QC, and ship your Certificate of Analysis.
        </p>

        <div className="mt-5 flex items-center gap-3 rounded-xl border border-line bg-blush p-3">
          <Portrait ppe={false} className="h-16 w-16 shrink-0 rounded-xl border border-line" />
          <div className="min-w-0">
            <div className="text-sm font-bold text-ink">Lead R&amp;D Chemist</div>
            <div className="font-mono text-[11px] text-muted">PPE: street clothes · Tier 1</div>
          </div>
        </div>

        <div className="mt-5 space-y-2.5">
          <button
            onClick={() => startGame('CAREER')}
            className="flex w-full items-center gap-3 rounded-xl bg-rose px-4 py-3 text-left font-semibold text-white shadow-md shadow-rose/30 transition hover:brightness-105 active:scale-[0.99]"
          >
            <Briefcase className="h-5 w-5" />
            <span className="flex-1">Start Career Studio</span>
            {lastMode === 'CAREER' && <span className="font-mono text-[10px] opacity-80">LAST</span>}
          </button>
          <button
            onClick={() => startGame('SANDBOX')}
            className="flex w-full items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 text-left font-semibold text-ink transition hover:border-rose hover:text-rose active:scale-[0.99]"
          >
            <Sparkles className="h-5 w-5 text-bunsen" />
            <span className="flex-1">Open Formulation Sandbox</span>
            {lastMode === 'SANDBOX' && <span className="font-mono text-[10px] text-muted">LAST</span>}
          </button>
        </div>

        <label className="mt-4 flex cursor-pointer select-none items-center gap-2.5 text-sm text-ink">
          <input
            type="checkbox"
            className="peer sr-only"
            checked={quickSkip}
            onChange={(e) => setQuickSkip(e.target.checked)}
          />
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-md border transition peer-focus-visible:ring-2 peer-focus-visible:ring-rose/40 ${
              quickSkip ? 'border-rose bg-rose text-white' : 'border-line bg-white'
            }`}
          >
            {quickSkip && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
          </span>
          Quick-Skip Airlock
          <span className="text-xs text-muted">(start gowned in the lab)</span>
        </label>
      </div>
    </div>
  );
}
