import {
  BookOpen,
  Crown,
  ExternalLink,
  Feather,
  HelpCircle,
  Lock,
  LogIn,
  Mail,
  Moon,
  Receipt,
  RotateCcw,
  Settings,
  Sun,
  User,
  X,
} from 'lucide-react';
import { PurchaseRecord, UserRole } from '../types';
import { AuthUserSummary } from '../lib/firebase';

interface SettingsModalProps {
  role: UserRole;
  theme: 'light' | 'dark';
  profileUsername: string | null;
  writerName: string;
  writerCountry: string;
  isPlusSubscriber: boolean;
  plusExpiresAt: string | null;
  purchaseHistory: PurchaseRecord[];
  currentUser: AuthUserSummary | null;
  onSelectRole: (role: UserRole) => void;
  onChangeTheme: (theme: 'light' | 'dark') => void;
  onUpdateProfile: (name: string, country: string) => void;
  onBuyPlus: () => void;
  onCancelPlus: () => void;
  onOpenAuth: (mode?: 'signin' | 'signup') => void;
  onResetDemo: () => void;
  onClose: () => void;
}

export function SettingsModal({
  role,
  theme,
  profileUsername,
  writerName,
  writerCountry,
  isPlusSubscriber,
  plusExpiresAt,
  purchaseHistory,
  currentUser,
  onSelectRole,
  onChangeTheme,
  onUpdateProfile,
  onBuyPlus,
  onCancelPlus,
  onOpenAuth,
  onResetDemo,
  onClose,
}: SettingsModalProps) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel" style={{ maxWidth: 560 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <span className="badge badge-manga">
            <Settings size={13} /> SETTINGS
          </span>
          <button
            type="button"
            className="btn btn-ghost icon-btn"
            onClick={onClose}
            aria-label="Close settings"
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Fixed Profile Username & Account */}
          <div>
            <div className="font-display" style={{ fontWeight: 700, marginBottom: 8 }}>
              Profile &amp; Username
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  padding: '11px 13px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-elevated)',
                  border: '1px solid var(--border-strong)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 2 }}>
                    Profile Username (Permanent)
                  </div>
                  {profileUsername ? (
                    <div
                      className="font-display"
                      style={{ fontWeight: 700, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}
                    >
                      <Lock size={14} /> @{profileUsername}
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      Not set — create an account to lock your permanent @username
                    </div>
                  )}
                </div>

                {profileUsername ? (
                  <span className="badge badge-idea" style={{ fontSize: '0.72rem' }}>
                    <Lock size={11} /> Fixed • Cannot Change
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '7px 12px', fontSize: '0.82rem' }}
                    onClick={() => {
                      onClose();
                      onOpenAuth('signup');
                    }}
                  >
                    Create Username
                  </button>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.78rem',
                      color: 'var(--text-muted)',
                      marginBottom: 4,
                    }}
                  >
                    Writer Name
                  </label>
                  <input
                    className="input"
                    value={writerName}
                    onChange={(e) => onUpdateProfile(e.target.value, writerCountry)}
                    placeholder="Your writer name"
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.78rem',
                      color: 'var(--text-muted)',
                      marginBottom: 4,
                    }}
                  >
                    Country
                  </label>
                  <input
                    className="input"
                    value={writerCountry}
                    onChange={(e) => onUpdateProfile(writerName, e.target.value)}
                    placeholder="Country"
                  />
                </div>
              </div>

              <button
                type="button"
                className="btn"
                style={{ justifyContent: 'space-between' }}
                onClick={() => {
                  onClose();
                  onOpenAuth('signin');
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  {currentUser ? <User size={15} /> : <LogIn size={15} />}
                  {currentUser
                    ? `${currentUser.displayName} (${currentUser.email || currentUser.providerLabel})`
                    : 'Sign In with Google / Gmail'}
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Manage →</span>
              </button>
            </div>
          </div>

          {/* Subscription Buy / Cancel */}
          <div
            style={{
              padding: 16,
              borderRadius: 'var(--radius-md)',
              background: 'var(--surface-elevated)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
                marginBottom: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Crown size={16} />
                <span className="font-display" style={{ fontWeight: 700 }}>
                  Subscription — Inkline Plus
                </span>
              </div>
              <span className={isPlusSubscriber ? 'badge badge-plus' : 'badge badge-idea'}>
                {isPlusSubscriber ? 'ACTIVE • ₹29/mo' : 'FREE PLAN'}
              </span>
            </div>

            <p style={{ margin: '0 0 12px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              {isPlusSubscriber
                ? `Unlimited ad-free views & downloads active until ${
                    plusExpiresAt ? new Date(plusExpiresAt).toLocaleDateString() : 'next month'
                  }.`
                : 'Upgrade for ₹29/month for unlimited ad-free chapter views and offline downloads.'}
            </p>

            {isPlusSubscriber ? (
              <button type="button" className="btn" style={{ width: '100%' }} onClick={onCancelPlus}>
                Cancel Subscription
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={onBuyPlus}
              >
                <Crown size={15} /> Buy Inkline Plus — ₹29 / Month
              </button>
            )}
          </div>

          {/* Purchase History */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Receipt size={16} />
                <span className="font-display" style={{ fontWeight: 700 }}>
                  Purchase History ({purchaseHistory.length})
                </span>
              </div>
            </div>

            {purchaseHistory.length === 0 ? (
              <div
                style={{
                  padding: 14,
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-elevated)',
                  border: '1px solid var(--border)',
                  fontSize: '0.84rem',
                  color: 'var(--text-muted)',
                }}
              >
                No purchases yet. Buy Inkline Plus (₹29/mo) or unlock chapter downloads to see your
                receipts here.
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  maxHeight: 190,
                  overflowY: 'auto',
                  paddingRight: 2,
                }}
              >
                {purchaseHistory.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--surface-elevated)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: '0.88rem',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.title}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {item.detail} • {new Date(item.createdAt).toLocaleString()}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div className="font-display" style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                        {item.amountLabel}
                      </div>
                      <span
                        className={
                          item.status === 'Completed' ? 'badge badge-manga' : 'badge badge-idea'
                        }
                        style={{ fontSize: '0.68rem', padding: '2px 7px' }}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* App Mode & Appearance */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 14 }}>
            <div>
              <div className="font-display" style={{ fontWeight: 700, marginBottom: 8 }}>
                App Mode
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  className={`btn ${role === 'reader' ? 'btn-primary' : ''}`}
                  onClick={() => {
                    onSelectRole('reader');
                    onClose();
                  }}
                >
                  <BookOpen size={16} /> Reader (Viewer)
                </button>
                <button
                  type="button"
                  className={`btn ${role === 'writer' ? 'btn-primary' : ''}`}
                  onClick={() => {
                    onSelectRole('writer');
                    onClose();
                  }}
                >
                  <Feather size={16} /> Writer (Editor)
                </button>
              </div>
            </div>

            <div>
              <div className="font-display" style={{ fontWeight: 700, marginBottom: 8 }}>
                Appearance
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  className={`btn ${theme === 'light' ? 'btn-primary' : ''}`}
                  onClick={() => onChangeTheme('light')}
                >
                  <Sun size={15} /> White &amp; Grey
                </button>
                <button
                  type="button"
                  className={`btn ${theme === 'dark' ? 'btn-primary' : ''}`}
                  onClick={() => onChangeTheme('dark')}
                >
                  <Moon size={15} /> Black &amp; Grey
                </button>
              </div>
            </div>
          </div>

          {/* About & Support */}
          <div
            style={{
              padding: 16,
              borderRadius: 'var(--radius-md)',
              background: 'var(--surface-elevated)',
              border: '1px solid var(--border-strong)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <HelpCircle size={16} />
              <span className="font-display" style={{ fontWeight: 700 }}>
                About &amp; Support
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              <strong>Inkline</strong> is a global reading and publishing platform for Manga, Novels,
              and Story Ideas. Need help with uploads, payouts, or your account? Reach out anytime.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <a
                href="https://www.instagram.com/inkl_line/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn"
                style={{ textDecoration: 'none', justifyContent: 'space-between' }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                  Instagram: @inkl_line
                </span>
                <ExternalLink size={14} color="var(--text-muted)" />
              </a>

              <a
                href="mailto:inklinesupport@gmail.com"
                className="btn"
                style={{ textDecoration: 'none', justifyContent: 'space-between' }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Mail size={15} />
                  Support: inklinesupport@gmail.com
                </span>
                <ExternalLink size={14} color="var(--text-muted)" />
              </a>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-ghost"
            style={{
              width: '100%',
              fontSize: '0.84rem',
              color: 'var(--text-muted)',
              borderTop: '1px solid var(--border)',
              borderRadius: 0,
              paddingTop: 12,
            }}
            onClick={() => {
              onResetDemo();
              onClose();
            }}
          >
            <RotateCcw size={14} /> Reset Demo Data
          </button>
        </div>
      </div>
    </div>
  );
}
