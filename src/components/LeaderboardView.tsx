import { Award, Flame, Receipt, Star, Trophy } from 'lucide-react';
import { Work } from '../types';
import { formatNumber, getAverageRating, getWeightedRating } from '../utils/storage';

interface LeaderboardViewProps {
  works: Work[];
  adsWatchedCount: number;
  onOpenWork: (work: Work) => void;
}

export function LeaderboardView({
  works,
  adsWatchedCount,
  onOpenWork,
}: LeaderboardViewProps) {
  const topPopular = [...works].sort((a, b) => b.views - a.views).slice(0, 3);
  const topRated = [...works]
    .sort((a, b) => getWeightedRating(b) - getWeightedRating(a))
    .slice(0, 3);

  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(0, lastDay - now.getDate());

  const renderPodium = (
    title: string,
    subtitle: string,
    icon: 'popular' | 'rated',
    entries: Work[]
  ) => (
    <div className="card" style={{ padding: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 8, flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {icon === 'popular' ? (
              <Flame size={20} color="var(--accent)" />
            ) : (
              <Star size={20} fill="var(--gold)" color="var(--gold)" />
            )}
            <h3 className="font-display" style={{ margin: 0, fontSize: '1.25rem' }}>
              {title}
            </h3>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            {subtitle}
          </p>
        </div>
        <span className="badge badge-idea">Private Invoice Payout</span>
      </div>

      {entries.length === 0 ? (
        <div
          style={{
            padding: 18,
            borderRadius: 'var(--radius-sm)',
            background: 'var(--surface-elevated)',
            border: '1px solid var(--border)',
            color: 'var(--text-muted)',
            fontSize: '0.88rem',
          }}
        >
          No published works ranked yet. Publish a creation in Writer Studio to enter this month’s
          rankings.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {entries.map((work, index) => {
            const avg = getAverageRating(work);
            return (
              <button
                key={work.id}
                type="button"
                onClick={() => onOpenWork(work)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: 12,
                  borderRadius: 'var(--radius-sm)',
                  border: index === 0 ? '1px solid var(--text)' : '1px solid var(--border)',
                  background: 'var(--surface-elevated)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <div
                    className="font-display"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 10,
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 700,
                      flexShrink: 0,
                      background: index === 0 ? 'var(--btn-black)' : 'var(--surface)',
                      color: index === 0 ? 'var(--btn-black-text)' : 'var(--text)',
                      border: '1px solid var(--border-strong)',
                    }}
                  >
                    #{index + 1}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div
                      className="font-display"
                      style={{
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {work.title}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {work.author} •{' '}
                      {icon === 'popular'
                        ? `${formatNumber(work.views)} views`
                        : `${avg.toFixed(2)}★ (${work.ratingCount} votes)`}
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <span className="badge badge-manga" style={{ fontSize: '0.72rem' }}>
                    <Receipt size={11} /> Eligible
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Monthly Rankings Banner */}
      <div
        className="card"
        style={{
          padding: 24,
          background: 'var(--surface)',
          borderColor: 'var(--border-strong)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 18,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <span className="badge badge-idea" style={{ marginBottom: 8 }}>
              <Trophy size={13} /> MONTHLY CREATOR RANKINGS
            </span>
            <h2 className="font-display" style={{ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 3vw, 2.05rem)' }}>
              Top 3 Popular &amp; Top 3 Rated Rewards
            </h2>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem', maxWidth: 620 }}>
              Payout amounts are never shown publicly. At month-end, winning creators receive their
              earned rewards privately via official invoice (net after applicable 18% GST).
            </p>
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ padding: '12px 16px', borderRadius: 'var(--radius-sm)', background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Verified Ads Watched</div>
              <div className="font-display" style={{ fontSize: '1.35rem', fontWeight: 700 }}>
                {adsWatchedCount.toLocaleString()}
              </div>
            </div>
            <div style={{ padding: '12px 16px', borderRadius: 'var(--radius-sm)', background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Month-End Cycle</div>
              <div className="font-display" style={{ fontSize: '1.35rem', fontWeight: 700 }}>
                {daysLeft === 0 ? 'Closes Today' : `${daysLeft}d left`}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
          gap: 20,
        }}
      >
        {renderPodium(
          'Top 3 Most Popular',
          'Ranked by verified human chapter views',
          'popular',
          topPopular
        )}
        {renderPodium(
          'Top 3 Top Rated',
          'Bayesian rating weighted by vote count',
          'rated',
          topRated
        )}
      </div>

      <div
        className="card"
        style={{
          padding: 16,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          color: 'var(--text-muted)',
          fontSize: '0.86rem',
        }}
      >
        <Award size={18} color="var(--text)" style={{ flexShrink: 0 }} />
        <span>
          <strong>Private Settlement:</strong> Payout statements and GST invoices are issued
          directly and privately to verified winning creators within 15–30 days after month-end.
        </span>
      </div>
    </div>
  );
}
