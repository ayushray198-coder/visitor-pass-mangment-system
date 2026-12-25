import Container from "../common/Container.jsx";
import SectionTitle from "../common/SectionTitle.jsx";

const questions = [
  { question: "What can VisitFlow do today?", answer: "The current app supports appointment requests and review, visitor records, digital QR passes, PDF pass generation, and security check-in/check-out logs." },
  { question: "How do I request a visit to a company?", answer: "Search for the company in the public directory, choose Request a visit, then sign in or create a visitor account. Pick your date and time and explain the purpose. The company reviews the request and an approved pass appears in your account." },
  { question: "What if I cannot find the company?", answer: "Ask your host or the company reception to share its VisitFlow invite link. The company must register and activate its workspace before it appears in the directory." },
  { question: "How are pass emails sent?", answer: "Pass and OTP email delivery uses the configured Brevo integration. Delivery needs valid provider credentials and sender configuration." },
  { question: "Can one organization manage multiple branches?", answer: "Branch-level management is not part of the current product yet. Organization settings and branch support are tracked in the implementation roadmap." },
  { question: "Is subscription billing available?", answer: "No billing plans or payment flow are currently configured. Pricing and payment options should be added only after the business rules and provider are selected." }
];

const FAQ = () => (
  <section id="faq" className="section-space scroll-mt-28">
    <Container>
      <SectionTitle title="Questions, answered clearly" subtitle="A quick view of what the current product supports and where the roadmap continues." />
      <div className="mx-auto max-w-3xl divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.025] px-5 sm:px-7">
        {questions.map((item) => (
          <details key={item.question} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left font-semibold text-white marker:content-none">
              {item.question}<span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 text-cyan-300 transition group-open:rotate-45">+</span>
            </summary>
            <p className="max-w-2xl pb-1 pr-10 pt-3 text-sm leading-7 text-slate-400">{item.answer}</p>
          </details>
        ))}
      </div>
    </Container>
  </section>
);

export default FAQ;
