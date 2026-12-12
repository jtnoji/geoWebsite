import type { Metadata } from "next";
import ArtifactCard from "@/components/ArtifactCard";
import Chip from "@/components/Chip";
import Cta from "@/components/Cta";
import Eyebrow from "@/components/Eyebrow";
import HonestyBlock from "@/components/HonestyBlock";
import JsonLd from "@/components/JsonLd";
import PageSchema from "@/components/PageSchema";
import { SamplingRows } from "@/components/SamplingCard";
import { FindingsCard, FixesCard, QuestionsCard, RerunCard } from "@/components/ConsoleCards";
import StageTabs, { type Stage } from "@/components/StageTabs";
import { EYEBROW_GAP, HEAD_SPLIT, SECTION_X } from "@/lib/layout";
import { crumb, faq } from "@/lib/schema";
import {
  SAMPLE_ACCURACY_ERROR,
  SAMPLE_LABEL,
  SAMPLE_QUERY,
  SAMPLE_QUESTIONS,
  SAMPLE_ROWS,
} from "@/lib/sample";
import { BRAND, HONESTY_COPY } from "@/lib/site";
import { SAMPLING_FOOTNOTE } from "@/lib/stats";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "How it works: our AI visibility methodology",
  description:
    "Which engines we measure, why every question runs five times, how each answer is graded, and how we make the fixes.",
  path: "/how-it-works/",
});

/**
 * Rebuilt 2026-09-14 from the Sable design (mockup/sable-site.dc.html): a dark
 * hero with the stage console. Below it the page keeps the five protocol
 * sections it had before (Josh: "new look, keep some of the content"), because
 * they carry the FAQPage schema and the method detail the design's single
 * block leaves out. The six-stage pipeline grid and the section rail went: the
 * console now tells the sequence.
 */

/** The console's four stages, as the design writes them, each with the card
    that shows its work (components/ConsoleCards, Josh, 2026-09-14). The
    bodies lost their punchlines on 2026-12-10 (website-plan §6, "The tells
    pass"), and Track lost "You see what each change did.", a causal claim
    the reporting standard never makes. */
const STAGES: readonly Stage[] = [
  {
    label: "Measure",
    title: "We ask what your customers ask.",
    body: "The questions buyers in your category ask, run five times each on ChatGPT, Claude, Gemini, Perplexity and Google AI Overviews. Answers change from run to run, so we report a rate.",
    card: <QuestionsCard />,
  },
  {
    label: "Diagnose",
    title: "We find what keeps you out.",
    body: "We trace every answer to the sources behind it, and check crawler access, page structure, thin category pages and the third-party sites the engines cite.",
    card: <FindingsCard />,
  },
  {
    label: "Improve",
    title: "We work the roadmap.",
    body: "The fixes go in the order the evidence ranks them, on your site and off it. You can run the list yourself, or we do the work.",
    card: <FixesCard />,
  },
  {
    label: "Track",
    title: "We re-run the same query set.",
    body: "The report sets the new rates beside the old ones on identical questions, and lists any new competitors or sources in the answers.",
    card: <RerunCard />,
  },
];

/**
 * The protocol sections. Section bodies are ≤2 sentences; the artifact does
 * the explaining. `body` is the plain visible text; `bolds` phrases are styled
 * by splitting, so the FAQPage JSON-LD built from {heading, body} always
 * matches the rendered copy exactly.
 */
const SECTIONS = [
  /* 2026-12-10 (website-plan §6, "The tells pass"): the bolds carry facts,
     never the punchline ("apples to apples", "a single fetch is a coin
     flip" were the bolded phrases), and the heads say what each section is. */
  {
    id: "s1",
    label: "1. The query set",
    heading: "The questions your customers ask",
    body: 'Phrasings from across the funnel: cost, comparison, "is this agency worth it." The set is locked for the cycle, so before and after compare the same questions.',
    bolds: ['"is this agency worth it."', "locked for the cycle"],
  },
  {
    id: "s2",
    label: "2. Sampling",
    heading: "Why every question runs five times",
    body: "AI answers change between runs, so one run cannot tell you how often you are named. We run every query 5× per engine and report the rate.",
    bolds: ["5× per engine"],
  },
  {
    id: "s3",
    label: "3. Judging",
    heading: "How each answer is graded",
    body: "Each answer is graded for presence, prominence and accuracy against a fact sheet you approve. If AI says you only run paid ads when you run full-funnel, that error becomes a finding on your fix list.",
    bolds: ["a fact sheet you approve"],
  },
  {
    id: "s4",
    label: "4. The report and the work",
    heading: "A fix list ranked by the evidence",
    body: "The report gives rates by engine and question type, the queries you're losing, and who is named in your place. On an Ongoing GEO plan we work the fix list, then run the whole protocol again to measure what changed.",
    bolds: ["the queries you're losing", "we work the fix list"],
  },
  {
    id: "s5",
    label: "5. Limits",
    heading: HONESTY_COPY.heading,
    body: HONESTY_COPY.body,
    bolds: [],
  },
] as const;

