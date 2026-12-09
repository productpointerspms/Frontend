"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { NETWORK_CHILL_EVENT_SLUG, NOVEMBER_EVENT_SLUG, formatEventRange, getEvents, type EventDetails } from "@/lib/event";
import type { UpcomingProgramItem } from "@/lib/programs";

interface ProgramItem {
  title: string;
  date: string;
  description: string;
  subtitle?: string;
  cta: string;
  href: string;
}

// 1:1 coaching isn't a backend program, so it stays as a static row after the live programs.
const coachingItem: ProgramItem = {
  title: "1 on 1 Coaching",
  date: "Rolling Applications Open",
  description:
    "One-on-one coaching tailored to your goals. Limited spots available each quarter.",
  cta: "Apply Now",
  href: "/ppcp/blessing-okomor",
};

interface EventItem extends ProgramItem {
  slug: string;
  startsAt: string;
  endsAt: string;
}

// Cards shown until (or if) the event list fails to load.
const fallbackEvents: EventItem[] = [
  {
    slug: NOVEMBER_EVENT_SLUG,
    title: "November to Remember",
    date: "Nov 7–28, 2026 · 7:00 PM",
    subtitle: "The Product Career Activation Series",
    description: "Four Saturdays. Real conversations about getting hired, getting noticed, and finding opportunities beyond your country.",
    cta: "View Event",
    href: "/events/november-to-remember",
    startsAt: "2026-11-07T18:00:00+01:00",
    endsAt: "2026-11-28T21:00:00+01:00",
  },
  {
    slug: NETWORK_CHILL_EVENT_SLUG,
    title: "Network & Chill",
    date: "Dec 12, 2026 · 11:00 AM",
    subtitle: "End-of-Year Get-Together",
    description: "Make room for good conversations, meaningful connections, fresh perspectives, food, games and a whole lot of fun with the ProductPointers community.",
    cta: "Get Ticket",
    href: "/events/network-and-chill#tickets",
    startsAt: "2026-12-12T11:00:00+01:00",
    endsAt: "2026-12-12T18:00:00+01:00",
  },
];

function eventToItem(event: EventDetails): EventItem {
  // Events that sell every tier together (Network & Chill) have no single active tier, so check them all.
  const onSale = Boolean(event.activeTier) || event.tiers.some((tier) => tier.status === "ON_SALE");
  return {
    slug: event.slug,
    title: event.title,
    date: formatEventRange(event.startsAt, event.endsAt, event.timeZone),
    subtitle: event.subtitle || undefined,
    description: event.description,
    cta: onSale ? "Get Ticket" : "View Event",
    href: `/events/${event.slug}${onSale ? "#tickets" : ""}`,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
  };
}

const isUpcoming = (event: EventItem) => Date.parse(event.endsAt) > Date.now();

const tabs = [
  { id: "programs", label: "Upcoming Programs" },
  { id: "events", label: "Events & Masterclasses" },
] as const;

type TabId = (typeof tabs)[number]["id"];

