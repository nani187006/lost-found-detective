import { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  KeyRound,
  LogOut,
  PackageCheck,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { getPickupDesk } from '../agents/recoveryCoordinatorAgent';
import { AgentActivityLog } from './AgentActivityLog';

export function CampusDeskTab({
  deskSession,
  items,
  claims,
  logs = [],
  onVerifyPickupCode,
  onMarkReceivedAtDesk,
  onRevokeClaim,
  onDeskLogout,
}) {
  const [pickupCodeInput, setPickupCodeInput] = useState('');
  const [verifyFeedback, setVerifyFeedback] = useState(null);

  const normalizedInput = pickupCodeInput.trim();
  const matchedClaimPreview =
    /^\d{6}$/.test(normalizedInput)
      ? claims.find((c) => c.pickupCode === normalizedInput)
      : null;

  const matchedFoundItem = matchedClaimPreview
    ? items.find((i) => i.id === matchedClaimPreview.foundItemId)
    : null;

  const isFilteredByDesk =
    deskSession?.assignedDesk && deskSession.assignedDesk !== 'All Campus Desks';

  const pendingDropOffs = items.filter((item) => {
    if (item.type !== 'Found' || item.status === 'Collected') return false;
    if (item.custodyStatus === 'At Desk') return false;
    if (isFilteredByDesk && item.location !== deskSession.assignedDesk) return false;
    return true;
  });

  const relevantClaims = isFilteredByDesk
    ? claims.filter((c) => {
        const fItem = items.find((i) => i.id === c.foundItemId);
        return !fItem || fItem.location === deskSession.assignedDesk;
      })
    : claims;

  async function handleHandoverSubmit(e) {
    e.preventDefault();
    const res = await onVerifyPickupCode(pickupCodeInput);
    if (!res.ok) {
      setVerifyFeedback({ type: 'error', message: res.error });
      return;
    }
    setVerifyFeedback({
      type: 'success',
      message: `Code #${res.claim.pickupCode} verified! "${res.claim.itemTitle}" has been marked Collected by Owner.`,
    });
    setPickupCodeInput('');
  }

  return (
    <div className="space-y-6">
      <section
        aria-label="Campus Desk Staff Workspace Header"
        className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#171C2B] sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-teal/10 text-teal">
            <Building2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-2xl text-ink dark:text-cream">
                Campus Desk Staff Portal
              </h1>
              <span className="rounded-full bg-teal/10 px-2.5 py-0.5 text-xs font-semibold text-teal">
                {deskSession?.username}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
              Active Counter: <strong>{deskSession?.assignedDesk || 'All Campus Desks'}</strong> &bull;
              Verify owner 6-digit pickup codes and check in finder drop-offs.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDeskLogout}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-line bg-white px-4 text-xs font-semibold text-ink transition hover:bg-vermilion/10 hover:text-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign Out Desk</span>
        </button>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <section
          aria-label="Verify Owner Pickup Code"
          className="rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#171C2B] lg:col-span-6"
        >
          <div className="flex items-center gap-2 border-b border-line pb-3 dark:border-slate-800">
            <KeyRound className="h-5 w-5 text-vermilion" aria-hidden="true" />
            <div>
              <h2 className="font-serif text-xl text-ink dark:text-cream">
                Verify Owner Pickup Code
              </h2>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Enter the 6-digit code presented by the owner to confirm handover
              </p>
            </div>
          </div>

          <form onSubmit={handleHandoverSubmit} className="mt-4 space-y-4">
            <div>
              <label htmlFor="desk-pickup-code" className="mb-1.5 block text-sm font-medium text-ink dark:text-cream">
                Owner&apos;s 6-Digit Pickup Code
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  id="desk-pickup-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={pickupCodeInput}
                  onChange={(e) => {
                    setPickupCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                    setVerifyFeedback(null);
                  }}
                  placeholder="e.g., 482915"
                  className="w-full rounded-full border border-line bg-cream px-4 py-2.5 font-mono text-base tracking-widest text-ink placeholder:text-gray-400 focus:border-teal focus:outline-none dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-vermilion px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-vermilion"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Verify &amp; Mark Claimed</span>
                </button>
              </div>
            </div>

            {matchedClaimPreview && (
              <div className="rounded-xl border border-line bg-cream p-3.5 text-xs dark:border-slate-700 dark:bg-[#111520]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-teal">Matching Claim Preview</span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-ink dark:bg-[#171C2B] dark:text-cream">
                    {matchedClaimPreview.status}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  {matchedFoundItem && (
                    <img
                      src={matchedFoundItem.imageUrl}
                      alt={`Item to hand over: ${matchedFoundItem.title}`}
                      className="h-12 w-14 shrink-0 rounded-lg border border-line object-cover dark:border-slate-700"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink dark:text-cream">
                      {matchedClaimPreview.itemTitle}
                    </p>
                    <p className="text-gray-500 dark:text-slate-400">
                      Desk: {matchedClaimPreview.pickupDesk}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {verifyFeedback && (
              <div
                role="alert"
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-medium ${
                  verifyFeedback.type === 'success'
                    ? 'border-teal/30 bg-teal/10 text-ink dark:text-cream'
                    : 'border-vermilion/30 bg-vermilion/10 text-vermilion'
                }`}
              >
                {verifyFeedback.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-vermilion" aria-hidden="true" />
                )}
                <span>{verifyFeedback.message}</span>
              </div>
            )}
          </form>
        </section>

        <section
          aria-label="Finder Drop-Off Intake Queue"
          className="rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#171C2B] lg:col-span-6"
        >
          <div className="flex items-center gap-2 border-b border-line pb-3 dark:border-slate-800">
            <PackageCheck className="h-5 w-5 text-teal" aria-hidden="true" />
            <div>
              <h2 className="font-serif text-xl text-ink dark:text-cream">
                Pending Finder Drop-Offs ({pendingDropOffs.length})
              </h2>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Check in Found items when the finder hands them to your desk
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {pendingDropOffs.length === 0 ? (
              <p className="rounded-xl border border-line bg-cream p-6 text-center text-xs text-gray-500 dark:border-slate-800 dark:bg-[#111520] dark:text-slate-400">
                All reported Found items are checked in at their Campus Desk.
              </p>
            ) : (
              pendingDropOffs.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-line bg-cream p-3 dark:border-slate-800 dark:bg-[#111520] sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={item.imageUrl}
                      alt={`Pending drop-off item: ${item.title}`}
                      className="h-12 w-14 shrink-0 rounded-lg border border-line object-cover dark:border-slate-700"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink dark:text-cream">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-gray-500 dark:text-slate-400">
                        Expected: {getPickupDesk(item.location)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onMarkReceivedAtDesk(item.id)}
                    className="shrink-0 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ink dark:bg-cream dark:text-ink"
                  >
                    Mark Received at Desk
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <section
        aria-label="Campus Desk Claims Ledger"
        className="rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#171C2B]"
      >
        <div className="mb-4 flex items-center gap-2 border-b border-line pb-3 dark:border-slate-800">
          <ClipboardCheck className="h-5 w-5 text-teal" aria-hidden="true" />
          <div>
            <h2 className="font-serif text-xl text-ink dark:text-cream">
              Claims Handover Ledger ({relevantClaims.length})
            </h2>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Track verified owner claims waiting for pickup and completed handovers
            </p>
          </div>
        </div>

        {relevantClaims.length === 0 ? (
          <p className="rounded-xl border border-line bg-cream p-6 text-center text-xs text-gray-500 dark:border-slate-800 dark:bg-[#111520] dark:text-slate-400">
            No approved claims yet.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relevantClaims.map((claim) => {
              const isCollected = claim.status === 'Collected';
              const isRevoked = claim.status === 'Revoked';
              const isExpired =
                !isCollected &&
                !isRevoked &&
                claim.expiresAt &&
                Date.now() > new Date(claim.expiresAt).getTime();

              return (
                <article
                  key={claim.id}
                  className="flex flex-col justify-between rounded-xl border border-line bg-cream p-4 dark:border-slate-800 dark:bg-[#111520]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-base font-bold tracking-wider text-ink dark:text-cream">
                        #{claim.pickupCode}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isCollected
                            ? 'bg-teal/15 text-teal'
                            : isRevoked || isExpired
                              ? 'bg-vermilion/15 text-vermilion'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {isCollected
                          ? 'Claimed by Owner'
                          : isRevoked
                            ? 'Revoked'
                            : isExpired
                              ? 'Expired'
                              : 'Awaiting Pickup'}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-sm font-semibold text-ink dark:text-cream">
                      {claim.itemTitle}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">{claim.pickupDesk}</p>
                    {claim.expiresAt && !isCollected && !isRevoked && (
                      <p className="mt-1 text-[11px] text-gray-400">
                        Expires: {new Date(claim.expiresAt).toLocaleString()}
                      </p>
                    )}
                    {isCollected && claim.collectedAt && (
                      <p className="mt-1.5 text-[11px] font-medium text-teal">
                        Handed over {new Date(claim.collectedAt).toLocaleString()}
                      </p>
                    )}
                  </div>

                  {!isCollected && !isRevoked && typeof onRevokeClaim === 'function' && (
                    <div className="mt-3 flex justify-end border-t border-line pt-2 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => onRevokeClaim(claim.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-medium text-ink transition hover:text-vermilion focus:outline-none focus:ring-2 focus:ring-vermilion dark:border-slate-700 dark:bg-[#171C2B] dark:text-cream"
                      >
                        <XCircle className="h-3 w-3" aria-hidden="true" />
                        <span>Revoke Claim</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Staff-Only Live Multi-Agent Activity Audit Log */}
      <AgentActivityLog logs={logs} claims={claims} items={items} />
    </div>
  );
}
