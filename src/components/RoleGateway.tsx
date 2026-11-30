import { BookOpen, Feather, LogIn, ShieldCheck, Sparkles, Trophy, User } from 'lucide-react';
import { UserRole } from '../types';
import { formatInr } from '../utils/storage';
import { AuthUserSummary } from '../lib/firebase';

interface RoleGatewayProps {
  adPoolInr: number;
  currentUser: AuthUserSummary | null;
  onOpenAuth: () => void;
  onSelectRole: (role: UserRole) => void;
}

export function RoleGateway({
  adPoolInr,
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="brand-mark" style={{ width: 46, height: 46 }}>
              <Feather size={22} />
            </div>
            <div>
              <span className="badge badge-idea" style={{ marginBottom: 4 }}>
                <Trophy size={13} /> Month-End Pool: {formatInr(adPoolInr)} (100% Ad Earnings)
              </span>
              <h1 className="font-display" style={{ margin: 0, fontSize: 'clamp(1.9rem, 4vw, 2.8rem)' }}>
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
          download—and 100% of ad revenue goes straight to the month’s Top Popular &amp; Top Rated
          series.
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
              rating. Unlock chapters or offline downloads with 1 ad—or go unlimited for ₹29/month.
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
                <Feather size={14} /> WRITER STUDIO
              </span>
              <Trophy size={18} color="var(--text)" />
            </div>
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.45rem' }}>
              Open as Writer
            </h2>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.94rem', lineHeight: 1.55 }}>
              Upload your manga chapters, novels, or story ideas to readers worldwide. Compete for
              the month-end 50/50 prize pool across Top 3 Popular and Top 3 Rated works.
            </p>
            <div style={{ marginTop: 'auto', paddingTop: 8, color: 'var(--text)', fontWeight: 700 }}>
              Open Creator Studio →
            </div>
          </button>
        </div>

        <div
          style={{
            marginTop: 22,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 16,
            color: 'var(--text-muted)',
            fontSize: '0.84rem',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={16} color="var(--emerald)" /> 1 Ad = 1 Chapter View or 1 Download (no repeat ads on unlocked chapters)
          </span>
          <span>• Switch between Reader &amp; Writer anytime</span>
        </div>
      </div>
    </div>
  );
}
