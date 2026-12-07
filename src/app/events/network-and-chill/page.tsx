import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, Check, CircleCheck, Clock3, MapPin, UserRoundCheck } from "lucide-react";
import Countdown, { Sparks } from "./Countdown";
import CopyLinkButton from "./CopyLinkButton";
import VenueMap from "./VenueMap";
import { fetchEvent } from "@/lib/eventApi.server";
import { NETWORK_CHILL_EVENT_SLUG, formatMoney, tierStatusLabel, type EventDetails, type EventTier } from "@/lib/event";
import styles from "./event.module.css";

export const metadata: Metadata = {
  title: "NETWORK & CHILL — ProductPointers Community Get-Together",
  description: "Connect. Converse. Celebrate. ProductPointers' end-of-year community get-together at JJT Park, Lagos on Saturday, 12 December 2026.",
  alternates: { canonical: "/events/network-and-chill" },
};

// Venue. The query matches the Google Maps listing the designer used, so the pin lands on the park itself.
const VENUE_NAME = "Johnson Jakande Tinubu (JJT) Park";
const MAP_QUERY = `${VENUE_NAME}, by House of Assembly, beside Lagos State Secretariat, Alausa, Ikeja 100001, Lagos, Nigeria`;
// Optional: with a Maps Embed API key (free, no usage limits) the official embed is used; without it, the keyless embed.
const MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(MAP_QUERY)}`;
const DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(MAP_QUERY)}`;

// Ticket status and RSVP availability change live, so render on every request instead of a cached build.
export const dynamic = "force-dynamic";

const RSVP_HREF = "/events/network-and-chill/rsvp";
const ticketHref = (pass: string) => `/events/network-and-chill/checkout?pass=${pass}`;

/** The API's tier for a design pass ("Experience Pass" → "experience"). Names come from the backend, so match loosely. */
const tierForPass = (event: EventDetails | null, passId: string): EventTier | undefined =>
  event?.tiers.find(tier => tier.name.toLowerCase().includes(passId));

const eventFacts = [
  { icon: CalendarDays, tone: "pink", text: "Saturday, 12 December 2026" },
  { icon: Clock3, tone: "amber", text: "Arrival: 11:00 AM – 12:00 PM" },
  { icon: MapPin, tone: "green", text: "JJT Park, Lagos" },
] as const;

const aboutParagraphs = [
  "NETWORK & CHILL is ProductPointers' end-of-year community get-together, created to bring our alumni, mentors, facilitators and community members together beyond our usual programmes and learning sessions.",
  "It's an opportunity to meet people you've learned with, reconnect with familiar faces, make new friends and share experiences. We'll have engaging conversations about product management, opportunities to learn from one another, and plenty of time to relax, have fun and celebrate how far we've come.",
  "Whether you've completed a ProductPointers programme, facilitated a session, mentored someone or been part of our community, there's a place for you at NETWORK & CHILL.",
];

const vibes = [
  "Networking: meet fellow product professionals, reconnect with familiar faces and make new connections.",
  "Product conversations: join open conversations with experienced product professionals and exchange ideas, lessons and perspectives.",
  "Games & fun: take a break from the usual routine with fun activities, games and plenty of laughter.",
  "Food & drinks: enjoy lunch and refreshments while spending quality time with the community.",
  "Community & connection: spend time with people who share your interests, experiences and passion for building great products.",
  "ProductPointers merch: get your hands on exclusive ProductPointers merchandise and goodies with selected ticket packages.",
];

const facilitators = [
  { session: "Session 01", tone: "pink", name: "Prince Ekpenyong", image: "prince-ekpenyong.jpg", focus: "50% 6%", title: "Thinking Beyond the Roadmap: The Realities of Product Strategy", description: "A conversation on how product strategy is shaped, challenged and executed in the real world." },
  { session: "Session 02", tone: "amber", name: "Tracy Ogilo", image: "tracy-ogilo.jpg", title: "From PM to Founder: What Building Your Own Product Teaches You About Product Management", description: "An open conversation about the transition from managing products to building a business around one." },
  { session: "Session 03", tone: "purple", name: "Seyifunmi Olafioye", image: "seyifunmi-olafioye.png", focus: "50% 10%", title: "Positioning for 2027: Mapping Your Next Chapter as a Product Manager", description: "A conversation on setting career goals, identifying growth opportunities, building relevant skills and creating a practical roadmap for the year ahead." },
] as const;

