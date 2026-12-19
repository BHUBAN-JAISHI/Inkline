import { useState } from 'react';
import { Check, FileText, X } from 'lucide-react';

interface CreatorTermsModalProps {
  confirmLabel?: string;
  onAccept: () => void;
  onClose: () => void;
}

export function CreatorTermsModal({
  confirmLabel = 'I Agree to Terms & Conditions',
  onAccept,
  onClose,
}: CreatorTermsModalProps) {
  const [ticked, setTicked] = useState(false);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel modal-panel-wide" style={{ maxWidth: 780 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: 12,
            borderBottom: '1px solid var(--border)',
            marginBottom: 16,
          }}
        >
          <span className="badge badge-manga">
            <FileText size={13} /> CREATOR PUBLISHING TERMS &amp; CONDITIONS
          </span>
          <button type="button" className="btn btn-ghost icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            fontSize: '0.9rem',
            lineHeight: 1.65,
            maxHeight: '62vh',
            overflowY: 'auto',
            paddingRight: 8,
          }}
        >
          <div>
            <h2 className="font-display" style={{ margin: '0 0 4px', fontSize: '1.35rem' }}>
              INKLINE CREATOR PUBLISHING TERMS AND CONDITIONS
            </h2>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              Last Updated: December 19, 2026
            </div>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-elevated)',
              border: '1px solid var(--border-strong)',
              fontSize: '0.86rem',
              lineHeight: 1.55,
            }}
          >
            <strong>Zero-Tolerance Copy &amp; Creator Liability Notice:</strong> Inkline does not
            support, endorse, or allow stolen, copied, or NSFW uploads. While our moderation team
            screens submissions before publishing,{' '}
            <strong>
              team approval does NOT mean Inkline certifies ownership or shares legal responsibility
            </strong>
            . If any third party files a copyright claim or lawsuit over your upload,{' '}
            <strong>all legal fault and liability belong strictly to you, the creator</strong>.
          </div>

          <p style={{ margin: 0 }}>
            Welcome to Inkline (&quot;the Platform,&quot; &quot;we,&quot; &quot;us,&quot; or
            &quot;our&quot;). Inkline is a creative publishing community designed for beginner,
            entry-level, and emerging creators, as well as fans, to publish and discover manga,
            novels, story concepts (&quot;Story Ideas&quot;), and standalone artwork (collectively,
            &quot;Creator Content&quot;).
          </p>

          <p style={{ margin: 0 }}>
            By clicking &quot;I Agree,&quot; uploading, or publishing any Creator Content on Inkline,
            you (&quot;Creator,&quot; &quot;you,&quot; or &quot;your&quot;) agree to be bound by
            these Creator Publishing Terms and Conditions (&quot;Terms&quot;). If you do not agree
            to these Terms, do not publish or upload content to the Platform.
          </p>

          <section>
            <h3 className="font-display" style={{ margin: '6px 0', fontSize: '1.05rem' }}>
              1. Eligibility &amp; Account Responsibility
            </h3>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              <li>
                <strong>Age Requirement:</strong> You must be at least 13 years old (or the minimum
                age of digital consent in your jurisdiction) to publish content. Creators under 18
                must have a parent or legal guardian review and accept these Terms and manage any
                payout accounts on their behalf.
              </li>
              <li>
                <strong>Accurate Information:</strong> You agree to provide accurate registration,
                tax, and payment details and to keep your account secure.
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-display" style={{ margin: '6px 0', fontSize: '1.05rem' }}>
              2. Ownership, Optional Co-Ownership &amp; License Grant
            </h3>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              <li>
                <strong>You Retain 100% Ownership by Default:</strong> You keep 100% of the
                copyright, intellectual property rights, and royalties to your original manga,
                novels, story ideas, and artwork. Inkline does not claim ownership over your
                creative work.
              </li>
              <li>
                <strong>Completely Optional Co-Ownership &amp; Revenue Negotiation:</strong> Sharing
                ownership or granting royalties to Inkline is{' '}
                <strong>strictly optional and never compulsory</strong> to publish or monetize on
                the Platform. However, if you voluntarily wish to transfer or share partial
                ownership/IP rights of your creation with Inkline (for example, in exchange for
                dedicated promotion, production support, or bespoke monetization), you may contact{' '}
                <strong>Inkline Support</strong> at any time to negotiate a custom revenue model and
                co-ownership structure. Any such arrangement becomes valid only through a separate,
                mutually signed written agreement.
              </li>
              <li>
                <strong>Standard Publishing License to Inkline:</strong> By publishing on Inkline,
                you grant us a non-exclusive, worldwide, royalty-free license to host, display,
                distribute, format, promote, and serve advertisements alongside your Creator Content
                on the Inkline app and promotional channels. Unless governed by a separate signed
                co-ownership agreement, this license ends if you remove your work from the Platform,
                except as required to fulfill active payout cycles or legal obligations.
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-display" style={{ margin: '6px 0', fontSize: '1.05rem' }}>
              3. Content Standards &amp; Originality
            </h3>
            <p style={{ margin: '0 0 6px' }}>Before publishing any work, you confirm and warrant that:</p>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              <li>
                <strong>Original Work:</strong> Your submission is your own original creation, or
                you hold all necessary written licenses, permissions, and rights to publish every
                part of it (including script, artwork, fonts, and character designs).
              </li>
              <li>
                <strong>No Infringement:</strong> Your work does not copy, trace, plagiarize, or
                infringe upon the copyright, trademark, or intellectual property of third parties.
              </li>
              <li>
                <strong>Prohibited Content:</strong> You will not publish content that contains
                illegal material, hate speech, non-consensual sexual content, explicit pornography,
                extreme graphic violence, harassment, or spam.
              </li>
              <li>
                <strong>Enforcement:</strong> Inkline reserves the right to reject or remove any
                content that violates these rules and to withhold revenue generated from infringing,
                NSFW, or fraudulent uploads.
              </li>
              <li>
                <strong>Team Verification Is Screening Only (Not Legal Clearance):</strong> Before
                going live, uploads may be reviewed by Inkline&apos;s moderation team (2–5 reviewers)
                for copyright flags, valid format, and NSFW content. However,{' '}
                <strong>
                  team approval does NOT confirm legal ownership, transfer liability to Inkline, or
                  mean Inkline claims or guarantees your rights to the work
                </strong>
                . We do not support copied or stolen content under any circumstances.
              </li>
              <li>
                <strong>Sole Creator Fault &amp; Legal Indemnification:</strong> You accept 100%
                personal, legal, and financial responsibility for everything you upload. If the true
                copyright owner or any third party sues or files a claim against Inkline for
                publishing your submission—even after moderation approval—
                <strong>
                  it is solely the fault and liability of the creator who published it
                </strong>
                , and you agree to defend, indemnify, and hold harmless Inkline and its review team
                from all claims, damages, and legal costs.
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-display" style={{ margin: '6px 0', fontSize: '1.05rem' }}>
              4. Creator Monetization, GST Deductions &amp; Revenue Sharing
            </h3>
            <p style={{ margin: '0 0 10px' }}>
              Inkline rewards creators based on reader engagement, views, downloads, and community
              ratings. Ad revenue generated directly from advertisements displayed on or alongside
              your published Creator Content (&quot;Gross Ad Revenue&quot;) is calculated and
              distributed at the end of each calendar month under the following structure (accounting
              for the statutory 18% Goods and Services Tax (GST) applicable to digital advertising
              services in India):
            </p>

            <div style={{ overflowX: 'auto', marginBottom: 12 }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '0.84rem',
                  background: 'var(--surface-elevated)',
                }}
              >
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', padding: 10, border: '1px solid var(--border-strong)' }}>
                      Creator Tier
                    </th>
                    <th style={{ textAlign: 'left', padding: 10, border: '1px solid var(--border-strong)' }}>
                      Qualification Criteria (Monthly)
                    </th>
                    <th style={{ textAlign: 'left', padding: 10, border: '1px solid var(--border-strong)' }}>
                      Creator Share
                    </th>
                    <th style={{ textAlign: 'left', padding: 10, border: '1px solid var(--border-strong)' }}>
                      Platform / Tax Allocation
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ padding: 10, border: '1px solid var(--border-strong)', fontWeight: 700 }}>
                      Top Trending Creators
                    </td>
                    <td style={{ padding: 10, border: '1px solid var(--border-strong)' }}>
                      Top 3 most-viewed works <strong>OR</strong> Top 3 highest-rated works
                      shortlisted at month-end
                    </td>
                    <td style={{ padding: 10, border: '1px solid var(--border-strong)', fontWeight: 700 }}>
                      82% of Ad Revenue
                    </td>
                    <td style={{ padding: 10, border: '1px solid var(--border-strong)' }}>
                      18% deducted for statutory GST (0% Inkline platform fee)
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: 10, border: '1px solid var(--border-strong)', fontWeight: 700 }}>
                      Standard Monetized Creators
                    </td>
                    <td style={{ padding: 10, border: '1px solid var(--border-strong)' }}>
                      Works reaching <strong>more than 10,000</strong> valid views or downloads in a
                      calendar month
                    </td>
                    <td style={{ padding: 10, border: '1px solid var(--border-strong)', fontWeight: 700 }}>
                      60% of Ad Revenue
                    </td>
                    <td style={{ padding: 10, border: '1px solid var(--border-strong)' }}>
                      40% retained by Inkline for app maintenance, operations &amp; taxes
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: 10, border: '1px solid var(--border-strong)', fontWeight: 700 }}>
                      Emerging Creators
                    </td>
                    <td style={{ padding: 10, border: '1px solid var(--border-strong)' }}>
                      Works with 10,000 or fewer valid views or downloads
                    </td>
                    <td style={{ padding: 10, border: '1px solid var(--border-strong)' }}>
                      Not eligible for ad-share payout in that cycle
                    </td>
                    <td style={{ padding: 10, border: '1px solid var(--border-strong)' }}>—</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div style={{ fontWeight: 700, marginBottom: 4 }}>Additional Monetization &amp; Tax Rules</div>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              <li>
                <strong>How the Top 3 Payout Works:</strong> Inkline waives 100% of its platform
                commission for Top 3 Trending Creators; however,{' '}
                <strong>18% is deducted to cover applicable Goods and Services Tax (GST)</strong>{' '}
                before payout, resulting in a net disbursement of{' '}
                <strong>82% of the generated ad revenue</strong>.
              </li>
              <li>
                <strong>Standard Monetized Split:</strong> Once a work exceeds 10,000 valid views or
                downloads in a calendar month (without finishing in the Top 3 Trending lists), the
                creator receives <strong>60%</strong> of the ad revenue, and <strong>40%</strong>{' '}
                goes toward Inkline&apos;s platform maintenance, operations, and applicable taxes.
              </li>
              <li>
                <strong>No Double-Dipping on Top 3 Lists:</strong> If a single work ranks in both
                the Top 3 by views and Top 3 by rating in the same month, it receives the Top
                Trending payout (82% after 18% GST deduction) once, and the next eligible work on
                the respective list may be shortlisted at Inkline&apos;s discretion.
              </li>
              <li>
                <strong>Valid Engagement Only:</strong> Views, downloads, and ratings must come from
                genuine human users. Any use of bots, click-farms, self-viewing loops, rating
                manipulation, or artificial traffic will result in immediate disqualification from
                payouts and permanent account suspension.
              </li>
              <li>
                <strong>Minimum Payout &amp; Creator Taxes:</strong> Payouts are processed within
                15–30 days after month-end once your account meets any minimum withdrawal threshold
                and valid payment/PAN verification is completed. Creators remain responsible for
                reporting their earnings and complying with any personal income tax, TDS, or
                individual GST registration obligations applicable to their turnover.
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-display" style={{ margin: '6px 0', fontSize: '1.05rem' }}>
              5. Milestone Partnership &amp; Custom Negotiation Tier
            </h3>
            <p style={{ margin: '0 0 6px' }}>
              Inkline supports consistent creators who build strong fan communities:
            </p>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              <li>
                <strong>Eligibility:</strong> If a creator achieves{' '}
                <strong>more than 10,000 valid views or downloads across three (3) consecutive
                (&quot;back-to-back&quot;) releases</strong> (manga chapters, novels, story ideas,
                or artworks), the creator becomes eligible to apply for a Custom Creator Agreement.
              </li>
              <li>
                <strong>Direct Negotiation:</strong> Eligible creators may contact{' '}
                <strong>Inkline Support</strong> to negotiate bespoke compensation rates, bonuses,
                or revenue structures tailored to their overall fan engagement, retention, and
                audience metrics.
              </li>
              <li>
                <strong>Contract Governance:</strong> Custom payouts take effect only after both the
                creator and Inkline sign a separate written Creator Partnership Agreement (subject to
                applicable statutory taxes such as GST and TDS).
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-display" style={{ margin: '6px 0', fontSize: '1.05rem' }}>
              6. Content Removal &amp; Termination
            </h3>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              <li>
                <strong>Your Right to Unpublish:</strong> You may unpublish or delete your Creator
                Content at any time through your creator dashboard (unless otherwise bound by a
                separate signed co-ownership agreement). Any valid earnings accrued prior to
                deletion will be settled during the next scheduled monthly payout cycle (unless
                forfeited due to a Terms violation).
              </li>
              <li>
                <strong>Platform Suspension:</strong> Inkline may suspend or terminate accounts that
                repeatedly violate community guidelines, engage in plagiarism, or attempt to defraud
                the monetization system.
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-display" style={{ margin: '6px 0', fontSize: '1.05rem' }}>
              7. Disclaimers &amp; Limitation of Liability
            </h3>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              <li>
                <strong>No Guaranteed Earnings:</strong> While Inkline provides monetization
                opportunities for creators of all levels, ad revenue depends on advertiser demand,
                viewer geography, and valid user traffic. Inkline does not guarantee a specific
                income amount.
              </li>
              <li>
                <strong>Idea Protection Notice:</strong> Publishing raw &quot;Story Ideas&quot; on a
                public platform makes those concepts visible to other users. While Inkline prohibits
                direct copying, abstract ideas and general plot tropes cannot be fully protected by
                copyright law; share concepts with this understanding.
              </li>
              <li>
                <strong>No Platform Liability for Creator Uploads:</strong> Inkline acts strictly as a
                publishing host and preliminary screening platform. Moderation approval does not waive
                your warranty of originality or make Inkline liable for copyright infringement,
                misrepresentation, or legal disputes arising from creator submissions.
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-display" style={{ margin: '6px 0', fontSize: '1.05rem' }}>
              8. Updates to These Terms
            </h3>
            <p style={{ margin: 0 }}>
              Inkline may update these Terms from time to time as new features, tax regulations, or
              monetization programs launch. We will notify creators in-app before material changes
              take effect. Continued publishing after an update constitutes acceptance of the
              revised Terms.
            </p>
          </section>

          <section>
            <h3 className="font-display" style={{ margin: '6px 0', fontSize: '1.05rem' }}>
              9. Contact Us
            </h3>
            <p style={{ margin: 0 }}>
              For payout inquiries, optional co-ownership proposals, copyright reports, or milestone
              partnership negotiations, contact <strong>Inkline Support</strong> through the Help
              Center in the Inkline app or at <strong>inklinesupport@gmail.com</strong>.
            </p>
          </section>
        </div>

        <div
          style={{
            paddingTop: 14,
            marginTop: 14,
            borderTop: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <label
            htmlFor="modal-terms-tick"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-elevated)',
              border: '1px solid var(--border-strong)',
              cursor: 'pointer',
              fontSize: '0.86rem',
              lineHeight: 1.45,
            }}
          >
            <input
              id="modal-terms-tick"
              type="checkbox"
              checked={ticked}
              onChange={(e) => setTicked(e.target.checked)}
              style={{
                width: 20,
                height: 20,
                flexShrink: 0,
                marginTop: 2,
                cursor: 'pointer',
                accentColor: '#0A0A0A',
              }}
            />
            <span>
              I have read and agree to the{' '}
              <strong>Inkline Creator Publishing Terms &amp; Conditions</strong> for this upload
              (required before every post).
            </span>
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!ticked}
              onClick={() => {
                onAccept();
                onClose();
              }}
            >
              <Check size={16} /> {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
