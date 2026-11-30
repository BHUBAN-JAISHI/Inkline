import { useEffect, useState } from 'react';
import { Crown, Download, Eye, Play, Sparkles, Trophy, X } from 'lucide-react';
import { AdGateRequest } from '../types';
import { DEFAULT_AD_VALUE_INR, formatInr } from '../utils/storage';

interface AdGateModalProps {
  request: AdGateRequest;
  onComplete: () => void;
  onOpenPlus: () => void;
  onClose: () => void;
}

const AD_DURATION_SEC = 5;

const SPONSOR_SPOTS = [
  {
    brand: 'Sakura Ink Tablets',
    headline: 'Sketch Manga Anywhere with Zero-Lag Stylus',
    tag: 'Creator Hardware Partner',
  },
  {
    brand: 'KuroHost Cloud',
    headline: 'Fast Global CDN for Indie Webtoons & Novels',
    tag: 'Infrastructure Sponsor',
  },
  {
    brand: 'Chai & Chapters',
    headline: 'Late-Night Matcha & Roast for Storytellers',
    tag: 'Community Sponsor',
  },
];

export function AdGateModal({ request, onComplete, onOpenPlus, onClose }: AdGateModalProps) {
  const [started, setStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(AD_DURATION_SEC);

  const sponsor =
    SPONSOR_SPOTS[(request.workTitle.length + request.chapterTitle.length) % SPONSOR_SPOTS.length];

  useEffect(() => {
    if (!started) return;
    if (secondsLeft <= 0) return;

    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [started, secondsLeft]);

  const progressPct = started
    ? Math.round(((AD_DURATION_SEC - secondsLeft) / AD_DURATION_SEC) * 100)
    : 0;

  const isFinished = started && secondsLeft <= 0;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span className="badge" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
            {request.action === 'download' ? <Download size={13} /> : <Eye size={13} />}
            1 Ad Unlock • {request.action === 'download' ? 'Offline Download' : 'Chapter View'}
          </span>
          <button type="button" className="btn btn-ghost icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <h3 className="font-display" style={{ margin: '0 0 6px', fontSize: '1.3rem' }}>
          {request.action === 'download' ? 'Watch 1 Ad to Download Chapter' : 'Watch 1 Ad to Read Chapter'}
        </h3>
        <p style={{ margin: '0 0 16px', color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>
          <strong>{request.workTitle}</strong> — {request.chapterTitle}. Once unlocked, no more ads
          will interrupt this {request.action === 'download' ? 'download' : 'chapter'}.
        </p>

        {/* Simulated Rewarded Ad Box */}
        <div
          style={{
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-strong)',
            background: 'var(--surface-elevated)',
            padding: 20,
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
              SPONSORED • {sponsor.tag.toUpperCase()}
            </span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text)', fontWeight: 700 }}>
              +{formatInr(DEFAULT_AD_VALUE_INR)} to Creator Pool
            </span>
          </div>

          <div className="font-display" style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 4 }}>
            {sponsor.brand}
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 14 }}>
            {sponsor.headline}
          </div>

          {!started ? (
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => setStarted(true)}
            >
              <Play size={16} /> Play 5s Rewarded Ad
            </button>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 6 }}>
                <span>{isFinished ? 'Reward unlocked!' : `Ad playing... ${secondsLeft}s remaining`}</span>
                <span>{progressPct}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--surface-elevated)',
            border: '1px solid var(--border)',
            color: 'var(--text)',
            fontSize: '0.82rem',
            marginBottom: 18,
          }}
        >
          <Trophy size={16} style={{ flexShrink: 0 }} />
          <span>
            <strong>100% Creator Payout:</strong> Every ad watched funds the month-end Top 3
            Popular &amp; Top 3 Rated manga prizes.
          </span>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            disabled={!isFinished}
            onClick={onComplete}
          >
            <Sparkles size={16} />{' '}
            {request.action === 'download' ? 'Save Offline Now' : 'Open Chapter'}
          </button>

          <button
            type="button"
            className="btn"
            style={{ flex: 1 }}
            onClick={onOpenPlus}
          >
            <Crown size={16} /> Skip Ads (₹29/mo)
          </button>
        </div>
      </div>
    </div>
  );
}
