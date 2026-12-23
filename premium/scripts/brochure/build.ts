/**
 * Builds the 24-page company brochure.
 *
 *   npx tsx scripts/brochure/build.ts            # HTML source + web PDF + print PDF + page images
 *   BROCHURE_BASE_URL=https://example.ca npx tsx scripts/brochure/build.ts
 *
 * Outputs (public/brochure/):
 *   source/index.html            editable source (web edition; open in a browser)
 *   source/print.html            same with full-resolution photos; ?print=1 adds 3 mm bleed
 *   harbour-brochure-web.pdf     A4, screen/email
 *   harbour-brochure-print.pdf   A4 + 3 mm bleed, for the printer
 *   pages/01.webp … 24.webp      page images for the online viewer
 *
 * Structure follows the supplied 24-page reference booklet (cover → overview →
 * services → feature spreads → floor-plan/tour pages → community → contact),
 * re-written for this brokerage. No content, branding, claims or photographs
 * from the reference booklet are reused.
 */
import "dotenv/config";
import { mkdirSync, writeFileSync, copyFileSync, existsSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import QRCode from "qrcode";
import { brand } from "../../lib/brand";
import { insuranceRules } from "../../lib/mortgage";

const root = process.cwd();
const out = path.join(root, "public", "brochure");
const src = path.join(out, "source");
const base = (process.env.BROCHURE_BASE_URL || process.env.AUTH_URL || "http://localhost:3000").replace(/\/$/, "");
const localQr = /localhost|127\.0\.0\.1/.test(base);
const b = brand();
const pending = (label: string) => `<span class="pending">[${label} — pending]</span>`;
const name = b.advertisedName || `${b.tradingName} ${pending("registered brokerage name")}`;
const edition = "2026 edition";

async function qr(p: string) {
  return QRCode.toString(base + p, { type: "svg", margin: 0, color: { dark: "#0d2339", light: "#0000" } });
}
const photo = (n: number) => `../../photos/${n}.webp`;

async function build() {
  mkdirSync(src, { recursive: true });
  const q = {
    home: await qr("/"),
    map: await qr("/properties/map"),
    calc: await qr("/calculator"),
    sell: await qr("/valuation"),
    rent: await qr("/rent"),
    communities: await qr("/communities"),
    reco: await qr("/resources/reco-information-guide"),
    contact: await qr("/contact"),
    brochure: await qr("/brochure"),
  };
  const tiers = insuranceRules.tiers.map(([ltv, r], i) => `<tr><td>${i ? insuranceRules.tiers[i - 1][0] + ".01" : "Up to"}${i ? "–" : " "}${ltv}%</td><td>${r.toFixed(2)}%</td></tr>`).join("");

  // Each entry is one A4 page. Keep exactly 24.
  const pages: { cls?: string; html: string }[] = [
    /* 1 */ {
      cls: "cover",
      html: `<div class="bg" style="background-image:url(${photo(8)})"></div>
      <div class="cover-in">
        <div class="mark">${b.tradingName}</div>
        <h1>Home, across<br/>the Greater<br/>Toronto Area.</h1>
        <p class="lede">A guide to buying, selling, renting and investing in Brampton, Toronto and the GTA.</p>
        <div class="cover-foot"><span>${edition}</span><span>${name}</span></div>
      </div>`,
    },
    /* 2 */ {
      html: `<div class="eyebrow">Welcome</div><h2>Real estate,<br/>explained plainly.</h2>
      <div class="cols2"><div>
        <p>Buying or selling a home is one of the largest financial decisions most people make. This guide sets out how the process works in Ontario, what it costs, and how we help — so you can make decisions with clear information.</p>
        <p>We work across Brampton and the Greater Toronto Area, from first condominiums to family homes, rentals and investment property.</p>
      </div><div>
        <p>Inside you will find step-by-step guides, the costs to plan for, and an introduction to the communities we serve. Anything that changes often — rates, prices, inventory — is kept current on our website; scan the codes throughout to see today&rsquo;s figures.</p>
      </div></div>
      <img class="wide" src="${photo(3)}" alt="" />
      <p class="caption">Illustrative photography. Not a property listed for sale.</p>`,
    },
    /* 3 */ {
      html: `<div class="eyebrow">Contents</div><h2>Inside this guide</h2>
      <ol class="toc">
        ${[
          ["Our approach", 4], ["Buying a home", 5], ["First-time buyers", 6], ["Financing your purchase", 7],
          ["Selling your home", 8], ["Pricing and preparation", 9], ["Marketing your home", 10], ["Virtual tours and floor plans", 11],
          ["Presenting your home", 12], ["Renting a home", 13], ["For landlords", 14], ["Investing", 15],
          ["Pre-construction", 16], ["Communities we serve", 17], ["Brampton", 18], ["Peel and Halton", 19],
          ["Toronto, York and Durham", 20], ["Closing costs", 21], ["Your rights as a consumer", 22], ["Online tools", 23], ["Contact", 24],
        ].map(([t, p]) => `<li><span>${t}</span><span>${p}</span></li>`).join("")}
      </ol>`,
    },
    /* 4 */ {
      html: `<div class="eyebrow">Our approach</div><h2>Five things you can<br/>expect from us</h2>
      <div class="reasons">
        ${[
          ["Straight answers", "We explain the options, the costs and the risks — including when the answer is to wait."],
          ["Local knowledge", "We focus on Brampton and the GTA, so our advice reflects how these neighbourhoods actually trade."],
          ["Clear representation", "Before you sign anything, we walk you through the type of service you are receiving and the RECO Information Guide."],
          ["Good information", "Listing details come from authorized sources and are labelled with their source. Estimates are labelled as estimates."],
          ["Your schedule", "Showings, viewings and calls arranged around you, with online tools to search, save and compare between conversations."],
        ].map(([h, t], i) => `<div class="reason"><b>0${i + 1}</b><h3>${h}</h3><p>${t}</p></div>`).join("")}
      </div>`,
    },
    /* 5 */ {
      html: `<div class="eyebrow">Buying</div><h2>Buying a home,<br/>step by step</h2>
      <div class="split"><img src="${photo(5)}" alt="" /><ol class="steps">
        <li><b>Define what you need.</b> Location, type of home, size, commute, schools and the must-haves versus nice-to-haves.</li>
        <li><b>Set your budget.</b> Get pre-approved so you know your price range and can act quickly.</li>
        <li><b>Search and view.</b> Use our map search, set alerts, and book viewings. We point out what photos don&rsquo;t show.</li>
        <li><b>Make an offer.</b> We review comparable sales, conditions (financing, inspection) and deposit, then negotiate on your behalf.</li>
        <li><b>Firm up.</b> Satisfy or waive conditions with your lender, inspector and lawyer.</li>
        <li><b>Close.</b> Your lawyer completes the transfer, and you receive the keys on closing day.</li>
      </ol></div>
      <p class="caption">Illustrative photography. Not a property listed for sale.</p>`,
    },
    /* 6 */ {
      html: `<div class="eyebrow">First-time buyers</div><h2>Your first home</h2>
      <div class="cols2"><div>
        <h3>Programs worth asking about</h3>
        <ul>
          <li><b>First Home Savings Account (FHSA)</b> — tax-advantaged savings for a first home.</li>
          <li><b>RRSP Home Buyers&rsquo; Plan</b> — withdraw from your RRSP toward a qualifying home, repaid over time.</li>
          <li><b>Land transfer tax refunds</b> — Ontario offers first-time buyers a refund of up to $4,000; the City of Toronto offers up to $4,475 on its municipal tax.</li>
          <li><b>30-year insured amortization</b> — available to eligible first-time buyers and buyers of new builds.</li>
        </ul>
        <p class="small">Program rules change. Confirm eligibility with the Canada Revenue Agency, your lender and your lawyer.</p>
      </div><div>
        <h3>Your checklist</h3>
        <ul class="checks">
          <li>Check your credit report</li><li>Save for the down payment and about 1.5–4% for closing costs</li>
          <li>Get a mortgage pre-approval</li><li>Choose a real estate lawyer</li><li>Plan for moving and set-up costs</li>
          <li>Read the RECO Information Guide</li>
        </ul>
        <img class="tall" src="${photo(6)}" alt="" />
      </div></div>`,
    },
    /* 7 */ {
      html: `<div class="eyebrow">Financing</div><h2>Financing your purchase</h2>
      <div class="cols2"><div>
        <h3>Minimum down payment</h3>
        <table class="t"><tr><td>Price up to $500,000</td><td>5%</td></tr><tr><td>Portion from $500,000 to $1.5 million</td><td>10%</td></tr><tr><td>$1.5 million or more</td><td>20%</td></tr></table>
        <h3>Mortgage loan insurance</h3>
        <p>With less than 20% down, your mortgage must be insured. The premium is a percentage of the loan, based on your loan-to-value ratio, and is usually added to the mortgage. In Ontario, provincial sales tax on the premium is due at closing.</p>
        <table class="t"><tr><th>Loan-to-value</th><th>CMHC premium</th></tr>${tiers}</table>
        <p class="small">Source: CMHC premium schedule. Rules in effect from ${insuranceRules.effective}. A surcharge applies to eligible 30-year insured amortizations.</p>
      </div><div>
        <h3>The stress test</h3>
        <p>Lenders generally qualify you at the higher of your contract rate plus 2% or 5.25%, even if your actual rate is lower.</p>
        <h3>Rates change weekly</h3>
        <p>We don&rsquo;t print interest rates in this guide. Our online calculator shows the Bank of Canada&rsquo;s weekly posted reference rates and lets you enter your lender&rsquo;s rate, payment frequency and prepayments.</p>
        <div class="qr">${q.calc}<span>Mortgage calculator<br/><small>with current reference rates</small></span></div>
      </div></div>`,
    },
    /* 8 */ {
      html: `<div class="eyebrow">Selling</div><h2>Selling your home</h2>
      <div class="split rev"><ol class="steps">
        <li><b>Consultation.</b> Your goals, timing and next move.</li>
        <li><b>Evaluation.</b> A pricing analysis based on comparable sales and current competition.</li>
        <li><b>Preparation.</b> Repairs, decluttering and staging advice that is worth the cost.</li>
        <li><b>Marketing.</b> Photography, video, floor plans and online exposure (see page 10).</li>
        <li><b>Showings and offers.</b> We manage viewings, feedback and every offer, and advise you on terms as well as price.</li>
        <li><b>Closing.</b> We coordinate with your lawyer through to closing day.</li>
      </ol><img src="${photo(9)}" alt="" /></div>
      <p class="caption">Illustrative photography. Not a property listed for sale.</p>`,
    },
    /* 9 */ {
      html: `<div class="eyebrow">Selling</div><h2>Pricing and preparation</h2>
      <div class="cols2"><div>
        <h3>Pricing with evidence</h3>
        <p>The right list price reflects what comparable homes have actually sold for, what buyers can choose from today, and how quickly the market is moving. We show you the evidence and the range, and we explain the trade-offs of each pricing strategy.</p>
        <p>Request a free, no-obligation evaluation online:</p>
        <div class="qr">${q.sell}<span>Home evaluation</span></div>
      </div><div>
        <h3>Before you list</h3>
        <ul class="checks">
          <li>Fix small, visible repairs</li><li>Declutter and depersonalize</li><li>Deep clean, including windows</li>
          <li>Refresh curb appeal: entry, lawn, lighting</li><li>Gather documents: surveys, permits, warranties, utility costs</li>
          <li>Confirm any rental equipment (water heater, furnace) and inclusions</li>
        </ul>
        <img class="tall" src="${photo(10)}" alt="" />
      </div></div>`,
    },
    /* 10 */ {
      html: `<div class="eyebrow">Marketing</div><h2>Marketing your home</h2>
      <div class="grid3">
        ${[
          ["Professional photography", "Bright, accurate photographs of every key room and the exterior."],
          ["Property video", "A cinematic walkthrough sized for the web and social media."],
          ["Virtual tour", "Self-guided video or 3D tours so buyers can view any time."],
          ["Floor plans", "Measured plans that help buyers understand the layout."],
          ["Feature brochure", "A printed and digital brochure for showings and open houses."],
          ["MLS® distribution", "Exposure to cooperating brokerages through the MLS® System."],
          ["Online and social", "Listing promotion across our website and social channels."],
          ["Open houses", "Promoted open houses and private showings."],
          ["Buyer matching", "We notify buyers in our database whose criteria match your home."],
        ].map(([h, t]) => `<div class="cell"><h3>${h}</h3><p>${t}</p></div>`).join("")}
      </div>
      <p class="small">Services are agreed in writing in your listing agreement. Images that are virtually staged or rendered are always labelled as such.</p>`,
    },
    /* 11 */ {
      html: `<div class="eyebrow">Virtual tours &amp; floor plans</div><h2>View it from anywhere</h2>
      <img class="wide" src="${photo(2)}" alt="" />
      <div class="cols2"><div><p>Listings with a published virtual tour include a full-screen player that works on phones, room-by-room navigation, and floor plans with clickable rooms. 360&deg; photos let you look around a room as if standing in it.</p></div>
      <div><p>Every tour shows the actual property and is published only with the seller&rsquo;s permission. Measurements on floor plans are approximate — confirm anything important during a viewing.</p></div></div>
      <p class="caption">Illustrative photography. Not a property listed for sale.</p>`,
    },
    /* 12 */ {
      html: `<div class="eyebrow">Presentation</div><h2>Room by room</h2>
      <div class="rooms">
        ${[
          ["Entrance", "Clear the floor, add a mat and good lighting. First impressions are formed here."],
          ["Kitchen", "Clear counters, fresh towels, and no fridge magnets. Small updates such as hardware go a long way."],
          ["Living areas", "Fewer, well-placed pieces make rooms feel larger. Open blinds for natural light."],
          ["Bedrooms", "Neutral bedding, clear night tables, and tidy closets that show storage space."],
          ["Bathrooms", "Spotless fixtures, fresh caulking, and matching towels."],
          ["Basement", "Bright lighting and a clear purpose for each area: recreation, office or storage."],
          ["Outdoors", "Trimmed lawn, swept walkways, and simple furniture that shows how the space can be used."],
          ["Before showings", "Lights on, temperature comfortable, pets and valuables secured."],
        ].map(([h, t]) => `<div><h3>${h}</h3><p>${t}</p></div>`).join("")}
      </div>
      <img class="strip" src="${photo(6)}" alt="" />`,
    },
    /* 13 */ {
      html: `<div class="eyebrow">Renting</div><h2>Renting a home</h2>
      <div class="split"><img src="${photo(13)}" alt="" /><div>
        <h3>What landlords usually ask for</h3>
        <ul class="checks"><li>Rental application and photo ID</li><li>Proof of income: pay stubs or an employment letter</li><li>Credit report</li><li>References from previous landlords</li></ul>
        <h3>Know your lease</h3>
        <p>Most residential tenancies in Ontario must use the province&rsquo;s Standard Form of Lease. Rent deposits are generally limited to one month&rsquo;s rent (or period), and must be applied to the last rental period. Read the lease carefully and ask questions before signing.</p>
        <div class="qr">${q.rent}<span>Rentals and tenant services</span></div>
      </div></div>
      <p class="caption">Illustrative photography. Not a property listed for rent.</p>`,
    },
    /* 14 */ {
      html: `<div class="eyebrow">Landlords</div><h2>For landlords</h2>
      <div class="cols2"><div>
        <p>We help owners rent their property to qualified tenants: pricing the rent against comparable rentals, marketing, showings, screening applications and preparing the Standard Form of Lease.</p>
        <h3>Screening, done properly</h3>
        <p>Applications are assessed consistently and lawfully, in line with the Ontario Human Rights Code and privacy requirements.</p>
      </div><div>
        <h3>Landlord checklist</h3>
        <ul class="checks"><li>Confirm the unit meets safety and maintenance standards</li><li>Check condo rules and insurance requirements</li><li>Set rent using current comparables</li><li>Use the Standard Form of Lease</li><li>Document the unit&rsquo;s condition at move-in</li></ul>
      </div></div>
      <img class="wide" src="${photo(7)}" alt="" />
      <p class="caption">Illustrative photography. Not a property listed for rent.</p>`,
    },
    /* 15 */ {
      html: `<div class="eyebrow">Investing</div><h2>Investing in property</h2>
      <img class="wide" src="${photo(12)}" alt="" />
      <div class="cols2"><div><h3>Run the numbers</h3><p>A sound investment starts with realistic figures: rent, vacancy, property tax, insurance, condo fees, maintenance and financing costs. Our calculator estimates cash flow and gross yield from your inputs.</p></div>
      <div><h3>Know the risks</h3><p>Property values and rents can fall as well as rise, and returns are never guaranteed. Speak with an accountant about taxes and with a lender about financing before you commit.</p></div></div>`,
    },
    /* 16 */ {
      html: `<div class="eyebrow">Pre-construction</div><h2>Buying new</h2>
      <div class="cols2"><div>
        <p>Buying from a builder is different from a resale purchase. The agreement is written by the builder, closing can be years away, and costs can be added at final closing.</p>
        <h3>Before you sign</h3>
        <ul class="checks"><li>Have a lawyer review the agreement</li><li>Understand the deposit schedule</li><li>Ask which closing adjustments may apply</li><li>Check the builder&rsquo;s record with Tarion and the Home Construction Regulatory Authority</li></ul>
      </div><div>
        <h3>Cooling-off periods</h3>
        <p>Buyers of new condominium units from a developer have a 10-day rescission period under the Condominium Act, 1998. Ask your lawyer whether any cooling-off period applies to your agreement.</p>
        <img class="tall" src="${photo(13)}" alt="" />
      </div></div>`,
    },
    /* 17 */ {
      html: `<div class="eyebrow">Communities</div><h2>Communities we serve</h2>
      <div class="regions">
        <div><h3>Toronto</h3><p>Toronto</p></div>
        <div><h3>Peel Region</h3><p>Brampton · Mississauga · Caledon</p></div>
        <div><h3>York Region</h3><p>Vaughan · Markham · Richmond Hill</p></div>
        <div><h3>Halton Region</h3><p>Oakville · Burlington · Milton</p></div>
        <div><h3>Durham Region</h3><p>Pickering · Ajax · Whitby · Oshawa</p></div>
      </div>
      <img class="wide" src="${photo(8)}" alt="" />
      <div class="qr">${q.communities}<span>Community guides with current listings and map search</span></div>`,
    },
    /* 18 */ {
      html: `<div class="eyebrow">Spotlight</div><h2>Brampton</h2>
      <div class="split"><img src="${photo(4)}" alt="" /><div>
        <p>One of Canada&rsquo;s largest and fastest-growing cities, Brampton is in Peel Region, northwest of Toronto. Housing ranges from established neighbourhoods near downtown to newer communities in the north and west of the city.</p>
        <h3>Getting around</h3>
        <p>GO Transit&rsquo;s Kitchener line stops at Bramalea, downtown Brampton and Mount Pleasant stations. Highways 410, 407 and 401 connect the city to the wider GTA, and Toronto Pearson International Airport is next door in Mississauga.</p>
        <h3>Living here</h3>
        <p>Brampton has an extensive network of parks and trails, including the Etobicoke Creek trail and Chinguacousy Park, and recreation centres across the city.</p>
        <div class="qr">${q.map}<span>Map search: homes in Brampton</span></div>
      </div></div>
      <p class="caption">Illustrative photography. Not a property listed for sale.</p>`,
    },
    /* 19 */ {
      html: `<div class="eyebrow">Communities</div><h2>Peel and Halton</h2>
      <div class="comm">
        ${[
          ["Mississauga", "A large, diverse city on Lake Ontario, home to Toronto Pearson International Airport, with condominium living around Square One and established neighbourhoods such as Port Credit and Streetsville."],
          ["Caledon", "A town in northern Peel with rural landscapes, the Niagara Escarpment, and communities such as Bolton, Caledon East and Mayfield West."],
          ["Oakville", "A lakeside town in Halton with a historic downtown and harbour, served by the Lakeshore West GO line."],
          ["Burlington", "Between Lake Ontario and the Niagara Escarpment, with a waterfront downtown and access to the QEW, Highway 407 and GO Transit."],
          ["Milton", "A growing town at the foot of the Escarpment, with GO train service on the Milton line and conservation areas nearby."],
        ].map(([h, t]) => `<div><h3>${h}</h3><p>${t}</p></div>`).join("")}
      </div>`,
    },
    /* 20 */ {
      html: `<div class="eyebrow">Communities</div><h2>Toronto, York and Durham</h2>
      <div class="comm">
        ${[
          ["Toronto", "Canada&rsquo;s largest city, from downtown condominiums to established neighbourhoods. Toronto buyers pay the municipal land transfer tax in addition to Ontario&rsquo;s."],
          ["Vaughan", "In York Region, with the Vaughan Metropolitan Centre at the northern end of TTC Line 1, and established communities such as Woodbridge, Maple and Kleinburg."],
          ["Markham", "A York Region city with a strong technology sector, GO service on the Stouffville line, and historic Main Street Unionville."],
          ["Richmond Hill", "Between Vaughan and Markham, with GO service on the Richmond Hill line and the Oak Ridges Moraine to the north."],
          ["Pickering · Ajax · Whitby · Oshawa", "Durham Region lakeshore communities connected by Highway 401 and the Lakeshore East GO line."],
        ].map(([h, t]) => `<div><h3>${h}</h3><p>${t}</p></div>`).join("")}
      </div>
      <p class="small">Community descriptions are general information. Check school boundaries with the school board and transit details with the operator.</p>`,
    },
    /* 21 */ {
      html: `<div class="eyebrow">Closing</div><h2>Closing costs to plan for</h2>
      <table class="t big">
        <tr><th>Cost</th><th>Who it applies to</th></tr>
        <tr><td>Ontario land transfer tax</td><td>Most buyers in Ontario; first-time buyers may qualify for a refund</td></tr>
        <tr><td>Toronto municipal land transfer tax</td><td>Buyers of property in the City of Toronto</td></tr>
        <tr><td>Legal fees and disbursements</td><td>All buyers</td></tr>
        <tr><td>Title insurance</td><td>Most buyers (often arranged by your lawyer)</td></tr>
        <tr><td>Home inspection</td><td>Recommended for resale purchases</td></tr>
        <tr><td>PST on mortgage insurance</td><td>Buyers with an insured mortgage</td></tr>
        <tr><td>Property tax and utility adjustments</td><td>Reimbursing the seller for prepaid amounts</td></tr>
        <tr><td>Moving and set-up</td><td>Everyone</td></tr>
      </table>
      <p>Our online calculator estimates land transfer tax, refunds and closing costs for a given price. Confirm final figures with your lawyer before closing.</p>
      <div class="qr">${q.calc}<span>Closing-cost estimator</span></div>`,
    },
    /* 22 */ {
      html: `<div class="eyebrow">Your rights</div><h2>Working with a<br/>registered brokerage</h2>
      <div class="cols2"><div>
        <p>Real estate brokerages, brokers and salespersons in Ontario are regulated by the Real Estate Council of Ontario (RECO) under the Trust in Real Estate Services Act, 2002.</p>
        <p>Before you enter into an agreement with a brokerage, it must provide you with RECO&rsquo;s Information Guide. The guide explains the difference between being a client and a self-represented party, multiple representation, how offers are handled, and how deposits are protected.</p>
      </div><div>
        <h3>Read it before you sign</h3>
        <p>We&rsquo;ll go through the guide with you and answer your questions. You can read it at any time at infoguide.reco.on.ca, and confirm any registrant&rsquo;s registration on RECO&rsquo;s public register at reco.on.ca.</p>
        <div class="qr">${q.reco}<span>RECO Information Guide</span></div>
        <p class="small">This brochure is general information. It does not replace the RECO Information Guide, a written agreement, or legal, tax or financial advice.</p>
      </div></div>`,
    },
    /* 23 */ {
      html: `<div class="eyebrow">Online</div><h2>Tools you can use today</h2>
      <div class="tools4">
        ${[
          [q.map, "Map search", "Search by area, draw your own boundary, and see schools, transit and parks nearby."],
          [q.calc, "Mortgage calculator", "Payments at every frequency, insurance, amortization and closing costs."],
          [q.sell, "Home evaluation", "Request a pricing analysis for your home."],
          [q.home, "Saved searches and alerts", "Save homes, compare them and get notified about new listings."],
        ].map(([code, h, t]) => `<div><div class="qrbox">${code}</div><h3>${h}</h3><p>${t}</p></div>`).join("")}
      </div>`,
    },
    /* 24 */ {
      cls: "back",
      html: `<div class="back-in">
        <div class="mark">${b.tradingName}</div>
        <h2>Let&rsquo;s talk about<br/>your next move.</h2>
        <div class="contact">
          <div><small>Brokerage</small><b>${name}</b></div>
          <div><small>Office</small><b>${b.address || pending("office address")}</b></div>
          <div><small>Phone</small><b>${b.phone || pending("office phone")}</b></div>
          <div><small>Email</small><b>${b.email || pending("office email")}</b></div>
          <div><small>Web</small><b>${base.replace(/^https?:\/\//, "")}</b></div>
        </div>
        <div class="qr light">${q.contact}<span>Book a consultation</span></div>
        <p class="fine">Not intended to solicit buyers or sellers currently under contract with a brokerage. Information is believed accurate at the time of writing but is not guaranteed and is subject to change. Photography is illustrative (Unsplash licence) and does not depict properties for sale or rent. MLS® is a trademark of The Canadian Real Estate Association. © ${new Date().getFullYear()} ${b.legalName || b.tradingName}.</p>
      </div>`,
    },
  ];
  if (pages.length !== 24) throw Error("Brochure must have 24 pages, has " + pages.length);

  const draft = !b.legalName || !b.address || localQr;
  const html = `<!doctype html>
<html lang="en-CA"><head><meta charset="utf-8"/>
<title>${b.tradingName} — Greater Toronto Real Estate Guide (${edition})</title>
<link rel="stylesheet" href="brochure.css"/>
<script>if(location.search.includes("print=1")){document.documentElement.classList.add("bleed");document.write("<style>@page{size:216mm 303mm;margin:0}</style>")}</script>
</head><body>
${pages
  .map(
    (p, i) => `<section class="page ${p.cls || ""}" id="p${i + 1}">
  <div class="inner">${p.html}</div>
  ${p.cls === "cover" ? "" : `<footer class="foot"><span>${b.tradingName} · ${edition}${draft ? ' · <span class="draft">DRAFT — pending brokerage review</span>' : ""}</span><span>${String(i + 1).padStart(2, "0")}</span></footer>`}
</section>`,
  )
  .join("\n")}
</body></html>`;
  // Web source: compact 1,800 px JPEGs (public/photos/web/N.jpg) where available.
  writeFileSync(
    path.join(src, "index.html"),
    html.replace(/\.\.\/\.\.\/photos\/(\d+)\.webp/g, (m, n) => (existsSync(path.join(root, "public", "photos", "web", n + ".jpg")) ? `../../photos/web/${n}.jpg` : m)),
  );
  // Print source: identical, but with full-resolution photos (public/photos/print/N.jpg) where available.
  const printHtml = html.replace(/\.\.\/\.\.\/photos\/(\d+)\.webp/g, (m, n) =>
    existsSync(path.join(root, "public", "photos", "print", n + ".jpg")) ? `../../photos/print/${n}.jpg` : m,
  );
  writeFileSync(path.join(src, "print.html"), printHtml);
  copyFileSync(path.join(root, "scripts", "brochure", "brochure.css"), path.join(src, "brochure.css"));

  const chrome = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => p && existsSync(p));
  if (!chrome) {
    console.log("HTML written. No Chrome/Edge found: set CHROME_PATH to produce PDFs.");
    return;
  }
  const fileOf = (name: string) => "file:///" + path.join(src, name).replace(/\\/g, "/");
  const profile = path.join(root, ".brochure-chrome");
  for (const [target, page] of [["harbour-brochure-web.pdf", fileOf("index.html")], ["harbour-brochure-print.pdf", fileOf("print.html") + "?print=1"]]) {
    execFileSync(chrome, ["--headless=new", "--disable-gpu", "--no-first-run", "--allow-file-access-from-files", "--user-data-dir=" + profile, "--no-pdf-header-footer", "--print-to-pdf=" + path.join(out, target), "--virtual-time-budget=15000", page], { stdio: "ignore", timeout: 120000 });
    console.log("Wrote", target);
  }
  rmSync(profile, { recursive: true, force: true });
  console.log("Now run: python -P scripts/brochure/pages.py  (page images, page-count check)");
  if (draft) console.log("DRAFT: brokerage name/address not configured" + (localQr ? " and QR codes point to " + base + " (set BROCHURE_BASE_URL)" : ""));
}
build().catch((e) => {
  console.error(e);
  process.exit(1);
});
