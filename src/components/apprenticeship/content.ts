// Copy and data for the /apprenticeship landing page.
// The scholarship fee is NOT here: it comes from the API (see src/app/apprenticeship/page.tsx).

/** Every "Apply" button starts at track selection; it then continues to the scholarship form. */
export const APPLY_HREF = "/apprenticeship/track";
export const trackApplyHref = (slug: string) => `${APPLY_HREF}?track=${encodeURIComponent(slug)}`;
/** Shown on the track page. The API's program startTime is stale (Aug 2026), so this is set here. */
export const COHORT_LABEL = "January 2027 Cohort";
const IMG = "/images/apprenticeship";

export type Track = {
  slug: string;
  title: string;
  description: string;
  image: string;
  /** Small photo on the /apprenticeship/track picker. */
  thumbnail: string;
  /** Discipline name used in application questions, e.g. "foundational Data Analytics training". */
  discipline: string;
  /** Job title used in the "where are you today" options. */
  role: string;
  /** What you do on this track ("Build the Skills by Doing the Work"). */
  activities: string[];
};

export const tracks: Track[] = [
  {
    slug: "product-management",
    discipline: "Product Management",
    role: "Product Manager",
    thumbnail: `${IMG}/pick-product-management.jpg`,
    title: "Product Management",
    image: `${IMG}/track-product-management.jpg`,
    description: "Learn to understand users, identify meaningful problems, define product opportunities, prioritise solutions and work with cross-functional teams to build products.",
    activities: ["Conduct user research and analyse product problems.", "Identify and validate opportunities.", "Develop product requirements and prioritise solutions.", "Collaborate with designers and engineers.", "Present and defend product decisions."],
  },
  {
    slug: "software-engineering",
    discipline: "Software Engineering",
    role: "Software Engineer",
    thumbnail: `${IMG}/pick-software-engineering.jpg`,
    title: "Software Engineering",
    image: `${IMG}/track-software-engineering.jpg`,
    description: "Develop practical software engineering experience by working through technical challenges, contributing to software development activities and collaborating on building functional solutions.",
    activities: ["Analyse technical requirements and development tasks.", "Write and improve code.", "Collaborate on software development activities.", "Test, debug and improve software solutions.", "Document and present your technical contributions."],
  },
  {
    slug: "quality-assurance",
    discipline: "Quality Assurance",
    role: "QA Engineer",
    thumbnail: `${IMG}/pick-quality-assurance.jpg`,
    title: "Quality Assurance (QA)",
    image: `${IMG}/track-quality-assurance.jpg`,
    description: "Develop your ability to evaluate software quality, identify defects, execute tests, document findings and contribute to delivering reliable digital products.",
    activities: ["Review product requirements and acceptance criteria.", "Develop test cases and test scenarios.", "Execute functional and exploratory testing.", "Identify, document and track defects.", "Communicate quality findings and recommendations."],
  },
  {
    slug: "product-design",
    discipline: "Product Design",
    role: "Product Designer",
    thumbnail: `${IMG}/pick-product-design.jpg`,
    title: "Product Design (UI/UX)",
    image: `${IMG}/track-product-design.jpg`,
    description: "Turn user needs and product requirements into meaningful digital experiences through research, user flows, wireframes, interface design and prototyping.",
    activities: ["Understand users and their needs.", "Conduct research and analyse user insights.", "Develop user flows and wireframes.", "Create interface designs and interactive prototypes.", "Present and explain design decisions."],
  },
  {
    slug: "data-analytics",
    discipline: "Data Analytics",
    role: "Data Analyst",
    thumbnail: `${IMG}/pick-data-analytics.jpg`,
    title: "Data Analytics",
    image: `${IMG}/track-data-analytics.jpg`,
    description: "Work with data to uncover patterns, analyse information, develop insights and communicate findings that support better business and product decisions.",
    activities: ["Understand business questions and data requirements.", "Collect, clean and organise data.", "Analyse datasets to identify patterns.", "Build reports and visualisations.", "Present insights and recommendations."],
  },
  {
    slug: "digital-marketing",
    discipline: "Digital Marketing",
    role: "Digital Marketer",
    thumbnail: `${IMG}/pick-digital-marketing.jpg`,
    title: "Product & Digital Marketing",
    image: `${IMG}/track-digital-marketing.jpg`,
    description: "Apply growth and digital marketing concepts to practical campaigns, audience targeting, channel strategy, performance measurement and marketing optimisation.",
    activities: ["Understand target audiences and market opportunities.", "Develop digital marketing strategies.", "Plan and execute marketing campaigns.", "Monitor campaign performance.", "Analyse results and recommend improvements."],
  },
  {
    slug: "content-marketing",
    discipline: "Content Marketing",
    role: "Content Marketer",
    thumbnail: `${IMG}/pick-content-marketing.jpg`,
    title: "Content Marketing",
    image: `${IMG}/track-content-marketing.jpg`,
    description: "Develop content strategies, create relevant content, communicate brand value and use content to attract, engage and nurture target audiences.",
    activities: ["Understand audience needs and content objectives.", "Develop content strategies and calendars.", "Create and distribute relevant content.", "Evaluate content performance.", "Improve content based on audience engagement and results."],
  },
  {
    slug: "social-media",
    discipline: "Social Media Management",
    role: "Social Media Manager",
    thumbnail: `${IMG}/pick-social-media.jpg`,
    title: "Social Media Management",
    image: `${IMG}/track-social-media.jpg`,
    description: "Learn to plan and manage social media activities, develop content calendars, engage audiences, monitor performance and support brand growth across social platforms.",
    activities: ["Develop social media strategies and content calendars.", "Plan and publish platform-specific content.", "Manage audience engagement and interactions.", "Monitor social media performance.", "Prepare reports and recommend improvements."],
  },
];