/* The question set and the accuracy error live in lib/sample.ts: the console's
   Measure and Diagnose cards show the same ones, so neither place types them. */
const QUERY_ROWS = SAMPLE_QUESTIONS.map(({ q, tag }) => ({ q: `"${q}"`, tag }));

const VERDICT_ROWS = [
  { k: "presence", bold: "Mentioned", rest: ": 2nd of 3 named", flag: false },
  { k: "prominence", bold: "Secondary", rest: ": named after the lead recommendation", flag: false },
  {
    k: "accuracy",
    bold: "1 error",
    rest: `: ${SAMPLE_ACCURACY_ERROR}`,
    flag: true,
  },
] as const;

const DELIVERABLES = [
  { title: "Mention rates", desc: "per engine and per question type" },
  { title: "Losing queries", desc: "where a rival is named and you are missing" },
  { title: "Source map", desc: "the sites AI cites, and where you're missing" },
  { title: "Fix list", desc: "fixes ranked by the evidence" },
] as const;

function BodyWithBolds({ body, bolds }: { body: string; bolds: readonly string[] }) {
  let parts: React.ReactNode[] = [body];
  for (const phrase of bolds) {
    const next: React.ReactNode[] = [];
    for (const part of parts) {
      if (typeof part !== "string" || !part.includes(phrase)) {
        next.push(part);
        continue;
      }
      const [before, after] = part.split(phrase, 2);
      next.push(
        before,
        <b key={phrase} className="font-semibold text-ink">
          {phrase}
        </b>,
        after
      );
    }
    parts = next;
  }
  return <>{parts}</>;
}

