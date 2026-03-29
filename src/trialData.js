/**
 * Clinical Trial Dataset for Pediatric Digital Mental Health
 *
 * SCHEMA: Each trial object has these fields:
 *   nct_id: string           — ClinicalTrials.gov identifier (e.g. "NCT06239519")
 *   shortName: string        — Short display name for the building label
 *   title: string            — Full official trial title
 *   sponsor: string          — Sponsoring organization name
 *   sponsorType: string      — One of: "university" | "hospital" | "company" | "government"
 *   status: string           — One of: "RECRUITING" | "COMPLETED" | "ACTIVE_NOT_RECRUITING"
 *   enrollment: number       — Target or actual enrollment count
 *   conditions: string[]     — Array of condition/disorder tags
 *   interventionType: string — One of: "mobile_app" | "telehealth" | "digital_cbt" | "online_program" | "vr"
 *   country: string          — Country name (used for district placement)
 *   startDate: string        — Start date in YYYY-MM-DD or YYYY-MM format
 *   completionDate: string   — Expected/actual completion date
 *   description: string      — Brief description of the trial
 *   link: string             — Direct URL to ClinicalTrials.gov page
 *
 * TO ADD A NEW TRIAL: Copy an existing entry, fill in all fields, and add it
 * to the array. The city layout will auto-place it in the correct district
 * based on the `country` field:
 *   - "Canada"        → Maple District (top-left)
 *   - "United States" → Liberty Quarter (center)
 *   - "Sweden"        → Nordic Bloc (top-right)
 *   - Other countries  → Global Quarter (bottom-right)
 */