export type Industry = { slug: string; title: string; description: string; image: string };

export const industries: Industry[] = [
  { slug: "fintech", title: "Fintech", description: "Digital banking and payments", image: `${IMG}/industry-fintech.jpg` },
  { slug: "ecommerce", title: "E-commerce", description: "Digital storefronts and online shopping", image: `${IMG}/industry-ecommerce.jpg` },
  { slug: "edtech", title: "Edtech", description: "Digital learning and education", image: `${IMG}/industry-edtech.jpg` },
];

export const findTrack = (slug?: string) => tracks.find(track => track.slug === slug);
export const findIndustry = (slug?: string) => industries.find(industry => industry.slug === slug);

export const familiarQuestions = [
  "Have you worked through practical challenges?",
  "Can you demonstrate what you know?",
  "Can you explain your decisions and contributions?",
  "Do you have evidence of the work you've done?",
];

export const learnToChips = ["Approach problems", "Make decisions", "Collaborate with others", "Communicate your thinking", "Demonstrate your contributions"];

export const phases = [
  { step: "01 — UNDERSTAND", title: "Understand Your Track", description: "Build context around your chosen discipline, its responsibilities, tools, processes and the challenges professionals solve." },
  { step: "02 — DISCOVER", title: "Explore the Problem", description: "Understand the task or challenge, gather relevant information, investigate the context and identify what needs to be addressed." },
  { step: "03 — DEFINE", title: "Develop Your Approach", description: "Analyse your findings, identify opportunities, establish priorities and determine how you'll approach the challenge." },
  { step: "04 — BUILD", title: "Put Your Knowledge to Work", description: "Develop your solution, produce relevant deliverables and collaborate with your team as you work through the project." },
  { step: "05 — REVIEW", title: "Receive Feedback and Improve", description: "Present your work, receive feedback from mentors and coaches, identify gaps and improve your output." },
  { step: "06 — PRESENT", title: "Demonstrate What You Can Do", description: "Present your completed work, explain your decisions and demonstrate the skills and knowledge you've developed throughout the apprenticeship." },
];

export type CaseStudy = { badge: string; videoId: string; credit: string; title: string; description: string };

export const caseStudies: CaseStudy[] = [
  {
    badge: "CASE STUDY 01",
    videoId: "uJ5c9slnd_g",
    credit: "Team Moniepoint",
    title: "55 Users. One Clearer Problem to Solve.",
    description: "After speaking with 55 users, the team uncovered a recurring frustration around transaction delays and visibility. Their research led them to design a transaction status experience that helped users understand what was happening, why it was happening and what to expect next.",
  },
  {
    badge: "CASE STUDY 02",
    videoId: "u0VS-2iQa6w",
    credit: "Abdul Awal Abu Karim",
    title: "What would you change about Jiji if you were the Product Manager?",
    description: "In this Jiji Product Teardown, Abdul analyzes the Jiji marketplace through a Product Management lens, looking at its users, user journey, problems, friction points, competitors, and opportunities for improvement.",
  },
];

export const evidenceItems = [
  "Practical experience in your chosen discipline.",
  "Evidence of your contributions to assigned projects.",
  "Track-relevant deliverables and work artefacts.",
  "Experience collaborating with others.",
  "Feedback and reviews from experienced professionals.",
  "A documented account of your learning and development.",
  "Greater confidence communicating your work and decisions.",
];

export const supportItems = [
  "Guidance from mentors and coaches within your selected track.",
  "Feedback on your assignments and project milestones.",
  "Opportunities to present your work and receive constructive reviews.",
  "A personalised one-on-one session with The-Global'PM.",
  "A learning environment that encourages collaboration, accountability and continuous improvement.",
];

