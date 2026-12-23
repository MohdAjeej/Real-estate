import Link from "next/link";
import type { Metadata } from "next";
import { brand } from "@/lib/brand";

export const metadata: Metadata = {
  title: "RECO Information Guide",
  description: "Read the Real Estate Council of Ontario's Information Guide before working with a brokerage: what services you can expect, the types of representation, and your rights as a buyer or seller.",
  alternates: { canonical: "/resources/reco-information-guide" },
};
const guide = "https://infoguide.reco.on.ca/";

export default function RecoGuide() {
  const b = brand();
  return (
    <div>
      <section className="band cream">
        <div className="wrap max-w-4xl">
          <div className="eyebrow">Consumer information</div>
          <h1>RECO Information Guide</h1>
          <p>
            The Real Estate Council of Ontario (RECO) regulates real estate brokerages, brokers and salespersons in Ontario under the
            Trust in Real Estate Services Act, 2002 (TRESA). Before you enter into an agreement with a brokerage, it must share RECO&apos;s
            Information Guide with you. The guide explains, in plain language, how working with a real estate professional works.
          </p>
          <div className="tools">
            <a className="btn" href={guide} target="_blank" rel="noopener">Read the RECO Information Guide ↗</a>
            <a className="outline-btn" href="https://www.reco.on.ca/" target="_blank" rel="noopener">Visit reco.on.ca ↗</a>
          </div>
        </div>
      </section>
      <section className="band">
        <div className="wrap max-w-4xl">
          <h2>What the guide covers</h2>
          <ul className="list-disc pl-6 leading-8 text-[#596372]">
            <li>The difference between being a <b>client</b> and a <b>self-represented party</b>, and what that means for the services you receive.</li>
            <li>Representation agreements (buyer and seller), and what must be in them.</li>
            <li>Multiple representation: when one brokerage represents more than one party in a trade.</li>
            <li>How offers are handled, including how competing offers work and what information can be disclosed.</li>
            <li>Commissions and how they are agreed.</li>
            <li>Deposits, trust accounts and the RECO Insurance Program.</li>
            <li>How to check a registrant&apos;s registration, and how to raise a concern with RECO.</li>
          </ul>
          <p>
            This page summarises the topics in the guide for convenience only. The official RECO Information Guide at{" "}
            <a className="underline" href={guide} target="_blank" rel="noopener">infoguide.reco.on.ca</a> is the authoritative version.
          </p>
          <h2 className="pt-8">Check a registrant</h2>
          <p>
            You can confirm that a brokerage, broker or salesperson is registered with RECO using RECO&apos;s public register at{" "}
            <a className="underline" href="https://www.reco.on.ca/" target="_blank" rel="noopener">reco.on.ca</a>.
          </p>
          <div className="panel mt-6">
            <b>{b.advertisedName || b.tradingName}</b>
            {b.address && <div>{b.address}</div>}
            <p className="!my-2 text-sm">
              Questions about the guide or how we work? <Link className="underline" href="/contact">Contact us</Link>. We&apos;ll go through it with you before you sign anything.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