const trials = [
  {
    nct_id: "NCT06239519",
    shortName: "JoyPop App",
    title: "JoyPop Mobile Mental Health App for 12-17 Year Olds",
    sponsor: "Lakehead University",
    sponsorType: "university",
    status: "RECRUITING",
    enrollment: 110,
    conditions: ["Emotion Regulation", "Depression", "Anxiety", "Stress"],
    interventionType: "mobile_app",
    country: "Canada",
    startDate: "2024-02-01",
    completionDate: "2025-12",
    description: "RCT of JoyPop mobile app for youth on mental health waitlists. Targets emotion regulation as primary outcome. iOS-only, 4-week intervention with twice-daily use.",
    link: "https://clinicaltrials.gov/study/NCT06239519"
  },
  {
    nct_id: "NCT05898516",
    shortName: "JoyPop Indigenous",
    title: "JoyPop App for Indigenous Youth 12-17",
    sponsor: "Lakehead University",
    sponsorType: "university",
    status: "RECRUITING",
    enrollment: 110,
    conditions: ["Emotion Regulation", "Depression", "Anxiety", "Stress"],
    interventionType: "mobile_app",
    country: "Canada",
    startDate: "2023-05-26",
    completionDate: "2025-12",
    description: "JoyPop app RCT for Indigenous youth in Northwestern Ontario on mental health waitlists. Partnership with Dilico Anishinabek Family Care.",
    link: "https://clinicaltrials.gov/study/NCT05898516"
  },
  {
    nct_id: "NCT06455397",
    shortName: "BEAM mHealth",
    title: "BEAM mHealth Tool for Young Children",
    sponsor: "University of Manitoba",
    sponsorType: "university",
    status: "RECRUITING",
    enrollment: 400,
    conditions: ["Depression", "Anxiety", "Parenting", "Child Development"],
    interventionType: "mobile_app",
    country: "Canada",
    startDate: "2024-03-11",
    completionDate: "2026-12",
    description: "mHealth tool to prevent mental health problems and improve developmental outcomes in young children. 400 participant target.",
    link: "https://clinicaltrials.gov/study/NCT06455397"
  },
  {
    nct_id: "NCT07026838",
    shortName: "LightBEAM",
    title: "LightBEAM Massive Open Online Intervention",
    sponsor: "University of Manitoba",
    sponsorType: "university",
    status: "RECRUITING",
    enrollment: 300,
    conditions: ["Depression", "Anxiety", "Parenting", "Child Development"],
    interventionType: "online_program",
    country: "Canada",
    startDate: "2025-02-14",
    completionDate: "2027-09",
    description: "Massive open online intervention for family wellbeing. Builds on BEAM program evidence base.",
    link: "https://clinicaltrials.gov/study/NCT07026838"
  },
  {
    nct_id: "NCT04770168",
    shortName: "HP Wellness",
    title: "Harry Potter CBT Curriculum for Children",
    sponsor: "Sunnybrook Health Sciences Centre",
    sponsorType: "hospital",
    status: "RECRUITING",
    enrollment: 3204,
    conditions: ["Suicidal Ideation", "Self-Harm"],
    interventionType: "digital_cbt",
    country: "Canada",
    startDate: "2021-09-01",
    completionDate: "2026-09",
    description: "Gamified CBT curriculum using Harry Potter themes to improve mental wellness and reduce suicidal ideation. 3,200+ children enrolled.",
    link: "https://clinicaltrials.gov/study/NCT04770168"
  },
  {
    nct_id: "NCT06486688",
    shortName: "Virtual SBIRT",
    title: "Virtual SBIRT for Pediatric Primary Care",
    sponsor: "Kaiser Permanente",
    sponsorType: "hospital",
    status: "RECRUITING",
    enrollment: 22320,
    conditions: ["Adolescent Substance Use", "Mental Health"],
    interventionType: "telehealth",
    country: "United States",
    startDate: "2024-02-13",
    completionDate: "2027-08",
    description: "Massive telehealth screening and brief intervention for adolescent substance use in primary care. Largest trial in this space at 22,000+ enrollment.",
    link: "https://clinicaltrials.gov/study/NCT06486688"
  },
  {
    nct_id: "NCT05449002",
    shortName: "Digital SSI",
    title: "Digital Single-Session Intervention for Waitlisted Youth",
    sponsor: "Harvard University",
    sponsorType: "university",
    status: "RECRUITING",
    enrollment: 226,
    conditions: ["Anxiety", "Depression", "Conduct Disorder", "Stress"],
    interventionType: "digital_cbt",
    country: "United States",
    startDate: "2022-09-05",
    completionDate: "2027-05",
    description: "Testing digital single-session intervention for youth on psychotherapy waitlists. 5 sites across the US.",
    link: "https://clinicaltrials.gov/study/NCT05449002"
  },
  {
    nct_id: "NCT05920252",
    shortName: "Vira Platform",
    title: "Vira Digital Risk Reduction for Youth Suicide",
    sponsor: "Ksana Health",
    sponsorType: "company",
    status: "RECRUITING",
    enrollment: 78,
    conditions: ["Suicide", "Mental Health", "Anhedonia"],
    interventionType: "mobile_app",
    country: "United States",
    startDate: "2024-08-14",
    completionDate: "2026-12",
    description: "Digitally-assisted risk reduction platform for youth at high risk for suicide. Company-sponsored (Ksana Health).",
    link: "https://clinicaltrials.gov/study/NCT05920252"
  },
  {
    nct_id: "NCT05462652",
    shortName: "Project STAND",
    title: "Self-guided Treatment for Adolescents Navigating Depression",
    sponsor: "Limbix Health, Inc.",
    sponsorType: "company",
    status: "COMPLETED",
    enrollment: 223,
    conditions: ["Depression"],
    interventionType: "digital_cbt",
    country: "United States",
    startDate: "2022-07-28",
    completionDate: "2023-04",
    description: "Self-guided digital CBT treatment for adolescent depression. Company-sponsored by Limbix Health. Completed.",
    link: "https://clinicaltrials.gov/study/NCT05462652"
  },
  {
    nct_id: "NCT06466447",
    shortName: "NOCD Teletherapy",
    title: "NOCD Video Teletherapy for Pediatric OCD",
    sponsor: "NOCD",
    sponsorType: "company",
    status: "COMPLETED",
    enrollment: 2173,
    conditions: ["OCD"],
    interventionType: "telehealth",
    country: "United States",
    startDate: "2020-07-23",
    completionDate: "2024-05",
    description: "Retrospective study of video teletherapy for child/adolescent OCD using exposure and response prevention. 2,173 participants.",
    link: "https://clinicaltrials.gov/study/NCT06466447"
  },
  {
    nct_id: "NCT07407946",
    shortName: "mHealth TF-CBT",
    title: "Blended mHealth Trauma-Focused CBT for Adolescent PTSD",
    sponsor: "Umeå University",
    sponsorType: "university",
    status: "RECRUITING",
    enrollment: 40,
    conditions: ["PTSD"],
    interventionType: "mobile_app",
    country: "Sweden",
    startDate: "2026-02-23",
    completionDate: "2028-12",
    description: "Blended app + in-person trauma-focused CBT with compassion component for adolescent PTSD in Northern Sweden.",
    link: "https://clinicaltrials.gov/study/NCT07407946"
  },
  {
    nct_id: "NCT06661460",
    shortName: "iCBT Youth Anxiety",
    title: "Internet-Delivered CBT for Youth Anxiety Disorders",
    sponsor: "Lund University",
    sponsorType: "university",
    status: "RECRUITING",
    enrollment: 48,
    conditions: ["Anxiety Disorders", "Social Anxiety", "Panic Disorder"],
    interventionType: "digital_cbt",
    country: "Sweden",
    startDate: "2025-12-12",
    completionDate: "2027-03",
    description: "New internet-delivered CBT intervention for youth with multiple anxiety disorder types.",
    link: "https://clinicaltrials.gov/study/NCT06661460"
  },
  {
    nct_id: "NCT03797716",
    shortName: "Little Journey",
    title: "Little Journey App for Peri-operative Anxiety",
    sponsor: "University College London",
    sponsorType: "university",
    status: "COMPLETED",
    enrollment: 596,
    conditions: ["Anxiety", "Peri-operative Distress"],
    interventionType: "mobile_app",
    country: "United Kingdom",
    startDate: "2019-09-09",
    completionDate: "2024-03",
    description: "Multi-site RCT of the Little Journey app for reducing peri-operative anxiety in children. 17 sites, 596 enrolled.",
    link: "https://clinicaltrials.gov/study/NCT03797716"
  },
  {
    nct_id: "NCT06232747",
    shortName: "I-CARE",
    title: "I-CARE Digital Intervention for Psychiatric Boarding",
    sponsor: "Dartmouth-Hitchcock Medical Center",
    sponsorType: "hospital",
    status: "ACTIVE_NOT_RECRUITING",
    enrollment: 109,
    conditions: ["Suicidal Ideation", "Mental Health Disorder"],
    interventionType: "digital_cbt",
    country: "United States",
    startDate: "2024-02-29",
    completionDate: "2026-07",
    description: "Modular digital intervention to reduce suicidal ideation and emotional distress during pediatric psychiatric boarding in emergency departments.",
    link: "https://clinicaltrials.gov/study/NCT06232747"
  },
  {
    nct_id: "NCT04091633",
    shortName: "eSMHP Pakistan",
    title: "Technology-Assisted School Mental Health in Rural Pakistan",
    sponsor: "Human Development Research Foundation",
    sponsorType: "government",
    status: "COMPLETED",
    enrollment: 971,
    conditions: ["Behavioral Problems", "Depression", "Anxiety", "ADHD"],
    interventionType: "online_program",
    country: "Pakistan",
    startDate: "2019-10-07",
    completionDate: "2021-06",
    description: "Enhanced school mental health program using technology in rural Pakistan public schools. 971 children enrolled across clusters.",
    link: "https://clinicaltrials.gov/study/NCT04091633"
  }
];

export default trials;