export type Mentor = {
  name: string;
  role: string;
  experience: string;
  image: string;
  /** Focal point for the crop, e.g. "center 15%" when the head sits high in the frame. */
  imagePosition?: string;
  linkedinUrl?: string;
};

export const mentors: Mentor[] = [
  { name: "Blessing Okomor", role: "Product Manager, Mainstack", experience: "3+", image: "/images/ppip/blessing.png", linkedinUrl: "https://www.linkedin.com/in/blessing-okomor" },
  { name: "Chioma Oko", role: "Senior Product Manager, Semicolon", experience: "4+", image: "/images/ppip/chioma.png", linkedinUrl: "https://www.linkedin.com/in/adenike-olatunbosun-27b384237" },
  { name: "Chimezie Ugochi", role: "Product Manager, Touch and Pay Technologies", experience: "8+", image: "/images/ppip/chimeze.png", imagePosition: "center 15%", linkedinUrl: "https://www.linkedin.com/in/ugochi-chimezie" },
  { name: "Calista Ohana", role: "Head of Product, Thelix Holdings", experience: "7+", image: "/images/ppip/calista.jpg", linkedinUrl: "https://www.linkedin.com/in/calistaohama" },
  { name: "Esther Ojosemako", role: "Partner, Tehillah Solutions", experience: "10+", image: "/images/ppip/easter.jpg", linkedinUrl: "https://www.linkedin.com/in/omikunleesther" },
  { name: "Frank Anwana", role: "Product Lead, Translate", experience: "15+", image: "/images/ppip/frank.jpg", imagePosition: "center 15%", linkedinUrl: "https://www.linkedin.com/in/frankanwana" },
  { name: "Omodara Osiyemi", role: "Founder, Product Muse", experience: "15+", image: "/images/ppip/omodara.png", linkedinUrl: "https://www.linkedin.com/in/omolaraosiyemi" },
  { name: "Oluwatobiloba Animashaun", role: "Product Manager, Flutterwave", experience: "4+", image: "/images/ppip/oluwa.jpg", linkedinUrl: "https://www.linkedin.com/in/oluwatobiloba-animashaun-7a7737148" },
  { name: "Mercy Adeniyi", role: "Product Manager, Simpliride", experience: "2+", image: "/images/ppip/mercy.jpg", linkedinUrl: "https://www.linkedin.com/in/mercy-adeniyi-productmanager" },
];

export const audienceItems = [
  "Have foundational knowledge in their chosen track.",
  "Want to gain practical experience beyond classroom learning.",
  "Need stronger projects and work evidence to demonstrate their capabilities.",
  "Want to improve their professional thinking and execution.",
  "Are willing to work through practical challenges and receive feedback.",
  "Can collaborate with others and contribute to team activities.",
  "Are ready to commit to the full 12-week experience.",
];

export type Testimonial = { quote: string; name: string; role: string; /** Omit to show initials. */ photo?: string };

/** Short quotes shown in the carousel (from past participants' written testimonials). */
export const testimonials: Testimonial[] = [
  { name: "Awusinu Oluwaseun Iretiola", role: "Product Manager", photo: `${IMG}/testimonial-awusinu.jpg`, quote: "I've done several internships before, but ProductPointers was far more intensive and hands-on." },
  { name: "Taiwo Elizabeth", role: "Product Manager", photo: `${IMG}/testimonial-taiwo.jpg`, quote: "One of the biggest things I gained from the program was the confidence to start putting myself out there and positioning myself for opportunities." },
  { name: "Faith Anyim", role: "Product Manager", photo: `${IMG}/testimonial-faith.jpg`, quote: "I got hands-on, practical experience in problem discovery and product strategy, from interviewing users to recommending simple solutions that deliver business value. … It was just the right pivot I needed in my career." },
  { name: "Simdi Egbuna", role: "Product Manager", photo: `${IMG}/testimonial-simdi.jpg`, quote: "Our Amazon Marketplace project, for instance, taught me to look beyond what users say on the surface and really understand what is frustrating them." },
  { name: "Comfort Kehinde Olowookere", role: "Product Manager", photo: `${IMG}/testimonial-comfort.jpg`, quote: "I gained a deeper understanding of the importance of building products based on validated user needs, rather than assumptions." },
  { name: "Kosarachi Promise Ogboo", role: "Product Manager", photo: `${IMG}/testimonial-kosarachi.jpg`, quote: "I worked on two live platforms, HabitaLink and Guidely, and improved my presentation skills significantly. … I went from confusion to confidently building functional products in a short time." },
];

