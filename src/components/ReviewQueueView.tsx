import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  XCircle,
} from 'lucide-react';
import { Work } from '../types';

interface ReviewQueueViewProps {
  reviewerUid: string;
  works: Work[];
  onOpenWork: (work: Work) => void;
  onClaimWork: (workId: string) => Promise<void>;
  onReleaseWork: (workId: string) => Promise<void>;
  onModerateWork: (params: {
    workId: string;
    decision: 'approved' | 'rejected' | 'changes_requested';
    reason?: string;
    copyrightChecked: boolean;
    ownershipChecked: boolean;
    nsfwChecked: boolean;
  }) => Promise<void>;
}

const PRESET_REASONS = [
  'Copyright / Stolen or Duplicate Content',
  'NSFW / Explicit or Prohibited Content',
  'Not Manga / Off-Topic Upload',
  'Spam or Incomplete Submission',
];

export function ReviewQueueView({
  reviewerUid,
  works,
  onOpenWork,
  onClaimWork,
  onReleaseWork,
  onModerateWork,
}: ReviewQueueViewProps) {
  const [checksByWork, setChecksByWork] = useState<
    Record<string, { copyright: boolean; ownership: boolean; nsfw: boolean }>
  >({});
  const [reasonByWork, setReasonByWork] = useState<Record<string, string>>({});
  const [busyWorkId, setBusyWorkId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const pendingWorks = works.filter(
    (w) => (w.moderationStatus ?? 'approved') === 'pending_review'
  );
  const reviewedWorks = works.filter((w) => w.moderationStatus && w.moderationStatus !== 'pending_review');

  const getChecks = (workId: string) =>
    checksByWork[workId] ?? { copyright: false, ownership: false, nsfw: false };

  const setCheck = (
    workId: string,
    field: 'copyright' | 'ownership' | 'nsfw',
    value: boolean
  ) => {
    setChecksByWork((prev) => ({
      ...prev,
      [workId]: {
        ...(prev[workId] ?? { copyright: false, ownership: false, nsfw: false }),
        [field]: value,
      },
    }));
  };

  const runAction = async (workId: string, fn: () => Promise<void>) => {
    setActionError(null);
    setBusyWorkId(workId);
    try {
      await fn();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Moderation action failed.');
    } finally {
      setBusyWorkId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card" style={{ padding: 22 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            marginBottom: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={20} color="var(--text)" />
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.35rem' }}>
              Team Verification Queue ({pendingWorks.length})
            </h2>
          </div>
          <span className="badge badge-idea">2–5 Member Review Team</span>
        </div>
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.55 }}>
          Screen submissions for stolen/duplicate manga, non-manga uploads, and NSFW material before
          they appear in Explore. Approving an upload is preliminary screening only—all legal and
          copyright liability remains strictly with the uploading creator.
        </p>

        {actionError && (
          <div
            style={{
              marginTop: 12,
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-elevated)',
              border: '1px solid var(--text)',
              fontSize: '0.84rem',
              fontWeight: 600,
            }}
          >
            {actionError}
          </div>
        )}
      </div>

      {pendingWorks.length === 0 ? (
        <div className="card" style={{ padding: 34, textAlign: 'center', color: 'var(--text-muted)' }}>
          <CheckCircle2 size={28} color="var(--text)" style={{ marginBottom: 8 }} />
          <div className="font-display" style={{ fontSize: '1.1rem', color: 'var(--text)', fontWeight: 700 }}>
            All Submissions Reviewed
          </div>
          <p style={{ margin: '6px 0 0', fontSize: '0.88rem' }}>
            New manga, novel, and idea uploads awaiting verification will appear here automatically.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {pendingWorks.map((work) => {
            const checks = getChecks(work.id);
            const allChecked = checks.copyright && checks.ownership && checks.nsfw;
            const reason = reasonByWork[work.id] ?? '';
            const claimedByMe = work.claimedBy === reviewerUid;
            const claimedByOther = Boolean(work.claimedBy && work.claimedBy !== reviewerUid);
            const isBusy = busyWorkId === work.id;

            return (
              <div
                key={work.id}
                className="card"
                style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 6 }}>
                      <span className={`badge badge-${work.format}`}>{work.format.toUpperCase()}</span>
                      <span className="badge badge-idea">{work.genre}</span>
                      <span className="badge badge-manga">PENDING REVIEW</span>
                    </div>
                    <h3 className="font-display" style={{ margin: '0 0 4px', fontSize: '1.18rem' }}>
                      {work.title}
                    </h3>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      Creator: <strong>{work.author}</strong> ({work.authorCountry}) •{' '}
                      {work.chapters.length} chapter(s)
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="btn" onClick={() => onOpenWork(work)}>
                      <Eye size={14} /> Inspect Pages / Text
                    </button>

                    {claimedByMe ? (
                      <button
                        type="button"
                        className="btn"
                        disabled={isBusy}
                        onClick={() => runAction(work.id, () => onReleaseWork(work.id))}
                      >
                        <Unlock size={14} /> Release Claim
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={`btn ${claimedByOther ? '' : 'btn-primary'}`}
                        disabled={isBusy || claimedByOther}
                        onClick={() => runAction(work.id, () => onClaimWork(work.id))}
                      >
                        <Lock size={14} /> {claimedByOther ? 'Claimed by Teammate' : 'Claim Review'}
                      </button>
                    )}
                  </div>
                </div>

                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
                  {work.synopsis}
                </p>

                {work.ownershipProof && (
                  <div
                    style={{
                      padding: '9px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--surface-elevated)',
                      border: '1px solid var(--border)',
                      fontSize: '0.82rem',
                      wordBreak: 'break-word',
                    }}
                  >
                    <strong>Creator Ownership Proof / Link:</strong> {work.ownershipProof}
                  </div>
                )}

                {work.duplicateWarning && (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--surface-elevated)',
                      border: '2px solid var(--text)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8,
                      fontSize: '0.84rem',
                      fontWeight: 600,
                    }}
                  >
                    <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>Duplicate / Copyright Flag: {work.duplicateWarning}</span>
                  </div>
                )}

                {/* Mandatory 3-Point Reviewer Checklist */}
                <div
                  style={{
                    padding: 14,
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--surface-elevated)',
                    border: '1px solid var(--border-strong)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    fontSize: '0.84rem',
                  }}
                >
                  <div className="font-display" style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                    Reviewer Verification Checklist (Required Before Approval)
                  </div>

                  {[
                    {
                      key: 'copyright' as const,
                      label: 'Checked for copyright infringement, copied panels, or stolen manga.',
                    },
                    {
                      key: 'ownership' as const,
                      label: 'Confirmed valid format (Manga / Novel / Story Idea) and creator details.',
                    },
                    {
                      key: 'nsfw' as const,
                      label: 'Confirmed zero NSFW, explicit pornography, or prohibited content.',
                    },
                  ].map((item) => (
                    <label
                      key={item.key}
                      style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer' }}
                    >
                      <input
                        type="checkbox"
                        checked={checks[item.key]}
                        onChange={(e) => setCheck(work.id, item.key, e.target.checked)}
                        style={{
                          marginTop: 2,
                          width: 17,
                          height: 17,
                          flexShrink: 0,
                          accentColor: '#0A0A0A',
                        }}
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}

                  <div
                    style={{
                      marginTop: 4,
                      paddingTop: 8,
                      borderTop: '1px solid var(--border)',
                      fontSize: '0.78rem',
                      color: 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 6,
                    }}
                  >
                    <ShieldAlert size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>
                      Screening Disclaimer: Approving does NOT mean Inkline claims or verifies legal
                      copyright. If a third party sues over copied content, all fault and liability
                      remain strictly with the uploading creator.
                    </span>
                  </div>
                </div>

                {/* Quick Rejection Reasons + Decision Buttons */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="chip-row">
                    {PRESET_REASONS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className={`chip ${reason === preset ? 'active' : ''}`}
                        onClick={() =>
                          setReasonByWork((prev) => ({ ...prev, [work.id]: preset }))
                        }
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <input
                    className="input"
                    value={reason}
                    onChange={(e) =>
                      setReasonByWork((prev) => ({ ...prev, [work.id]: e.target.value }))
                    }
                    placeholder="Reason if rejecting or requesting changes (e.g., Stolen art / NSFW on page 3)..."
                  />

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={isBusy || !allChecked || claimedByOther}
                      onClick={() =>
                        runAction(work.id, () =>
                          onModerateWork({
                            workId: work.id,
                            decision: 'approved',
                            copyrightChecked: checks.copyright,
                            ownershipChecked: checks.ownership,
                            nsfwChecked: checks.nsfw,
                          })
                        )
                      }
                    >
                      <CheckCircle2 size={15} /> Approve &amp; Publish
                    </button>

                    <button
                      type="button"
                      className="btn"
                      disabled={isBusy || !reason.trim() || claimedByOther}
                      onClick={() =>
                        runAction(work.id, () =>
                          onModerateWork({
                            workId: work.id,
                            decision: 'changes_requested',
                            reason: reason.trim(),
                            copyrightChecked: checks.copyright,
                            ownershipChecked: checks.ownership,
                            nsfwChecked: checks.nsfw,
                          })
                        )
                      }
                    >
                      Request Changes
                    </button>

                    <button
                      type="button"
                      className="btn"
                      disabled={isBusy || !reason.trim() || claimedByOther}
                      onClick={() =>
                        runAction(work.id, () =>
                          onModerateWork({
                            workId: work.id,
                            decision: 'rejected',
                            reason: reason.trim(),
                            copyrightChecked: checks.copyright,
                            ownershipChecked: checks.ownership,
                            nsfwChecked: checks.nsfw,
                          })
                        )
                      }
                    >
                      <XCircle size={15} /> Reject Upload
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {reviewedWorks.length > 0 && (
        <div className="card" style={{ padding: 20 }}>
          <h3 className="font-display" style={{ margin: '0 0 10px', fontSize: '1.05rem' }}>
            Recently Reviewed ({reviewedWorks.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {reviewedWorks.slice(0, 8).map((work) => (
              <div
                key={work.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-elevated)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                  fontSize: '0.84rem',
                }}
              >
                <div>
                  <strong>{work.title}</strong>{' '}
                  <span style={{ color: 'var(--text-muted)' }}>by {work.author}</span>
                  {work.rejectionReason && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      Note: {work.rejectionReason}
                    </div>
                  )}
                </div>
                <span className="badge badge-idea">
                  {(work.moderationStatus ?? 'approved').replace('_', ' ').toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
