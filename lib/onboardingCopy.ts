/**
 * Wording for the native sign-up questions. Every line is the website's own wording
 * (MWWL-61 and Pack 183), word for word, except REG_HELP (see the note on it).
 */
export const SAVE_FINISH_LATER = "Save and finish later";
export const CONTINUE = "Continue";
export const SKIP = "Skip this question";
export const SAVING = "Saving...";
export const LOADING = "Loading your questions...";
export const TRY_AGAIN = "Try again";
export const SAVE_ERROR = "That answer didn't save. Check your connection and try again.";

export function questionOf4(n: number): string {
  return `Question ${n} of 4`;
}
export function finishingQuestion(n: number, total: number): string {
  return `Finishing your profile · Question ${n} of ${total}`;
}

export const JOB_Q = "What kind of work do you do?";
export const JOB_HELP = "Search or pick the closest. You can add your exact job title later.";
export const SEARCH_JOBS = "Search jobs";
export const MATCHING_JOBS = "Matching jobs";
export const JOB_FAMILIES_LABEL = "Job families";
export const NOT_LISTED = "My job isn't listed";
export const NO_JOB_MATCH = "Nothing on the list matches that yet.";
export const UNLISTED_HELP =
  "Type the name of your job. We will check the spelling before it is added to the list. Employers will not see what you type until then. Please also pick the closest job family, so we can still match you to roles.";
export const YOUR_JOB_TITLE = "Your job title";
export const TYPED_PLACEHOLDER = "For example, mechatronics technician";
export const CLOSEST_FAMILY = "Closest job family";
export function didYouMean(title: string): string {
  return `Did you mean ${title}?`;
}
export const USE_THIS = "Use this";

export const YEARS_Q = "How many years have you done this work?";
export const YEARS_HELP = "Count the years you have been paid to do it, in any country.";

export const LIVE_Q = "Which country do you live in now?";
export const LIVE_HELP = "Just the country you live in today, not your nationality.";
export const SEARCH_COUNTRIES = "Search all countries";
export const NO_COUNTRY = "No country matches that. Check the spelling.";

export const TARGETS_Q = "Which countries would you like to work in?";
export const TARGETS_HELP =
  "Pick up to 3, or choose Remote work or Anywhere. The number beside each country is how many roles are live there today.";
export const REMOTE_WORK = "Remote work";
export const ANYWHERE = "Anywhere";
export const PICKED_3 = "You've picked 3. Remove one to choose a different country.";
export function liveRolesIn(phrase: string): string {
  return `live roles in ${phrase}`;
}
export const COUNT_NOTE = "Live roles on Global Sponsor Hub today. The number updates as you choose.";

export const BASICS_DONE = "The basics are done";
export const BASICS_SAVED = "Your work, experience and countries are saved.";
export const FINISH_HELP =
  "Your profile starts hidden. Employers cannot find it unless you choose to let them. You can finish the rest now, or do this later.";
export const FINISH_NOW = "Finish your profile now";
export const DO_LATER = "Do this later";
export const SUMMARY_TITLE = "Your profile so far";
export const SUMMARY_WORK = "Work";
export const SUMMARY_EXPERIENCE = "Experience";
export const SUMMARY_LIVES = "Lives in";
export const SUMMARY_TARGETS = "Wants to work in";
export const SUMMARY_MOBILITY = "Move or remote";
export const NOT_ANSWERED = "Not answered yet";
export const OPEN_TO_MOVING = "Open to moving";
export const REMOTE_ONLY = "Remote only";
export const OPEN_TO_EITHER = "Open to either";
export function orAnywhere(phrase: string): string {
  return `${phrase}, or anywhere`;
}

export const QUAL_Q = "What is the highest level of education you've finished?";
export const QUAL_HELP = "Pick the closest match, in any country. It is not a visa check.";
export const SECTOR_Q = "Which sector do you work in?";
export const SECTOR_HELP = "Pick the closest. It helps match you to the right roles.";

export const WORK_EXAMPLE = "For example you are a citizen or permanent resident, or you already have permission to work there.";
export const YES_NO = ["Yes", "No", "Not sure"] as const;
export const VISA_HELP: Record<string, string> = {
  GB: "In the UK this means the employer would need to give you a certificate of sponsorship for a work visa.",
  AU: "In Australia this means the employer would need to sponsor and nominate you for a work visa.",
  CA: "In Canada this usually means the employer would need an LMIA or another approval for an employer-specific work permit.",
  DE: "In Germany this means you would need a work visa or residence permit for this job, which the employer supports with the job offer.",
};
export const NOT_SURE_NOTE = "That's fine. A regulated adviser or a specialist can explain the rules for that country.";
export const START_Q = "When could you start a new job?";
export const START_HELP = "Pick the earliest date you could really start, counting any notice you need to give.";
export const START_OPTIONS = ["Straight away", "Within 1 month", "In 1 to 3 months", "In more than 3 months"] as const;

/** Changed from the website's line, which says "qualification". Elena to confirm. */
export const REG_HELP = "The regulator in that country decides this, not Global Sponsor Hub or an employer.";
export const REGULATOR: Record<string, string> = {
  GB: "In the UK, nurses and midwives register with the Nursing and Midwifery Council (NMC).",
  AU: "In Australia, nurses and midwives register with the NMBA through Ahpra. ANMAC does skills assessments for migration, not registration.",
  CA: "In Canada, the regulator in the province or territory where you'll work grants the licence. NNAS doesn't grant licences.",
  DE: "In Germany, the authority in the state where you'll work decides recognition (Anerkennung) and the permit to practise.",
};
export const REG_OPTIONS = [
  "Registered or licensed in this country",
  "Applied, waiting for a decision",
  "Decision received, further steps needed",
  "Not started",
  "Not needed for my job",
  "Not sure",
] as const;
export const REG_FURTHER = "For example a test, an adaptation period or an exam";

const THE_COUNTRIES = new Set(["United Kingdom", "United States", "Netherlands"]);
export function countryPhrase(name: string): string {
  return THE_COUNTRIES.has(name) ? `the ${name}` : name;
}
export function workQuestion(countryName: string): string {
  return `Can you already work in ${countryPhrase(countryName)}?`;
}
export function visaQuestion(countryName: string): string {
  return `Would you need a work visa or permit linked to an employer to work in ${countryPhrase(countryName)}?`;
}
export function registrationQuestion(countryName: string): string {
  return `Are you registered or licensed to do this work in ${countryPhrase(countryName)}?`;
}