export const glance: [string, string][] = [
  ["Programme", "ProductPointers Apprenticeship Programme"],
  ["Duration", "12 Weeks"],
  ["Professional Tracks", "8 Specialised Tracks"],
  ["Industry Focus", "3 Industries per Cohort"],
  ["Delivery", "100% Online"],
  ["Learning Model", "Team-Based, Project-Led Apprenticeship"],
  ["Project Lifecycle", "Discovery, Validation, Design, Development, Testing, Launch and Review"],
  ["Learning Structure", "Weekly Curriculum, Assignments and Practical Assessments"],
  ["Mentorship", "Track-Specific Guidance and Cross-Functional Project Support"],
  ["Assessment", "Individual Deliverables, Team Milestones and Demonstrations"],
  ["Final Outcome", "Practical Experience and Verifiable Evidence of Work"],
];

export const howItWorks = [
  { title: "Choose Your Professional Track", description: "Select the discipline you want to develop professionally." },
  { title: "Indicate Your Industry Preference", description: "Choose the industry you are interested in working within. Final allocation depends on your application assessment, interview and available team placements." },
  { title: "Join a Cross-Functional Product Team", description: "Work alongside apprentices from different disciplines to develop a shared product." },
  { title: "Learn Through Practical Execution", description: "Apply your weekly curriculum through assignments, team activities, individual deliverables and product milestones." },
  { title: "Demonstrate Your Contribution", description: "Present your work, receive feedback and document your individual and team achievements." },
  { title: "Complete Your Apprenticeship", description: "Present your final work, demonstrate your learning and receive your verifiable ProductPointers Certificate of Completion upon meeting programme requirements." },
];

export const scholarshipIncludes = [
  "Practical work within your selected track.",
  "Guided project activities and milestone reviews.",
  "Mentorship, feedback and professional guidance.",
  "Opportunities to demonstrate your skills and contributions.",
  "A verifiable ProductPointers Certificate of Completion upon meeting programme requirements.",
  "Access to the ProductPointers Alumni Community.",
  "One personalised one-on-one session with The-Global'PM.",
  "LinkedIn personal brand development through compulsory weekly sharing of your learning journey and work.",
];

export const faqs: { q: string; a: string }[] = [
  { q: "What is the ProductPointers Apprenticeship Programme?", a: "The ProductPointers Apprenticeship Programme is a structured, 12-week practical learning experience that helps participants apply foundational knowledge, work through practical challenges and build evidence of their capabilities within their chosen discipline." },
  { q: "Which tracks are available?", a: "There are 8 tracks: Product Management, Software Engineering, Quality Assurance (QA), Product Design (UI/UX), Data Analytics, Product & Digital Marketing, Content Marketing and Social Media Management." },
  { q: "Can I apply for more than one track?", a: "No. Each application is for one track, so you can focus on building practical experience and evidence in a single discipline. Choose the track that best matches your foundational knowledge and career direction." },
  { q: "Do I need previous experience to apply?", a: "You don't need previous work experience, but you should already have foundational knowledge in your chosen track. Applicants are assessed against the readiness and foundational requirements of their selected track." },
  { q: "Is this a course or an apprenticeship?", a: "It's an apprenticeship, not another theory-based course. You'll apply what you already know by working on practical assignments and a shared product with a cross-functional team, with guidance and feedback along the way." },
  { q: "What kind of projects will I work on?", a: "You'll join a cross-functional team building a product within one of the cohort's industries (Fintech, E-commerce or Edtech). Your work will be specific to your track and will cover discovery, validation, design, development, testing, launch and review." },
  { q: "How much time do I need to commit each week?", a: "You should expect to commit approximately 10–15 hours per week, including your weekly curriculum, assignments, team collaboration, reviews and presentations." },
  { q: "Will I receive mentorship and feedback?", a: "Yes. You'll receive track-specific guidance from experienced mentors and coaches, feedback on your assignments and project milestones, opportunities to present your work, and a personalised one-on-one session with The-Global'PM." },
  { q: "Will I receive a certificate?", a: "Yes. You'll receive a verifiable ProductPointers Certificate of Completion upon meeting the programme requirements." },
  { q: "Is the apprenticeship scholarship-supported?", a: "Yes. The programme is scholarship-supported. Selected applicants pay a one-time scholarship commitment fee to secure their slot." },
  { q: "How do I apply?", a: "Click \"Apply for the Scholarship\", complete the short application form and submit it." },
  { q: "What happens after I apply?", a: "Check your email for your private interview link. The interview takes about 15 minutes and the link expires in 7 days. Final placement depends on your application assessment, interview performance, programme requirements and available team placements." },
];
