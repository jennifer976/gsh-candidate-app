/** Mirrors the Global Sponsor Hub website legal pages. Bundled for offline/in-app reading. */
export const LEGAL_LAST_UPDATED = "10 December 2026";

export type LegalSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

export type LegalDocDef = {
  title: string;
  subtitle?: string;
  sections: LegalSection[];
};

export type LegalDocId =
  | "privacy-policy"
  | "terms-and-conditions"
  | "cookie-policy"
  | "acceptable-use"
  | "matching-explained";

export const LEGAL_DOCUMENTS: Record<LegalDocId, LegalDocDef> = {
  "privacy-policy": {
    title: "Privacy Policy",
    subtitle: "Last updated: 10 December 2026",
    sections: [
      {
        heading: "Who we are",
        paragraphs: [
          "This notice explains what personal data Global Sponsor Hub uses, why, who sees it and how you can control it.",
          "Global Sponsor Hub is run by Global Sponsor Hub Ltd, a company registered in England and Wales (company number 15677766), whose registered office is at Suite G04, 1 Quality Court, Chancery Lane, London, England, WC2A 1HR. Global Sponsor Hub Ltd is the data controller for the personal data described here. When this notice says \"we\" or \"us\", it means Global Sponsor Hub Ltd. You can contact us about your data at support@globalsponsorhub.com.",
        ],
      },
      {
        heading: "1. Data we collect",
        paragraphs: [
          "What we collect depends on how you use Global Sponsor Hub.",
          "Right to work evidence is collected for UK specialists who do UK work, to meet UK immigration law. It is stored for admin access only, kept for the length of the listing and for two years afterwards, then deleted.",
        ],
        bullets: [
          "Everyone with an account: your name, email address, password (stored securely, never in plain text), account type, sign-in and security records, and your email and contact choices.",
          "Job seekers: your profile (the work you do, where you live now, where you'd like to work, skills, experience, qualifications, languages and salary hopes), your CV, anything you choose to tell us about citizenship, right to work, visa sponsorship or professional registration, saved roles, applications, messages, and your choices about who can find and contact you.",
          "HR, talent and global mobility professionals who join free: your professional profile (role, country, areas of expertise, a short bio and an optional company link) and your choices about who can contact you.",
          "Employers and recruitment agencies: company details, the people who use the account, roles you post or link, where applications go, your plan and billing details.",
          "Specialists: your business details, your directory listing, evidence you send us, the requests you receive and accept, your founding place dates, and, if you do work in the UK, the right to work records described below.",
          "Community: the questions, answers and reports you post, the country you tag them with, and whether an answer was marked \"Helpful answer\".",
          "Affiliates: your affiliate code and the referrals and payments linked to it.",
          "Site use: pages visited and device details, but only for the optional tools you allow in Cookie settings (see the Cookie Policy).",
        ],
      },
      {
        heading: "2. Why we use it",
        paragraphs: [
          "We only use your data for a clear reason that the law allows.",
          "Where a job seeker arrived through an approved affiliate link, we use whether the profile is at least 50% complete, whether a CV is stored, and whether the job seeker chose to be found by employers or agencies, to decide a 25 pence affiliate payment. The affiliate only sees that a job seeker was counted and the amount. They never get the CV, the profile or contact details.",
        ],
        bullets: [
          "What we do: Run your account and the services you ask for (profiles, saved roles, applications, messages, posting roles, the specialist directory, requests for help). Why the law allows it: To provide the service you signed up for (contract).",
          "What we do: Show your job seeker profile to employers or agencies, or share your request with specialists. Why the law allows it: Your choice, which you can change at any time in settings (consent).",
          "What we do: Profile reminders and account and service emails. Why the law allows it: To keep the service useful and your account working (legitimate interests). You can stop profile reminders in one click.",
          "What we do: The fortnightly email for HR, talent and mobility users and specialists. Why the law allows it: Because it's part of using Global Sponsor Hub (legitimate interests). You can unsubscribe from any issue.",
          "What we do: Newsletters you signed up for. Why the law allows it: Your choice (consent).",
          "What we do: Optional analytics, error reports, heatmaps and session recordings, and advertising measurement. Why the law allows it: Only if you allow them in Cookie settings (consent).",
          "What we do: Payments, invoices and tax records. Why the law allows it: To take payment (contract) and to meet tax law (legal obligation).",
          "What we do: Keeping the platform safe, preventing fraud and spam, and moderating content. Why the law allows it: To protect users and the service (legitimate interests).",
          "What we do: Right to work checks and records. Why the law allows it: To meet UK immigration law (legal obligation).",
          "What we do: Counting a job seeker for an affiliate payment (see below). Why the law allows it: To run the affiliate programme fairly (legitimate interests).",
        ],
      },
      {
        heading: "3. Who can see your data",
        paragraphs: [
          "Employers and agencies with a current 30-day talent pool pass can see a summary of your profile, but only if you turned on \"Let employers who have paid find my profile\" (or the agency version).",
          "A summary shows your job title, years of experience, the country you are based in, up to six skills, the countries you are open to, whether you need visa sponsorship and when you can start. It does not show your name, photo or contact details. It is still information about you, so we treat it as personal data.",
          "They can invite you to a role only if you also said yes to messages from that type of account.",
          "Your name and contact details go to them only if you apply or say yes to that invite. A role buyer without a pass sees only how many job seekers match, never a profile.",
          "You can turn the switch off in Settings at any time. You stop appearing in future searches, but we can't take back an application, message or details an employer already received. Your earlier yes to the older \"subscribed\" switch carries over to this one, because the purpose is the same: only paying employers and agencies can search. If you said no, it stays no.",
          "Specialists: when you ask for help with a move, we read your request first. Once we send it to a specialist, they can see your request and notes, and your name, email and phone number, so they can get in touch.",
          "You can withdraw your consent to share specialist requests at any time through our contact page. We will then stop sending your request to any more specialists. A specialist who has already received it may still have your details, so ask them directly if you want those deleted.",
          "HR, talent and global mobility professionals: if you join as an HR, talent or global mobility professional, you choose who can send you a connection request or an enquiry.",
          "Community: questions and answers in the open topics are public. Anyone can read them and search engines can show them, so please don't post anything that identifies you or anyone else, like a phone number, email address or CV. Posts in other topics are seen only by users allowed in that topic and by the Global Sponsor Hub team. Specialist answers show the specialist's name and a link to their profile.",
          "Applying on an employer's own site: when a role takes you to an employer's or agency's site, that organisation handles your application under its own privacy notice. Global Sponsor Hub doesn't receive or control that application.",
          "Others: we may share data when the law requires it, to protect people from harm or fraud, or with a buyer if the business is ever sold, in which case this notice keeps applying to your data.",
          "We never sell your personal data.",
        ],
      },
      {
        heading: "4. AI features",
        paragraphs: [
          "Profile suggestions: if you choose, we send text you own (such as your CV) to our AI provider to suggest profile entries. Nothing is added to your profile until you accept a suggestion. This feature only runs where our contract with the provider says your data isn't used to train its models, and we ask the provider not to store it.",
          "The website chat assistant is switched off for now. If it comes back, this section will say how it works before you can use it.",
          "No automated decisions: Global Sponsor Hub doesn't use AI or automated tools to decide who gets a job, a visa or a request accepted.",
        ],
      },
      {
        heading: "5. Services we use and international transfers",
        paragraphs: [
          "We use these services to run Global Sponsor Hub: Vercel (website hosting); Hetzner (the servers that run our service); MongoDB (main database) and Supabase (blog and site content, hosted in the EU); Resend (sending emails); Stripe (payments); OpenAI (the AI features above); Slack, run by Slack Technologies (internal team alerts about new accounts, payments, reports and messages, so we can act on them); Sentry (error reports), only if you allow Analytics & diagnostics in Cookie settings.",
          "Our Slack alerts include company or business names (which can identify a sole trader), plans and payment amounts, internal account ids inside links to our admin pages, and error counts. They don't include job seeker names, email addresses or message content.",
          "Only if you allow them in Cookie settings: PostHog, hosted in the EU (analytics, surveys and error reports), Google Tag Manager, Google Analytics and Google Ads (measurement and advertising), the LinkedIn Insight Tag (advertising measurement) and Microsoft Clarity (heatmaps and session recordings). Vercel Analytics counts page visits when Analytics & diagnostics is on. The Cookie Policy names each cookie.",
          "Some of these services are based in, or can be reached from, other countries, including the United States. When personal data leaves the UK, we make sure the safeguards UK data protection law requires are in place, such as an adequacy decision or approved contract terms with the provider.",
        ],
      },
      {
        heading: "6. How long we keep it",
        paragraphs: [
          "Your account: until you delete it, or until we close it under our Terms.",
          "We never close or delete an account because a profile is incomplete or because you haven't applied for anything.",
          "After you delete your account: we remove it from our live systems. Sometimes this happens in two steps: first the account is hidden, then it's fully deleted. Copies in backups are cleared within 90 days. If you're an employer, we may keep a short copy of your deleted job listings and related application details for up to 90 days.",
          "Requests for help from specialists: reviewed after 365 days and deleted after 730 days, unless we need them longer for a dispute, finance, security or audit reason.",
          "Right to work records: kept for as long as the specialist is listed and for two years afterwards, then deleted. They aren't part of the 730-day deletion above.",
          "Profile suggestion drafts: deleted automatically when they expire.",
          "Your Community posts are removed.",
          "Things we must keep: limited records needed for payments, tax, fraud prevention, security, disputes and the law. When your account is deleted, we keep a short record that you left (your former account ID, name, email, account type, when and how you left, and your reason if you give one) for 12 months, then delete it. We also keep your email address on a \"do not email\" list if you've opted out or deleted your account, so we never email you again by mistake.",
        ],
      },
      {
        heading: "7. Emails and your choices",
        paragraphs: [
          "Account and service emails: for example sign-in codes, application updates and \"Someone answered your question\". We send these because you have an account.",
          "If your job seeker profile is missing key details, we send two reminders in your first 30 days, then stop. Every reminder has a \"Stop these reminders\" link that works in one click, without signing in. Stopping them doesn't affect job alerts or account emails.",
          "The fortnightly email: a short email every fortnight for HR, talent and global mobility users and specialists, with what has changed in visas and moving abroad by country, and a link to the official source. You can unsubscribe from any issue.",
          "Newsletters: only if you signed up. You can unsubscribe at any time.",
          "Cookies and analytics: you choose these in Cookie settings at the bottom of every page. See the Cookie Policy.",
        ],
      },
      {
        heading: "8. Your rights and complaints",
        paragraphs: [
          "You can ask to see, correct or delete your data, ask us to stop or limit using it, or object to how we use it. Where we rely on your consent, you can withdraw it at any time, and that doesn't affect what we did before. You can delete your account in settings. To ask for a copy of your data, email support@globalsponsorhub.com from your registered email address. We'll reply within one month, as the law requires.",
          "If you're unhappy with how we've used your data, please tell us first at support@globalsponsorhub.com. You can also complain to the Information Commissioner's Office at ico.org.uk.",
        ],
      },
      {
        heading: "9. People we contact about Global Sponsor Hub",
        paragraphs: [
          "This section is for people who don't have a Global Sponsor Hub account but who we email at work. For example, someone at a business that hires from abroad, or a specialist who helps people move or work in another country. Global Sponsor Hub Ltd, named at the top of this notice, is responsible for your details. You can reach us at support@globalsponsorhub.com.",
          "Why we email you: to tell businesses they can post roles on Global Sponsor Hub, and to ask specialists if they'd like to be listed. The law allows this because we have a legitimate interest in letting businesses and specialists know about Global Sponsor Hub, and we only use work contact details to do it.",
          "What we hold: your name, work email address, job title, company, and where we found your details.",
          "Where we found them: your company's website, LinkedIn, or Apollo, a business contact database. Our first email to you says which one.",
          "Who handles them: Apollo; Google Workspace, which we use to send and store email; and AI tools we use to help write and manage our outreach. Google Workspace and the AI tools handle your details only on our behalf. Apollo also runs its own business contact database and is responsible for the details it holds there, under its own privacy policy at apollo.io/privacy-policy. We never sell your details.",
          "Apollo and Google (which provides Google Workspace) are based in the US, so your details may be held there. Both are certified under the UK Extension to the EU-US Data Privacy Framework (the UK-US data bridge), which UK law treats as giving adequate protection. We also use AI service providers, some based in the US, to help write and manage our outreach, so your details may be held outside the UK. You can contact us to ask how your details are protected when this happens.",
          "How long we keep them: 12 months after we last contact you, then we delete them. If you ask us to stop, we keep only your email address on our \"do not email\" list, so we never contact you again by mistake.",
          "Your rights: you can ask to see, correct or delete your details, or ask us to limit how we use them. Email support@globalsponsorhub.com. If you're unhappy with how we've used your details, you can complain to the Information Commissioner's Office at ico.org.uk.",
          "You can tell us to stop contacting you at any time, for any reason, by replying to any of our emails or writing to support@globalsponsorhub.com. We will stop.",
          "We don't use automated tools to make decisions about you.",
        ],
      },
      {
        heading: "10. Marketing emails to job seekers",
        paragraphs: [
          "If you have a job seeker account, we may send you marketing emails from Global Sponsor Hub, such as new roles, guides and news. These are separate from the account and service emails in section 7. Switching off marketing emails, or unsubscribing from them, doesn't stop job alerts or profile reminders, which have their own settings.",
          "When you sign up, you can tick \"Don't send me marketing emails\". If your account was made before that box was added, marketing emails are switched on, and you can switch them off at any time.",
          "We send these because you have a Global Sponsor Hub account and haven't switched them off. Under UK data protection law, we rely on our legitimate interests: telling people who signed up about roles, guides and news on Global Sponsor Hub.",
          "To stop them, switch off \"Marketing emails\" in Settings, or use the unsubscribe link in any marketing email. The link doesn't need you to sign in. Many email apps also show their own Unsubscribe button next to our name, which stops them in one click.",
          "Stopping marketing emails doesn't stop account and service emails, such as sign-in codes and application updates.",
          "You can tell us to stop marketing emails at any time, for any reason, and we will stop.",
        ],
      },
      {
        heading: "11. If you buy a role, a pack of roles or a talent pool pass",
        paragraphs: [
          "This section is for employers and agencies who buy a role, a pack of roles or a talent pool pass, with or without a password. The rest of this policy still applies.",
          "Who is responsible for your data. Global Sponsor Hub Ltd, company number 15677766, Suite G04, 1 Quality Court, Chancery Lane, London, England, WC2A 1HR. You can contact us at support@globalsponsorhub.com.",
          "What we collect:",
        ],
        bullets: [
          "Your name, work email and the business name, company website and billing address you give us.",
          "The role you post: title, description, location, how people apply, and its dates.",
          "For a talent pool pass: your account details, the code we send to confirm your work email, the searches you run, the job seekers you invite and their answers.",
          "Payment records: what you bought, the amount, the date and the Stripe reference. Your card details go straight to Stripe. We never see or keep your full card number.",
          "Technical records such as the time you used your manage link, to keep the service secure.",
          "What we do: Take your payment, publish your role, send your receipt and manage link, run your pass. Why: To give you what you bought. Legal basis: Contract (Article 6(1)(b)).",
          "What we do: Check that your email matches your company website, refuse free email addresses, limit invites, review roles that wait for a check, stop fake or misleading roles. Why: To protect job seekers and keep the site real. Legal basis: Legitimate interests (Article 6(1)(f)). You can object, see \"Your rights\".",
          "What we do: Keep payment and accounting records. Why: Company and tax law. Legal basis: Legal obligation (Article 6(1)(c)).",
        ],
      },
      {
        heading: "12. If you buy: who we share it with",
        bullets: [
          "Stripe, who take your payment for us. Stripe also uses payment data under its own privacy policy for fraud prevention and legal reasons: https://stripe.com/gb/privacy .",
          "The providers we use to host the site and send email: Vercel (website hosting), Hetzner (the servers that run our service), MongoDB (main database) and Resend (sending emails).",
          "A job seeker, if you invite them: they see your company name and the role in the invite. They see nothing else about you until they apply or reply.",
          "HMRC, Companies House, our accountant or a court, only where the law requires it.",
        ],
      },
      {
        heading: "13. If you buy: transfers, how long we keep it and your rights",
        paragraphs: [
          "Sending data outside the UK. Some of the services we use are based in, or can be reached from, other countries, including the United States. When personal data leaves the UK, we make sure the safeguards UK data protection law requires are in place, such as an adequacy decision or approved contract terms with the provider. Section 5 lists the services we use.",
          "How long we keep it. Payment and accounting records: for as long as the law requires, which for company records is normally 6 years from the end of the financial year they relate to (GOV.UK). Role details, your manage link and pass activity: while the role or pass is active and for 6 years afterwards, so we can deal with refunds, complaints and disputes. Then we delete or anonymise them.",
          "Whether you have to give it. You need to give your name, work email, business name and billing address to buy. Without them we cannot take your order.",
          "Automated decisions. The free-email and website-match checks run automatically. If your email does not match, a person at Global Sponsor Hub reviews your role before it goes live or is declined and refunded in full. No decision about you is made only by a computer in a way that has a legal or similarly significant effect.",
          "Your rights. You can ask for a copy of your data, ask us to correct it, ask us to delete it, ask us to limit how we use it, or ask us to move it to someone else. Where we rely on legitimate interests you can object to that use, and we will stop unless we have a strong reason to carry on. Email support@globalsponsorhub.com. If you are not happy, you can complain to the Information Commissioner's Office at ico.org.uk or 0303 123 1113.",
        ],
      },
    ],
  },
  "terms-and-conditions": {
    title: "Job Seeker and General Terms",
    subtitle: "Last updated: 10 December 2026",
    sections: [
      {
        heading: "1. Who we are",
        paragraphs: [
          "Global Sponsor Hub connects employers, recruitment agencies, job seekers and specialists, making hiring with visa sponsorship, relocation or global remote roles easier for everyone. These terms apply to everyone who uses it.",
          "Global Sponsor Hub is run by Global Sponsor Hub Ltd, a company registered in England and Wales (company number 15677766), whose registered office is at Suite G04, 1 Quality Court, Chancery Lane, London, England, WC2A 1HR. \"We\" and \"us\" mean Global Sponsor Hub Ltd. Global Sponsor Hub is a platform that connects people. It isn't an employer, an immigration adviser or a government body. It does not employ, sponsor or place job seekers, and doesn't decide who gets a visa or who gets hired.",
          "Other terms also apply where relevant: the Payment and Commercial Terms, the Employer Terms, the Specialist Request Terms, the Affiliate Programme Terms, the Acceptable Use Policy, the Privacy Policy and the Cookie Policy.",
        ],
      },
      {
        heading: "2. Your account",
        paragraphs: [
          "Job seekers use Global Sponsor Hub free, always.",
          "HR, talent and global mobility professionals can join free with a personal profile, with no company account needed. A personal profile never gives access to a company's hiring account.",
          "You must be 18 or over, give accurate information, keep your password safe and follow the law.",
          "Roles on Global Sponsor Hub may be posted by employers, by recruitment agencies, or found on employers' own careers sites. Each role shows where it came from and how to apply. When you apply on an employer's or agency's own site, that organisation handles your application under its own terms.",
        ],
      },
      {
        heading: "3. Job seeker profiles and being found",
        paragraphs: [
          "Your profile can include the work you do, skills, experience, qualifications, languages, where you live, where you'd like to work, salary hopes and anything you choose to tell us about citizenship, right to work, sponsorship or professional registration. Those statements are yours: Global Sponsor Hub doesn't check them unless it says so.",
          "Employers and agencies can only find you if you choose to be found, and only the account types you choose. Messages need a separate yes. You can change these choices at any time in settings, but that doesn't take back applications, messages or details already shared.",
          "Employers and agencies with a current 30-day talent pool pass, employers who still have an older Talent Access subscription or a Growth or Scale plan, and agencies who still have a paid plan, can search for job seekers who chose to be found by that type of account.",
          "If you post a role, you can see how many job seekers match it. Only pass holders can see summaries without names, photos or contact details and invite those job seekers. A job seeker's name and contact details stay hidden until they say yes to an invite.",
          "Match explanations on Global Sponsor Hub show how your profile lines up with a role. They're a guide, not a visa decision, legal advice, a likelihood or a hiring decision. Being found or messaged doesn't guarantee an interview or a job.",
          "If you use the optional profile suggestions, you choose which suggestions, if any, go into your profile. The AI doesn't decide anything about your immigration status, nationality or eligibility.",
        ],
      },
      {
        heading: "4. Requests for help from specialists",
        paragraphs: [
          "You can ask specialists for help with a move, with or without a job offer, and make more requests as your needs change. You choose to share your details with specialists when you send a request.",
          "Specialists matched to your request can read the destination, needs, stage, timing and notes before they decide, so please leave contact details out of the notes. A specialist sees your contact details only after they accept your request, and only while your consents are still on. You can see who received your request and its status in your dashboard.",
          "Specialists listed on Global Sponsor Hub are independent businesses. They aren't employed by Global Sponsor Hub, and any agreement you make with a specialist is between you and them. The Specialist Request Terms cover the specialist's side.",
          "We check every company is a real business before it can post a role or be listed, and specialists sign up with a work email address. If anything looks off, we get in touch and ask them some questions. We'd still always recommend doing your own checks before you agree to anything. Our checks aren't an endorsement or a guarantee of the service.",
        ],
      },
      {
        heading: "5. Community",
        paragraphs: [
          "If you post in Community, the question and answer space on Global Sponsor Hub, these rules apply as well as the rest of these terms.",
          "Community has open topics that anyone can read and topics for HR, talent and global mobility users and specialists. Only Global Sponsor Hub creates topics.",
          "Ask about visas, moving and working abroad. Please don't post job requests, job adverts, CVs or \"please sponsor me\" messages. Roles belong on Jobs.",
          "Posts that include a phone number, an email address, a CV, a job advert or a \"sponsor me\" request may be held for a check before they appear.",
          "Anyone can report a post. We may hold, edit, hide or remove any post, and limit or close an account that breaks these rules, for example by making it read-only. We don't have to explain every decision, but we'll act fairly.",
          "A \"Helpful answer\" mark means our team found the answer useful. It isn't legal or immigration advice, an endorsement, or a promise about your own situation.",
          "You keep ownership of what you post. By posting, you give Global Sponsor Hub a free, non-exclusive, worldwide licence to host, show, copy, format and share your post on Global Sponsor Hub, in the fortnightly email and on Global Sponsor Hub's social channels, with credit to the name shown on your post. The licence ends when your post is removed, except for copies already sent or shared.",
          "You're responsible for what you post. Only post what's true to the best of your knowledge and what you have the right to share.",
        ],
      },
      {
        heading: "6. Content and behaviour",
        paragraphs: [
          "Only share what you have the right to share. Don't mislead, discriminate, harass, scrape, spam, disrupt the service or misuse anyone's personal data. The Acceptable Use Policy has the full rules. We may reject, hide, move, keep for an investigation or remove content that breaks these terms.",
        ],
      },
      {
        heading: "7. Not immigration or legal advice",
        paragraphs: [
          "Global Sponsor Hub is a platform that connects people. The guides, tools, key dates, match explanations, chat answers and Community posts on Global Sponsor Hub are general information only. They aren't legal, immigration, tax or financial advice, and they may not fit your situation. Visa rules change often. Specialists listed on Global Sponsor Hub are independent and are responsible for their own advice and services. Before you make a decision, please check with a qualified adviser or the official government source for the country concerned.",
        ],
      },
      {
        heading: "8. Ending your account",
        paragraphs: [
          "You can delete your account at any time (see Delete your account).",
          "We may look into, limit, pause or close an account that breaks these terms, puts other people at risk or where the law requires it. Where it's lawful and practical, we'll tell you why.",
          "We never close an account just because the profile is incomplete.",
          "When an account is deleted, we remove or anonymise the live profile, and keep only the records the Privacy Policy describes.",
        ],
      },
      {
        heading: "9. Limitation of liability",
        paragraphs: [
          "Nothing in these terms limits or excludes our liability for death or personal injury caused by our negligence, for fraud or fraudulent misrepresentation, or for anything else that can't be limited or excluded by law.",
          "If you're a consumer, nothing in these terms affects your legal rights as a consumer.",
          "Global Sponsor Hub can't promise that you'll get a visa, a job, a placement or work from a request, or that the service will always be available or free from errors. We work to keep the information on Global Sponsor Hub accurate and up to date, but we can't guarantee it.",
          "Employers, agencies, specialists and other users are responsible for what they post and do. Global Sponsor Hub isn't responsible for their roles, decisions, advice or services, or for other websites linked from Global Sponsor Hub.",
          "We aren't liable for any loss that wasn't reasonably foreseeable when you started using Global Sponsor Hub, or for indirect or consequential loss. If you use Global Sponsor Hub for business, we also aren't liable for loss of profit, revenue, business, contracts, goodwill, opportunity or data.",
          "Subject to the first two points, our total liability to you for all claims connected with Global Sponsor Hub in any 12 months is limited to the greater of the fees you paid us in the 12 months before the claim, or £100.",
        ],
      },
      {
        heading: "10. Affiliate referrals",
        paragraphs: [
          "If a job seeker joins through an approved affiliate link, Global Sponsor Hub may pay that affiliate 25 pence once the profile is at least 50% complete, a CV is stored, and the job seeker chooses to be found by employers or agencies. The affiliate never gets the profile, the CV or contact details. The Affiliate Programme Terms cover eligibility, the £100 monthly cap, reversals and payment.",
        ],
      },
      {
        heading: "11. Law and contact",
        paragraphs: [
          "These terms are governed by the law of England and Wales. If you're a consumer, you keep any rights and court options the law of the UK nation you live in gives you. We may update these terms; if a change matters, we'll show a new date here and tell account holders before it applies. Questions: support@globalsponsorhub.com.",
        ],
      },
      {
        heading: "Tree planting with Treeapp",
        paragraphs: [
          "Global Sponsor Hub funds tree planting with Treeapp.",
        ],
      },
    ],
  },
  "cookie-policy": {
    title: "Cookie Policy",
    subtitle: "Last updated: 30 October 2026",
    sections: [
      {
        heading: "1. What cookies are",
        paragraphs: [
          "This page explains the cookies and similar tools Global Sponsor Hub uses, what each one is for and how you choose.",
          "Cookies are small files a website saves in your browser. Some sites also use \"local storage\", which works in a similar way. In this policy, \"cookies\" means both.",
        ],
      },
      {
        heading: "2. Your choice",
        paragraphs: [
          "When you first visit, the banner offers three buttons: Choose cookies, Essential only and Accept all.",
          "Essential only: we only use the cookies the site needs to work. Accept all: we also use the optional tools in the table below, for analytics, error reports, heatmaps and session recordings, and advertising measurement. Choose cookies: you pick which optional groups to allow. The groups are Essential, always on, Analytics & diagnostics, and Marketing.",
          "Until you choose, no optional tools load. Signing in doesn't count as a choice. You can change your mind at any time with Cookie settings at the bottom of every page. If you switch to Essential only, the page reloads so the optional tools stop. Data already sent to a provider can't be called back, but you can ask that provider to delete it.",
        ],
      },
      {
        heading: "3. The cookies and tools we use",
        paragraphs: [
          "Essential cookies are always on. Optional tools load only with Accept all, or if you switch that group on in Choose cookies.",
          "Providers' own policies explain how they use the data: Google (policies.google.com), LinkedIn (linkedin.com/legal/cookie-policy), Microsoft (privacy.microsoft.com) and PostHog (posthog.com/privacy).",
        ],
        bullets: [
          "Tool: Your cookie choice. Cookie or storage name: gsh-cookie-consent (local storage). Set by: Global Sponsor Hub. What it's for: Remembers what you chose in the banner. How long: Until you change it or clear your browser. When it's used: Once you choose.",
          "Tool: Signed-in details. Cookie or storage name: user. Set by: Global Sponsor Hub. What it's for: Keeps you signed in and remembers your account type. How long: 30 days. When it's used: When you sign in.",
          "Tool: Sign-in session. Cookie or storage name: a secure sign-in cookie. Set by: Global Sponsor Hub. What it's for: Keeps your sign-in secure. How long: Until you sign out. When it's used: When you sign in.",
          "Tool: Site language. Cookie or storage name: GSH_LOCALE. Set by: Global Sponsor Hub. What it's for: Remembers the language you picked. How long: 1 year. When it's used: Only if you pick a language.",
          "Tool: PostHog. Cookie or storage name: ph_phc_..._posthog and __ph_opt_in_out_phc_... (local storage), plus session keys ending _window_id and _primary_window_exists (session storage). Set by: PostHog, hosted in the EU. What it's for: Analytics, surveys, error reports and page speed, so we can see what works and fix what doesn't. How long: Local storage until you clear it; session keys until you close the tab. When it's used: Analytics & diagnostics.",
          "Tool: Google Analytics. Cookie or storage name: _ga, _ga_FYK55LJ85N. Set by: Google. What it's for: Counts visits and how people use the site. How long: Up to 400 days. When it's used: Analytics & diagnostics.",
          "Tool: Google Tag Manager. Cookie or storage name: No cookie of its own (loads GTM-PDQD68GS). Set by: Google. What it's for: Loads the Google and LinkedIn tools in this table. How long: Not applicable. When it's used: Analytics & diagnostics or Marketing.",
          "Tool: Google Ads. Cookie or storage name: No Global Sponsor Hub cookie seen; sends data to Google's ad services (doubleclick.net, Google ad audiences). Google may set its own cookies on its own websites. Set by: Google. What it's for: Measures our adverts and builds ad audiences. How long: Set by Google's policies. When it's used: Marketing.",
          "Tool: LinkedIn Insight Tag. Cookie or storage name: bcookie, li_gc, lidc, __cf_bm (on linkedin.com). Set by: LinkedIn. What it's for: Measures our LinkedIn adverts. How long: bcookie 1 year, li_gc 180 days, lidc 1 day, __cf_bm 30 minutes. When it's used: Marketing.",
          "Tool: Microsoft Clarity. Cookie or storage name: _clck, _clsk (Microsoft may also set MUID on clarity.ms). Set by: Microsoft. What it's for: Heatmaps and session recordings that show how pages are used, so we can improve them. Clarity hides what you type in forms. How long: _clck 1 year, _clsk 1 day. When it's used: Analytics & diagnostics.",
          "Tool: Vercel Analytics. Cookie or storage name: No cookie of its own. Set by: Vercel. What it's for: Counts page visits. How long: Not applicable. When it's used: Analytics & diagnostics.",
          "Tool: Sentry. Cookie or storage name: No cookie of its own. Set by: Sentry. What it's for: Error reports. How long: Not applicable. When it's used: Analytics & diagnostics.",
          "Tool: Affiliate link. Cookie or storage name: gsh_referral_attribution and gsh_affiliate_capture_key (local storage). Set by: Global Sponsor Hub. What it's for: Remembers an affiliate link you arrived from, so the right affiliate is credited if you sign up. How long: Until you clear your browser. When it's used: Marketing.",
        ],
      },
      {
        heading: "4. Affiliate links",
        paragraphs: [
          "If you create an account after arriving through an approved affiliate link, the affiliate code is saved with your account. That's how the right affiliate is credited. It's not an advertising cookie. Before you make a cookie choice, nothing about the link is saved in your browser. The last valid affiliate link you used before signing up gets the credit, and later links don't change it. Invalid or expired codes are ignored.",
        ],
      },
      {
        heading: "5. Changes",
        paragraphs: [
          "If we change the cookies we use, we'll update this page and its date. Questions: support@globalsponsorhub.com.",
        ],
      },
    ],
  },
  "acceptable-use": {
    title: "Acceptable Use Policy",
    subtitle: "Last updated: 4 December 2026",
    sections: [
      {
        heading: "About this policy",
        paragraphs: [
          "This policy sits alongside our Job Seeker and General Terms.",
        ],
      },
      {
        heading: "1. Be honest and lawful",
        paragraphs: [
          "Don't post false or misleading roles, profiles or specialist listings, or pretend to be someone else. Follow the employment, data protection and equality laws that apply to you. Specialist listings must describe the service accurately: a general recruitment agency shouldn't list itself as a specialist unless its service really is about visa sponsorship, global remote hiring, employer of record, relocation, visas, legal, tax, payroll or another approved service for people moving or hiring abroad.",
        ],
      },
      {
        heading: "2. Respect other users",
        paragraphs: [
          "Be respectful in Community, replies, messages and applications. Harassment, hate speech, threats, scams and spam aren't allowed. Don't publish passports, visa documents, bank details, home addresses, confidential employer information or anyone else's personal data. In Community, ask about visas, moving and working abroad. Please don't post job requests, job adverts, CVs or \"please sponsor me\" messages; we remove them. In Community topics, no selling, please. Report a concern with the report button or by emailing support@globalsponsorhub.com.",
          "Specialists, employers and agencies must say who they are and any commercial interest when they post. Helpful answers are welcome; repeated selling, hidden affiliate links, collecting leads, or answers that mainly advertise a service are not.",
        ],
      },
      {
        heading: "3. No misuse of the platform",
        paragraphs: [
          "Don't scrape, overload or try to break into our systems, upload malware or get round plan limits or access controls. Don't misuse the chat assistant, for example to spam it, look for hidden instructions or create harmful content. Don't copy job seeker profiles, CVs, employer or specialist contacts or directory data to resell, bulk message, spam or use for anything unrelated to genuine hiring or moving. Employers may use job seeker search only for genuine hiring.",
        ],
      },
      {
        heading: "4. Listings and links",
        paragraphs: [
          "Every specialist listing is a full listing. All links in it must be relevant, safe and honest.",
        ],
      },
      {
        heading: "5. Not immigration or legal advice",
        paragraphs: [
          "Global Sponsor Hub is a platform that connects people. It doesn't give legal or immigration advice. Community posts share personal experience and general information; they aren't a guarantee of a visa, a job, housing or professional advice, and a \"Helpful answer\" mark isn't advice or an endorsement. Specialists and employers are responsible for what they publish and advise.",
        ],
      },
      {
        heading: "6. What happens if the rules are broken",
        paragraphs: [
          "We may remove content, limit an account (for example to read-only), or suspend or close it. See also our Privacy Policy.",
        ],
      },
    ],
  },
  "matching-explained": {
    title: "How Matching and Compatibility Work",
    subtitle: "Last updated: 20 November 2026",
    sections: [
      {
        heading: "Summary",
        paragraphs: [
          "Compatibility is a transparent rules-first aid. It organises available facts; it does not predict or decide a person's future.",
        ],
      },
      {
        heading: "1. Signals shown separately",
        paragraphs: [
          "The service compares declared job requirements and job seeker data across mobility, occupation, experience and readiness. Missing information is shown separately rather than silently treated as a negative. Results are generated per role and may change when either party updates data or an underlying fact expires.",
        ],
      },
      {
        heading: "2. What it is not",
        paragraphs: [
          "It is not immigration eligibility. It is not a probability. It is not an opaque score. It is not a guaranteed job or a recommendation to discriminate. It is not an automated hiring decision. Employers remain responsible for fair assessment and lawful right-to-work checks; job seekers should use official authorities or qualified advisers for immigration questions.",
        ],
      },
      {
        heading: "3. Provenance and responsibilities",
        paragraphs: [
          "Inputs can come from job seeker self-attestation, employer or agency declarations, sourced job records and mobility facts marked verified or self-attested. A verified fact means its stated evidence workflow was completed, not that Global Sponsor Hub guarantees an outcome. Job seekers, employers and sources must keep information accurate; the interface should expose missing or stale inputs.",
        ],
      },
    ],
  },
};
