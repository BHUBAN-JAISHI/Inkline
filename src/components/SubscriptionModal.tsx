import { Check, Crown, Sparkles, X } from 'lucide-react';

interface SubscriptionModalProps {
  isPlusSubscriber: boolean;
  plusExpiresAt: string | null;
  onActivatePlus: () => void;
  onCancelPlus: () => void;
  onClose: () => void;
}

export function SubscriptionModal({
  isPlusSubscriber,
  plusExpiresAt,
  onActivatePlus,
  onCancelPlus,
  onClose,
}: SubscriptionModalProps) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span className="badge badge-plus">
            <Crown size={14} /> INKLINE PLUS MEMBERSHIP
          </span>
          <button type="button" className="btn btn-ghost icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <h2 className="font-display" style={{ margin: '0 0 8px', fontSize: '1.55rem' }}>
          Unlimited Views &amp; Downloads for ₹29/month
        </h2>
        <p style={{ margin: '0 0 18px', color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: 1.55 }}>
          Read every manga, novel, and idea without watching ads—while keeping Inkline sustainable
          so <strong>100% of ad revenue</strong> continues going directly to top creators.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 12,
            marginBottom: 20,
          }}
        >
          <div
            style={{
              padding: 16,
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border)',
              background: 'var(--surface-elevated)',
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Free Reader</div>
            <div className="font-display" style={{ fontSize: '1.35rem', marginBottom: 10 }}>
              ₹0 <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>/ forever</span>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.7 }}>
              <li>1 ad unlocks 1 chapter view</li>
              <li>1 ad unlocks 1 chapter download</li>
              <li>Zero mid-chapter interruptions</li>
            </ul>
          </div>

          <div
            style={{
              padding: 16,
              borderRadius: 'var(--radius-md)',
              border: '2px solid var(--emerald)',
              background: 'var(--emerald-soft)',
            }}
          >
            <div style={{ fontWeight: 700, color: 'var(--emerald)', marginBottom: 6 }}>
              Inkline Plus
            </div>
            <div className="font-display" style={{ fontSize: '1.35rem', marginBottom: 10 }}>
              ₹29 <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>/ 30 days</span>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem', lineHeight: 1.7 }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Check size={14} color="var(--emerald)" /> Unlimited ad-free views
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Check size={14} color="var(--emerald)" /> Unlimited offline downloads
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Check size={14} color="var(--emerald)" /> Supporter badge on ratings
              </li>
            </ul>
          </div>
        </div>

        {isPlusSubscriber ? (
          <div
            style={{
              padding: 14,
              borderRadius: 'var(--radius-sm)',
              background: 'var(--emerald-soft)',
              border: '1px solid var(--emerald)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontWeight: 700, color: 'var(--emerald)' }}>Inkline Plus is Active</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Valid until {plusExpiresAt ? new Date(plusExpiresAt).toLocaleDateString() : 'Next month'}
              </div>
            </div>
            <button type="button" className="btn" onClick={onCancelPlus}>
              Switch Back to Free (Test Ad-Gate)
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-gold"
            style={{ width: '100%', padding: '12px 18px', fontSize: '0.96rem' }}
            onClick={onActivatePlus}
          >
            <Sparkles size={17} /> Activate Inkline Plus — ₹29 / Month (Demo)
          </button>
        )}
      </div>
    </div>
  );
}