const passes = [
  {
    id: "experience", tone: "purple", name: "Experience Pass", tagline: "Essential event access", price: "₦10,000",
    description: "Your access to a full day of connection, conversations and fun.",
    heading: "WHAT'S INCLUDED:",
    features: ["Access to NETWORK & CHILL", "Lunch", "Networking and community interaction", "Games, fun and other activities", "Access to all three product conversation sessions"],
  },
  {
    id: "community", tone: "pink", name: "Community Pass", tagline: "Full experience + T-shirt", price: "₦22,500",
    description: "Enjoy the full event experience and take a piece of the community home with you.",
    heading: "Everything in Experience Pass, plus:",
    features: ["Exclusive ProductPointers community T-shirt", "Opportunity to join the ProductPointers community"],
  },
  {
    id: "growth", tone: "amber", name: "Growth Pass", tagline: "Full experience + Merch + Mentorship", price: "₦34,500",
    description: "Get the complete experience, exclusive goodies and dedicated mentorship.",
    heading: "Everything in Community Pass, plus:",
    features: ["Exclusive ProductPointers merchandise and goodies", "One free one-hour mentorship session with a Global Product Manager"],
    badge: "Most complete experience",
  },
] as const;

const attendees = [
  "ProductPointers alumni and programme participants",
  "ProductPointers mentors and facilitators",
  "Product Managers and aspiring Product Managers",
  "Founders and professionals interested in product building",
  "People looking to connect with the product community",
];
const attendeeTones = ["pink", "purple", "amber", "pink", "purple"] as const;

const faqs = [
  ["Who can attend NETWORK & CHILL?", "NETWORK & CHILL is open to ProductPointers alumni and community members, who attend for free, as well as members of the public who purchase one of the available ticket packages."],
  ["Is attendance free?", "Attendance is free for ProductPointers alumni and community members. If you're not part of the ProductPointers community, you can attend by purchasing an Experience Pass, Community Pass or Growth Pass."],
  ["Where will the event hold?", "The event will hold at JJT Park, Lagos, Nigeria."],
  ["What time should I arrive?", "Arrival is between 11:00 AM and 12:00 PM on Saturday, 12 December 2026."],
  ["What is included in the tickets", "All public ticket packages include event access, lunch, networking, games and access to all three product conversation sessions. The Community Pass and Growth Pass include additional benefits listed in the ticket section."],
  ["Will lunch be provided?", "Yes. Lunch is included in all three public ticket packages."],
  ["How do i attend for free as a ProductPointers community member?", "If you're a ProductPointers alumnus or community member, confirm your attendance using the community RSVP link. You do not need to purchase a public ticket."],
  ["Can i join the ProductPointers community through a ticket?", "Yes. The Community Pass and Growth Pass include the opportunity to join the ProductPointers community."],
  ["Do I need to register before attending?", "Yes. All attendees should complete the relevant registration or RSVP process before the event so we can plan for everyone."],
] as const;

function EventFacts({ className }: { className?: string }) {
  return (
    <ul className={`${styles.facts} ${className ?? ""}`}>
      {eventFacts.map(({ icon: Icon, tone, text }) => (
        <li key={text}><Icon className={styles[tone]} size={19} aria-hidden="true" />{text}</li>
      ))}
    </ul>
  );
}

