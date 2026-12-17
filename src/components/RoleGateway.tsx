import { BookOpen, Feather, LogIn, ShieldCheck, Sparkles, Trophy, User } from 'lucide-react';
import { UserRole } from '../types';
import { AuthUserSummary } from '../lib/firebase';

interface RoleGatewayProps {
  currentUser: AuthUserSummary | null;
  onOpenAuth: () => void;
  onSelectRole: (role: UserRole) => void;
}

export function RoleGateway({
  currentUser,
  onOpenAuth,
  onSelectRole,
}: RoleGatewayProps) {
  return (
    <div className="gateway-hero">
      <div style={{ maxWidth: 880, width: '100%' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            flexWrap: 'wrap',
            marginBottom: 18,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <div className="brand-mark" style={{ width: 46, height: 46, flexShrink: 0 }}>
              <Feather size={22} />
            </div>
            <div>
              <span className="badge badge-idea gateway-badge" style={{ marginBottom: 6 }}>
                <Trophy size={13} style={{ flexShrink: 0 }} /> Monthly Creator Rewards • Private Payout via Invoice
              </span>
              <h1 className="font-display" style={{ margin: 0, fontSize: 'clamp(1.75rem, 4vw, 2.8rem)' }}>
                Welcome to Inkline
              </h1>
            </div>
          </div>

          <button type="button" className="btn btn-primary" onClick={onOpenAuth}>
            {currentUser ? (
              <>
                <User size={15} /> {currentUser.displayName} ({currentUser.providerLabel})
              </>
            ) : (
              <>
                <LogIn size={15} /> Sign In (Google / Gmail)
              </>
            )}
          </button>
        </div>

        <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', maxWidth: 660, lineHeight: 1.6 }}>
          A global home for creators and readers to publish <strong>Manga</strong>,{' '}
          <strong>Novels</strong>, and <strong>Story Ideas</strong>. Watch just 1 ad per chapter or
          download—Top Popular and Top Rated creators receive month-end rewards privately via
          official invoice.
        </p>

        <div className="gateway-grid">
          <button
            type="button"
            className="gateway-choice"
            onClick={() => onSelectRole('reader')}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-manga">
                <BookOpen size={14} /> READER MODE
              </span>
              <Sparkles size={18} color="var(--text)" />
            </div>
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.45rem' }}>
              Open as Reader
            </h2>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.94rem', lineHeight: 1.55 }}>
              Browse global manga, novels, and story pitches sorted by genre, popularity, and
              rating. Unlock chapters or offline downloads by watching 1 short ad.
            </p>
            <div style={{ marginTop: 'auto', paddingTop: 8, color: 'var(--text)', fontWeight: 700 }}>
              Start Reading →
            </div>
          </button>

          <button
            type="button"
            className="gateway-choice"
            onClick={() => onSelectRole('writer')}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-idea">
                <Feather size={14} /> EDITOR DASHBOARD
              </span>
              <Trophy size={18} color="var(--text)" />
            </div>
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.45rem' }}>
              Open as Editor / Writer
            </h2>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.94rem', lineHeight: 1.55 }}>
              Access your Creator Dashboard to publish manga, novels, or story ideas, track views
              and ad unlocks, and manage all your creations.
            </p>
            <div style={{ marginTop: 'auto', paddingTop: 8, color: 'var(--text)', fontWeight: 700 }}>
              Open Editor Dashboard →
            </div>
          </button>
        </div>

        <div
          style={{
            marginTop: 22,
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px 18px',
            color: 'var(--text-muted)',
            fontSize: '0.84rem',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'flex-start', gap: 6 }}>
            <ShieldCheck size={16} color="var(--emerald)" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>1 Ad = 1 Chapter View or 1 Download (no repeat ads on unlocked chapters)</span>
          </span>
          <span>Switch between Reader &amp; Writer anytime in Settings</span>
        </div>
      </div>
    </div>
  );
}
