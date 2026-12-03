import React from 'react';
import { ArrowRight, CheckCircle2, FileText, ShieldCheck } from 'lucide-react';
import { Card, GhostButton, GoldButton } from '@/components/ui-kit';
import PublicSiteShell, {
  PublicCTA, PublicNotice, PublicPageHead, PublicSection,
} from '@/components/PublicSiteShell';
import { CORRECTIONS } from '@/lib/corrections';

function formatDate(value) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
}

export default function ChangelogPage() {
  return (
    <PublicSiteShell>
      <PublicPageHead
        eyebrow="Trust · Public changelog"
        title={<>The record <span className="tb-gold-text">changes in public.</span></>}
        description="Material corrections to public claims, with the date, the change and the reason. A correction is recorded, not silently rewritten. This is not a release log for every commit."
        meta={[`${CORRECTIONS.length} corrections`, 'Dated', 'Reason shown', 'No silent rewrite']}
        actions={(
          <>
            <GoldButton to="/methodology" className="justify-center">Read the methodology <ArrowRight className="h-4 w-4" /></GoldButton>
            <GhostButton to="/hedge-funds" className="justify-center">See the fund status</GhostButton>
          </>
        )}
      />

      <div className="mx-auto w-full max-w-[110rem] px-5 pt-4 sm:px-8">
        <PublicNotice>
          <span className="font-semibold text-[var(--ex-text)]">A correction is part of the record.</span>{' '}
          If a material figure or status was wrong, the page shows what changed and why. The old wording is not erased from the history.
        </PublicNotice>
      </div>

      <PublicSection
        eyebrow="Corrections"
        title="What changed, and why."
        sub="Newest first. Each entry is limited to a material public claim, not routine copyediting."
      >
        <div className="space-y-3">
          {CORRECTIONS.map((item) => (
            <Card key={`${item.date}-${item.title}`} className="rounded-2xl p-5 sm:p-6">
              <div className="grid gap-4 lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-6">
                <div>
                  <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#d4af37]">{formatDate(item.date)}</div>
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--ex-line)] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.08em] text-[var(--ex-muted)]">
                    <FileText className="h-3 w-3" aria-hidden /> {item.type}
                  </div>
                </div>
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="text-lg font-bold tracking-tight text-[var(--ex-text)]">{item.title}</h2>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--ex-up)]/30 bg-[var(--ex-up)]/10 px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.08em] text-[var(--ex-up)]">
                      <CheckCircle2 className="h-3 w-3" aria-hidden /> {item.status}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ex-text-2)]">{item.change}</p>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--ex-muted)]"><span className="font-semibold text-[var(--ex-text-2)]">Why:</span> {item.reason}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="The standard"
        title="Corrections are not marketing."
        sub="A changelog is useful only if it can record an uncomfortable correction. These are the rules behind the entries."
      >
        <div className="grid gap-3 md:grid-cols-3">
          {[
            ['Name the change', 'The entry says what the public record used to say and what it says now.'],
            ['Name the reason', 'A correction without a reason is a rewrite. The reason is part of the record.'],
            ['Keep the date', 'The correction date is the date the public record changed, not the date the work started.'],
          ].map(([title, body]) => (
            <Card key={title} className="rounded-2xl p-5">
              <div className="flex items-center gap-2 text-[#d4af37]">
                <ShieldCheck className="h-4 w-4" aria-hidden />
                <h3 className="text-sm font-semibold text-[var(--ex-text)]">{title}</h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ex-text-2)]">{body}</p>
            </Card>
          ))}
        </div>
      </PublicSection>

      <PublicCTA
        eyebrow="Go deeper"
        title="Inspect the standards behind the change."
        body="The methodology page explains the four data labels, the source hierarchy and the correction process. The fund page lists the real gaps that remain."
        primaryTo="/methodology"
        primary="Read the methodology"
        secondaryTo="/data-sources"
        secondary="See the data sources"
      />
    </PublicSiteShell>
  );
}