function Pin() {
  return (
    <svg className={styles.pin} viewBox="0 0 44 68" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="pin-head" x1="6" y1="2" x2="38" y2="40" gradientUnits="userSpaceOnUse"><stop stopColor="#ff9d4d" /><stop offset="1" stopColor="#e8470f" /></linearGradient>
      </defs>
      <path d="M21.5 36 L22.5 66" stroke="#9a9aa6" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="22" cy="45" rx="16" ry="5.5" fill="#d9480f" />
      <path d="M13 6 C13 2 31 2 31 6 L29.5 28 C36 31 39 36 39 41 C39 46 31 48 22 48 C13 48 5 46 5 41 C5 36 8 31 14.5 28 Z" fill="url(#pin-head)" />
      <path d="M16 8 C16 6 20 5.5 21 6.5 L19.5 26 C16 27.5 12 31 11 35" stroke="#ffd2a8" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function Star({ className }: { className?: string }) {
  return (
    <svg className={className} width="30" height="29" viewBox="0 0 30 29" fill="none" aria-hidden="true">
      <path d="M15 2.5 L18.6 10.2 L27 11.3 L20.8 17.1 L22.4 25.5 L15 21.4 L7.6 25.5 L9.2 17.1 L3 11.3 L11.4 10.2 Z" fill="#ff00d2" stroke="#1d0a45" strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  );
}

function WavyUnderline() {
  return (
    <svg className={styles.wavy} viewBox="0 0 192 12" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <path d="M2 6 Q8 0 14 6 T26 6 T38 6 T50 6 T62 6 T74 6 T86 6 T98 6 T110 6 T122 6 T134 6 T146 6 T158 6 T170 6 T182 6 T190 6" stroke="#ff00d2" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default async function NetworkAndChillPage() {
  const event = await fetchEvent(NETWORK_CHILL_EVENT_SLUG, { fresh: true });
  // If the API is unreachable we keep the RSVP entry points (the form reports its own errors) rather than hiding them.
  const rsvpOpen = event ? Boolean(event.freeRsvpEnabled) : true;
  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroBlob} aria-hidden="true" />
        <div className={`${styles.container} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <p className={styles.badge}>ProductPointers Community Get-Together</p>
            <div className={styles.titleWrap}>
              <h1>NETWORK &amp; CHILL</h1>
              <Sparks className={styles.titleSparks} />
            </div>
            <h2 className={styles.tagline}>Connect. Converse. <span>Celebrate.<WavyUnderline /><Star className={styles.star} /></span></h2>
            <p className={styles.heroDescription}>We&apos;ve spent the year learning, building, sharing and growing. Now, it&apos;s time to come together and celebrate! Join the ProductPointers community for a day of meaningful conversations, new connections, food, games and good vibes.</p>
            <EventFacts />
            <div className={styles.heroActions}>
              <Link href="#tickets" className={styles.primaryCta}>GET YOUR TICKETS <ArrowRight size={22} aria-hidden="true" /></Link>
              {rsvpOpen && <Link href={RSVP_HREF} className={styles.outlineCta}>ALREADY PART OF PRODUCTPOINTERS? RSVP FOR FREE</Link>}
            </div>
            <p className={styles.heroNote}>Free for ProductPointers alumni and community members. Public attendees can choose from our ticket packages.</p>
            <Countdown startsAt={event?.startsAt} />
          </div>

          <div className={styles.heroArtwork}>
            <div className={styles.photoFrame}>
              <Pin />
              <div className={styles.photoStage}><Image src="/images/network-and-chill/hero.jpg" alt="ProductPointers community members posing together at a past event" fill className={styles.heroPhoto} sizes="(max-width: 1150px) 90vw, 442px" priority /></div>
              <div className={styles.photoCaption}>
                <div><strong>END-OF-YEAR GET-TOGETHER</strong><span>LAGOS 2026</span></div>
                <p>JJT PARK, ALAUSA, IKEJA</p>
                <small>NETWORKING · CONVERSATIONS · GAMES · FOOD</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.about}>
        <div className={`${styles.container} ${styles.aboutGrid}`}>
          <div className={styles.aboutCopy}>
            <p className={styles.eyebrow}>More than a meet-up</p>
            <h2>A year of growth deserves a moment together.</h2>
            {aboutParagraphs.map(text => <p key={text} className={styles.body}>{text}</p>)}
            <p className={styles.statement}>Come as you are. Leave with new connections, fresh perspectives and great memories.</p>
          </div>
          <figure className={styles.aboutCard}>
            <Image src="/images/network-and-chill/about-together.jpg" alt="Community members chatting and smiling at a ProductPointers event" width={619} height={481} sizes="(max-width: 1150px) 90vw, 630px" />
            <figcaption><strong>&quot;COME AS YOU ARE.&quot;</strong><span>Leave with new connections, fresh perspectives and great memories.</span></figcaption>
          </figure>
        </div>
      </section>

      <section className={styles.vibes}>
        <div className={styles.container}>
          <p className={styles.eyebrow}>Good people. Great conversations. Good vibes.</p>
          <h2>There&apos;s something for everyone.</h2>
        </div>
        <Image className={styles.collage} src="/images/network-and-chill/collage.png" alt="A collage of what to expect: networking, product conversations, games and fun, food and drinks, community and connection, and ProductPointers merch" width={1400} height={745} sizes="(max-width: 1440px) 100vw, 1400px" />
        <ul className="sr-only">{vibes.map(text => <li key={text}>{text}</li>)}</ul>
      </section>

      <section className={`${styles.dark} ${styles.speakers}`}>
        <div className={styles.container}>
          <div className={styles.sectionHeading}>
            <div><p className={styles.eyebrowLight}>Three conversations. Three perspectives.</p><h2>Beyond networking, let&apos;s talk product.</h2></div>
            <p className={styles.headingNote}>We&apos;re bringing together experienced product professionals for open, practical conversations about the realities of building products, growing in your career and taking the next step.</p>
          </div>
          <div className={styles.facilitators}>
            {facilitators.map((item, index) => (
              <article key={item.name} className={`${styles.facilitator} ${index % 2 === 1 ? styles.reverse : ""}`}>
                <div className={styles.facilitatorPhoto}>
                  <Image src={`/images/network-and-chill/${item.image}`} alt={`${item.name}, facilitator`} width={494} height={360} sizes="(max-width: 767px) 100vw, 494px" style={"focus" in item ? { objectPosition: item.focus } : undefined} />
                  <span className={`${styles.sessionPill} ${styles[item.tone]}`}>{item.session}</span>
                </div>
                <div className={styles.facilitatorBody}>
                  <p className={styles.role}>Facilitator</p>
                  <h3>{item.name}</h3>
                  <span className={styles.rule} aria-hidden="true" />
                  <h4>{item.title}</h4>
                  <p>{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="tickets" className={styles.tickets}>
        <div className={styles.container}>
          <div className={styles.sectionHeading}>
            <div><p className={styles.eyebrow}>Choose your Network &amp; Chill experience</p><h2>Your ticket. Your experience.</h2></div>
            <p className={`${styles.headingNote} ${styles.mutedNote}`}>Coming from outside the ProductPointers community? Choose the ticket package that works best for you. Each option gives you access to the event and all three product conversations, with additional benefits as you move up the tiers.</p>
          </div>
          <div className={styles.passGrid}>
            {passes.map(pass => {
              const tier = tierForPass(event, pass.id);
              // No tier data (API down / not configured yet): stay purchasable, checkout reports its own errors.
              const onSale = !event || !tier || tier.status === "ON_SALE";
              const closedLabel = tier ? (tierStatusLabel(tier.status) === "Not yet active" ? "Coming soon" : tierStatusLabel(tier.status)) : "";
              return (
              <article key={pass.id} className={`${styles.pass} ${styles[`pass_${pass.tone}`]}`}>
                {"badge" in pass && <span className={styles.passBadge}>{pass.badge}</span>}
                <h3>{pass.name}</h3>
                <p className={styles.passTagline}>{pass.tagline}</p>
                <p className={styles.price}>{tier ? formatMoney(tier.price, tier.currency) : pass.price}</p>
                <p className={styles.passDescription}>{pass.description}</p>
                <hr />
                <p className={styles.passHeading}>{pass.heading}</p>
                <ul>{pass.features.map(feature => <li key={feature}><Check size={18} strokeWidth={2.2} aria-hidden="true" />{feature}</li>)}</ul>
                {onSale
                  ? <Link href={ticketHref(pass.id)} className={styles.passCta}>Get the {pass.name.replace(/ pass$/i, "")} pass</Link>
                  : <span className={`${styles.passCta} ${styles.passCtaDisabled}`} role="button" aria-disabled="true">{closedLabel}</span>}
              </article>
              );
            })}
          </div>
          <p className={styles.passFootnote}>All three public ticket packages include event access, lunch, networking, games and access to the three product conversation sessions.</p>
        </div>
      </section>

      {rsvpOpen && <section className={styles.callout}>
        <div className={`${styles.container} ${styles.calloutCard}`}>
          <div>
            <p className={styles.calloutPill}>Community access callout</p>
            <h2>Are you already part of ProductPointers?</h2>
            <p>Your attendance is FREE if you&apos;re a ProductPointers alumnus or community member. Simply confirm your attendance through the community RSVP link.</p>
          </div>
          <Link href={RSVP_HREF} className={styles.whiteCta}>CONFIRM MY FREE ATTENDANCE</Link>
        </div>
      </section>}

      <section className={styles.venue}>
        <div className={styles.container}>
          <p className={styles.eyebrow}>Venue &amp; location</p>
          <h2>Let&apos;s meet here</h2>
          <div className={styles.venueGrid}>
            <div className={styles.venueCard}>
              <span className={styles.venueIcon}><MapPin size={22} aria-hidden="true" /></span>
              <h3>Johnson Jakande Tinubu (JJT) Park</h3>
              <p className={styles.address}>Alausa, Ikeja, Lagos, Nigeria. (Adjacent to Lagos State House of Assembly).</p>
              <ul className={styles.venueFacts}>
                <li><CalendarDays className={styles.pink} size={20} aria-hidden="true" />Saturday, 12 December 2026</li>
                <li><Clock3 className={styles.amber} size={20} aria-hidden="true" />Arrival: 11:00 AM – 12:00 PM</li>
              </ul>
              <div className={styles.venueActions}>
                <a href={DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className={styles.directions}>DIRECTIONS</a>
                <CopyLinkButton url={MAP_URL} />
              </div>
            </div>
            <div className={styles.map}>
              <VenueMap name={VENUE_NAME} />
              <a className={styles.mapLink} href={MAP_URL} target="_blank" rel="noopener noreferrer">Open in Maps</a>
            </div>
          </div>
        </div>
      </section>

      <section className={`${styles.dark} ${styles.community}`}>
        <div className={`${styles.container} ${styles.communityGrid}`}>
          <div>
            <p className={styles.eyebrowLight}>Bring your people. Find your people.</p>
            <h2>A community gathering for people building the future of product.</h2>
            <p className={styles.communityBody}>NETWORK &amp; CHILL is created for the ProductPointers community and anyone interested in connecting with people across the product ecosystem. Whether you&apos;re growing your career, building products, leading teams or simply looking to meet like-minded people, we&apos;d love to have you.</p>
            <p className={styles.reminder}><strong>ACCESS REMINDER</strong>: Free attendance is reserved for ProductPointers alumni and community members. Other attendees can join by purchasing a public ticket.</p>
          </div>
          <div className={styles.meetPanel}>
            <h3><UserRoundCheck size={26} aria-hidden="true" /> Who you will meet at the event:</h3>
            <ul>{attendees.map((text, index) => <li key={text}><CircleCheck className={styles[attendeeTones[index]]} size={22} aria-hidden="true" />{text}</li>)}</ul>
          </div>
        </div>
      </section>

      <section className={styles.faq}>
        <div className={styles.container}>
          <div className={styles.sectionHeading}>
            <div><p className={styles.eyebrow}>Have questions?</p><h2>Frequently Asked Questions</h2></div>
            <p className={`${styles.headingNote} ${styles.mutedNote} ${styles.faqNote}`}>Everything you need to know about attending NETWORK &amp; CHILL.</p>
          </div>
          <div className={styles.faqList}>
            {faqs.map(([question, answer]) => <article key={question}><h3>{question}</h3><p>{answer}</p></article>)}
          </div>
        </div>
      </section>

      <section className={styles.closing}>
        <div className={styles.container}>
          <p className={styles.closingPill}>Save your spot</p>
          <h2>Let&apos;s end the year together.</h2>
          <p className={styles.closingBody}>Make room for good conversations, meaningful connections, fresh perspectives, food, games and a whole lot of fun. We can&apos;t wait to see you at NETWORK &amp; CHILL!</p>
          <EventFacts className={styles.closingFacts} />
          <div className={`${styles.heroActions} ${styles.closingActions}`}>
            <Link href="#tickets" className={styles.pinkCta}>GET YOUR TICKETS <ArrowRight size={22} aria-hidden="true" /></Link>
            {rsvpOpen && <Link href={RSVP_HREF} className={styles.outlineCta}>ALREADY PART OF PRODUCTPOINTERS? RSVP FOR FREE</Link>}
          </div>
        </div>
      </section>
    </div>
  );
}