/** `programs` comes from GET /program/programs (fetched on the server); null means the request failed. */
export default function WhatsHappening({ programs }: { programs: UpcomingProgramItem[] | null }) {
  const [activeTab, setActiveTab] = useState<TabId>("programs");
  const [eventItems, setEventItems] = useState<EventItem[]>(fallbackEvents);

  useEffect(() => {
    let cancelled = false;
    // The backend owns the list: whatever it returns as active is shown. The built-in cards only cover a failed request.
    getEvents()
      .then((events) => { if (!cancelled) setEventItems(events.filter((event) => event.isActive !== false).map(eventToItem)); })
      .catch(() => { /* keep the fallback cards */ });
    return () => { cancelled = true; };
  }, []);

  const programItems: ProgramItem[] = programs ? [...programs, coachingItem] : [];
  // Upcoming events first (soonest first), then finished ones, so past events stay visible without leading the list.
  const upcomingEvents = [...eventItems].sort((a, b) => {
    const [aDone, bDone] = [!isUpcoming(a), !isUpcoming(b)];
    return aDone !== bDone ? Number(aDone) - Number(bDone) : Date.parse(a.startsAt) - Date.parse(b.startsAt);
  });
  const activeData: ProgramItem[] = activeTab === "programs" ? programItems : upcomingEvents;

  return (
    <section data-home-section="Upcoming"
      id="upcoming-programs"
      className="scroll-mt-20 bg-[#F2EDFB] px-6 py-10 md:pt-20 sm:px-10 lg:px-16 md:pb-0"
    >
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="md:text-sm md:mb-4 mb-2 text-[12px] md:font-semibold font-medium text-[#5818D0] leading-[17.28px] tracking-[1.613px] uppercase">
              What&apos;s Next
            </p>
            <h2 className="md:mb-0 mb-3 md:block hidden md:text-[30.8px] text-[20px] md:font-bold font-semibold md:leading-[43.47px] leading-normal text-[#0E0A1A] tracking-[-1.134px]">
              What&apos;s Happening at ProductPointers
            </h2>
            <h2 className="md:mb-8 md:hidden block mb-3 md:text-[30.8px] text-[20px] md:font-bold font-semibold md:leading-[43.47px] leading-normal text-[#0E0A1A] tracking-[-1.134px]">
              What&apos;s Happening at <br /> ProductPointers
            </h2>
          </div>
          <p className="md:w-80 w-86 md:text-[15px] text-[12px] leading-4 md:leading-[151.667%] text-[#525252] sm:text-right">
            See what&apos;s coming up at ProductPointers and find your next
            opportunity to learn and grow.
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-6 inline-flex gap-1 rounded-lg bg-[#E8E8E8] p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-sm px-4 cursor-pointer py-2 md:text-[13px] text-[12px] md:leading-[20.16px] leading-[18.842px] font-semibold transition-colors ${
                activeTab === tab.id
                  ? "bg-white text-[#5818D0] shadow-sm"
                  : "border border-transparent font-medium text-gray-400 hover:text-gray-600"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* List */}
        <div className={`divide-y divide-[#C2C2C2] max-md:divide-y-0 overflow-hidden bg-white ${activeTab === "events" ? "rounded-lg" : ""}`}>
          {activeTab === "programs" && !programs && (
            <p role="status" className="px-6 py-8 text-center md:text-sm text-[12px] text-[#5A5470]">
              We couldn&apos;t load upcoming programs right now. Please refresh the page or try again shortly.
            </p>
          )}
          {activeTab === "events" && upcomingEvents.length === 0 && (
            <p role="status" className="px-6 py-8 text-center md:text-sm text-[12px] text-[#5A5470]">
              No events right now. Check back soon.
            </p>
          )}
          {activeData.map((item) => (
            <div
              key={item.href}
              className="flex flex-col gap-4 px-6 py-6 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className={activeTab === "events" ? "max-w-[640px]" : undefined}>
                <div className={`flex md:gap-6 gap-0 ${activeTab === "events" ? "flex-wrap items-start gap-y-2 md:items-center" : "items-center flex-row"}`}>
                  <h3 className="font-semibold hidden md:block text-[#0E0A1A] tracking-[-0.252px] md:text-base text-[11px] leading-[25.2px]">
                    {item.title}
                  </h3>
                  <h3 className="font-semibold w-48 block md:hidden text-[#0E0A1A] tracking-[-0.252px] md:text-base text-[11px] leading-[25.2px]">
                    {item.title}
                  </h3>
                  <span className="inline-flex items-center rounded-sm bg-[rgba(255,187,29,0.10)] px-2 py-1 md:px-3 ">
                    <span className="text-[8px] md:text-[12px] font-medium text-[#FFBB1D] leading-[17.76px]">
                      {item.date}
                    </span>
                  </span>
                </div>
                <p className="mt-2 md:text-[12px] text-[10px] md:leading-[21.08px] leading-normal text-[#5A5470]">
                  {item.subtitle && <>{item.subtitle}<br /></>}
                  {item.description}
                </p>
              </div>
              <Link
                href={item.href}
                className="w-29.25 h-7 self-start shrink-0 flex items-center justify-center rounded-md bg-[#5818D0] hover:bg-[#0A0718] md:w-auto md:h-auto md:self-auto md:px-8 md:py-3 px-0 text-[12px] md:text-sm font-semibold leading-none md:leading-[21.12px] tracking-[0.14px] md:tracking-[0.282px] text-white transition-colors cursor-pointer"
              >
                {item.cta}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