function Artifact({ id }: { id: string }) {
  if (id === "s1") {
    return (
      <ArtifactCard title="query set: b2b marketing agency" meta="v1, locked">
        <div className="px-5 py-2">
          {QUERY_ROWS.map((row) => (
            <div
              key={row.q}
              className="flex justify-between gap-3.5 border-b border-dashed border-line py-3 font-mono text-[12.5px] text-ink last:border-b-0"
            >
              <span className="min-w-0">{row.q}</span>
              <span className="self-center rounded-full bg-note-bg px-2.5 py-0.5 text-[10px] text-note">
                {row.tag}
              </span>
            </div>
          ))}
        </div>
      </ArtifactCard>
    );
  }
  if (id === "s2") {
    return (
      <ArtifactCard
        title={<>sampling: &ldquo;{SAMPLE_QUERY}&rdquo;</>}
        meta="5 runs/engine"
        footer={SAMPLE_LABEL}
      >
        <SamplingRows rows={SAMPLE_ROWS} />
      </ArtifactCard>
    );
  }
  if (id === "s3") {
    return (
      <ArtifactCard title="judge verdict: run 4/5, chatgpt" meta="fact sheet v3">
        <div className="px-5 py-2">
          {VERDICT_ROWS.map((row) => (
            <div
              key={row.k}
              className="grid grid-cols-[104px_minmax(0,1fr)] gap-3 border-b border-dashed border-line py-3 text-[14px] last:border-b-0"
            >
              <span className="pt-0.5 font-mono text-[11.5px] text-ink-faint">
                {row.k}
              </span>
              <span className="text-ink-soft">
                <b className="font-semibold text-ink">{row.bold}</b>
                {row.rest}
                {row.flag && (
                  <span className="mt-2 block">
                    {/* `overflow-wrap: anywhere` because the payload is a
                        snake_case identifier with no break opportunity in it,
                        and it once pushed a 768px page 46px sideways. */}
                    <span className="inline-block max-w-full rounded-full bg-risk-bg px-2.5 py-1 font-mono text-[11px] font-medium text-risk [overflow-wrap:anywhere]">
                      missing_or_invented_feature: HIGH
                    </span>
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>
      </ArtifactCard>
    );
  }
  if (id === "s4") {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {DELIVERABLES.map((d) => (
          <div key={d.title} className="rounded-[16px] bg-paper-dim px-5 py-4">
            <b className="block text-[15px] font-semibold text-ink">{d.title}</b>
            <span className="mt-1 block text-[13px] text-ink-soft">{d.desc}</span>
          </div>
        ))}
      </div>
    );
  }
  return <HonestyBlock withLabel={false} />;
}

export default function HowItWorks() {
  return (
    <>
      <PageSchema
        meta={metadata}
        path="/how-it-works/"
        trail={[crumb("/how-it-works/")]}
      />
      <JsonLd
        data={faq(SECTIONS.map((s) => ({ question: s.heading, answer: s.body })))}
      />

      {/* ---- HERO + CONSOLE ------------------------------------------------
          The reference's hero, set as the home sets it (the sky rework,
          2026-11-30): the page's name in the pill, the headline centred, and
          the product on a sky panel under it. Here the product is the
          console, which tells the method one stage at a time. */}
      <section>
        <div
          className={`${SECTION_X} flex flex-col items-center pb-[clamp(40px,4.4vw,63px)] pt-[clamp(36px,4.4vw,63px)] text-center`}
        >
          <Eyebrow>{`How ${BRAND} works`}</Eyebrow>
          {/* It said "One system, running on a schedule", which named no
              part of the method (2026-12-10, "The tells pass"). */}
          <h1 className={`display display-light ${EYEBROW_GAP} max-w-[16ch] text-[clamp(40px,4.06vw,52px)] leading-[1.03] text-ink text-balance`}>
            Four stages, repeated every month
          </h1>
        </div>
        {/* The console in a well (the Attio and Profound pass, 2026-12-03;
            a dusk sky panel before). */}
        <div className={`${SECTION_X} pb-[clamp(40px,4.4vw,64px)]`}>
          <div className="well rounded-[16px] p-[clamp(10px,2.4vw,32px)]">
            <StageTabs stages={STAGES} />
          </div>
        </div>
      </section>

      {/* ---- THE PROTOCOL ---------------------------------------------------
          Kept from the previous page: the FAQPage JSON-LD above is built from
          these five, so the headings and bodies here ARE the schema. */}
      <section>
        <div className={`${SECTION_X} ${HEAD_SPLIT} pt-16 md:pt-[100px]`}>
          <div className="min-w-0">
            <h2 className={`display max-w-[18ch] text-[clamp(32px,3.12vw,40px)] leading-[1.06] text-ink text-pretty`}>
              How we measure
            </h2>
          </div>
          <p
            className="max-w-[56ch] text-[16.5px] leading-[1.7] text-ink-soft"
          >
            The method behind every number in the report, one part at a time.
          </p>
        </div>

        <div className={`${SECTION_X} pb-16 pt-6 md:pb-[100px] md:pt-10`}>
          {SECTIONS.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="grid items-start gap-8 border-t border-line-dark py-12 first:border-t-0 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-14"
            >
              <div className="min-w-0">
                <Chip tone="outline">{section.label}</Chip>
                <h2 className="display mt-5 max-w-[20ch] text-[clamp(26px,2.66vw,34px)] leading-[1.12] text-ink text-pretty">
                  {section.heading}
                </h2>
                {section.id !== "s5" && (
                  <p className="mt-4 max-w-[52ch] text-[16px] leading-[1.7] text-ink-soft">
                    <BodyWithBolds body={section.body} bolds={section.bolds} />
                    {section.id === "s2" && <sup>1</sup>}
                  </p>
                )}
                {section.id === "s2" && (
                  <p className="mt-3.5 max-w-[52ch] text-[12.5px] leading-[1.5] text-ink-faint">
                    <b className="text-ink-soft">1.</b> {SAMPLING_FOOTNOTE.value}{" "}
                    {SAMPLING_FOOTNOTE.text} {SAMPLING_FOOTNOTE.source}.
                  </p>
                )}
              </div>
              <div className="min-w-0">
                <Artifact id={section.id} />
              </div>
            </section>
          ))}
        </div>
      </section>

      <Cta
        heading="See the protocol run on your business."
        sub="The audit is this protocol, run on your category. It ends with a ranked fix list and a walkthrough call."
      />
    </>
  );
}
