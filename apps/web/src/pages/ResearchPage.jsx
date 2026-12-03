import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CalendarDays, Clock3, FileText, ShieldCheck } from 'lucide-react';
import { Card, GhostButton, GoldButton } from '@/components/ui-kit';
import PublicSiteShell, {
  PublicCTA, PublicNotice, PublicPageHead, PublicSection,
} from '@/components/PublicSiteShell';
import { RESEARCH_NOTES, getResearchNote } from '@/lib/researchNotes';

function formatDate(value) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
}

export function ResearchHubPage() {
  return (
    <PublicSiteShell>
      <PublicPageHead
        eyebrow="Research · Public notes"
        title={<>Notes from the <span className="tb-gold-text">record.</span></>}
        description="Public notes on market structure, risk, data standards and the limits of performance claims. Each note names its sources and its review status. None of it is investment advice or an offering."
        meta={['4 notes', 'Sources shown', 'No external reviewer appointed', 'Not investment advice']}
        actions={(
          <>
            <GoldButton to="/methodology" className="justify-center">Read the methodology <ArrowRight className="h-4 w-4" /></GoldButton>
            <GhostButton to="/markets" className="justify-center">Open the markets atlas</GhostButton>
          </>
        )}
      />
      <PublicSection
        eyebrow="The notes"
        title="Short records, not a content farm."
        sub="A research note is published when it can name the question, the evidence and the limit. It is not a signal, a price target or a promise of performance."
      >
        <div className="grid gap-3 lg:grid-cols-2">
          {RESEARCH_NOTES.map((note) => (
            <Link key={note.slug} to={`/research/${note.slug}`} className="group">
              <Card className="flex h-full flex-col rounded-2xl p-5 transition group-hover:border-[#d4af37]/30 sm:p-6">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">
                  <span className="rounded-full border border-[#d4af37]/20 bg-[#d4af37]/[0.06] px-2 py-1 text-[#d4af37]">{note.category}</span>
                  <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" aria-hidden /> {formatDate(note.date)}</span>
                  <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" aria-hidden /> {note.readingTime}</span>
                </div>
                <h2 className="mt-3 text-xl font-bold tracking-tight text-[var(--ex-text)]">{note.title}</h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--ex-text-2)]">{note.summary}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-[#d4af37]">
                  Read the note <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </PublicSection>
      <PublicSection
        eyebrow="Editorial standard"
        title="What makes a note publishable."
        sub="The standard is deliberately conservative. A note is not a marketing post with footnotes."
      >
        <div className="grid gap-3 md:grid-cols-3">
          {[
            ['A real question', 'The note starts with a question that can be answered or bounded, not a claim that needs a slogan.'],
            ['A named source', 'Every material statement points to a public page, a record or a source that a reader can inspect.'],
            ['A stated limit', 'The note says what it does not prove. No external reviewer is appointed, so the review status is shown.'],
          ].map(([title, body]) => (
            <Card key={title} className="rounded-2xl p-5">
              <div className="flex items-center gap-2 text-[#d4af37]">
                <FileText className="h-4 w-4" aria-hidden />
                <h3 className="text-sm font-semibold text-[var(--ex-text)]">{title}</h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ex-text-2)]">{body}</p>
            </Card>
          ))}
        </div>
      </PublicSection>
      <PublicCTA
        eyebrow="Go deeper"
        title="Inspect the record behind the note."
        body="The methodology page explains the data labels and the correction process. The hedge-fund page lists the real gaps in the proposed fund."
        primaryTo="/methodology"
        primary="Read the methodology"
        secondaryTo="/hedge-funds"
        secondary="See the fund gaps"
      />
    </PublicSiteShell>
  );
}

export function ResearchDetailPage() {
  const { slug } = useParams();
  const note = getResearchNote(slug);
  if (!note) return <ResearchHubPage />;

  return (
    <PublicSiteShell>
      <PublicPageHead
        eyebrow={`Research · ${note.category}`}
        title={note.title}
        description={note.summary}
        meta={[formatDate(note.date), note.readingTime, note.author, note.reviewer]}
        actions={(
          <>
            <GoldButton to="/research" className="justify-center">All research notes <ArrowRight className="h-4 w-4" /></GoldButton>
            <GhostButton to="/methodology" className="justify-center">Data standards</GhostButton>
          </>
        )}
      />
      <div className="mx-auto w-full max-w-[110rem] px-5 pt-4 sm:px-8">
        <PublicNotice>
          <span className="font-semibold text-[var(--ex-text)]">Research note, not investment advice.</span>{' '}
          {note.author} prepared this note. {note.reviewer}. It is an explanatory record, not a recommendation, an offer or a performance claim.
        </PublicNotice>
      </div>
      <PublicSection
        eyebrow="The note"
        title="Evidence, limits and the record."
        sub="Read it as a diligence memo, not a market call."
      >
        <div className="mx-auto max-w-4xl space-y-8">
          {note.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-xl font-bold tracking-tight text-[var(--ex-text)] sm:text-2xl">{section.heading}</h2>
              <div className="mt-3 space-y-3">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="text-sm leading-relaxed text-[var(--ex-text-2)]">{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </PublicSection>
      <PublicSection
        eyebrow="Sources"
        title="Where the record lives."
        sub="These are the public pages that carry the underlying policy, status or disclosure."
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {note.sources.map((source) => (
            <Link key={source.to} to={source.to} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] px-4 py-3 text-sm font-semibold text-[var(--ex-text-2)] transition hover:border-[#d4af37]/30 hover:text-[var(--ex-text)]">
              {source.label}<ArrowRight className="h-3.5 w-3.5 text-[#d4af37]" />
            </Link>
          ))}
        </div>
        <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] p-4">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#d4af37]" aria-hidden />
          <p className="text-xs leading-relaxed text-[var(--ex-text-2)]">
            No external peer reviewer is appointed. If a material claim changes, the correction is recorded on the public changelog and the note is updated with a new date.
          </p>
        </div>
      </PublicSection>
      <PublicCTA
        eyebrow="Keep reading"
        title="The next useful step is the record."
        body="Open the markets atlas for coverage, or read the methodology for the labels behind every public figure."
        primaryTo="/markets"
        primary="Open the markets atlas"
        secondaryTo="/methodology"
        secondary="Read the methodology"
      />
    </PublicSiteShell>
  );
}
