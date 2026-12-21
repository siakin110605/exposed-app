// Demo data for the mockup. In the real app this comes from the scan backend.
// The demo person, company and domains are fictional. Domains use the reserved
// .example TLD so they can never point to a real person or organisation.

export const demoProfile = {
  name: 'Daphne Kalogirou',
  email: 'daphne.kalogirou@example.com',
  instagram: '@daphne.k.demo',
  linkedin: 'linkedin.com/in/daphne-kalogirou-demo',
  github: 'github.com/daphne-kalogirou-demo',
}

export const sources = [
  { id: 'breaches', label: 'Data breach databases', icon: 'Database' },
  { id: 'linkedin', label: 'LinkedIn', icon: 'Briefcase' },
  { id: 'instagram', label: 'Instagram', icon: 'Camera' },
  { id: 'github', label: 'GitHub', icon: 'Code' },
  { id: 'web', label: 'Forums and public web', icon: 'Globe' },
]

// weight = how many points this finding adds to the Phishability Score
export const findings = [
  {
    id: 'breach-email',
    fixTitle: 'Change the leaked password and turn on 2FA',
    title: 'Email found in 3 data breaches',
    source: 'breaches',
    category: 'Credentials',
    severity: 'high',
    weight: 14,
    breaches: 3,
    found: 'daphne.kalogirou@example.com in PhotoShare (2021), ShopZone (2023), StudyHub (2024)',
    howUsed:
      'Attackers buy breach lists to confirm your email is real and active. Old leaked passwords are tried on your other accounts (credential stuffing).',
    fixSteps: [
      'Change the password on every account that used the leaked one, starting with your email',
      'Turn on two-factor authentication on your email (Google: Security > 2-Step Verification; Outlook: Security > Advanced security options)',
      'Use a password manager so each password is unique, and let it flag reused ones',
    ],
    effort: 15,
  },
  {
    id: 'employer-public',
    fixTitle: 'Remove your employer from your Instagram bio',
    title: 'Employer and role visible on 2 platforms',
    source: 'linkedin',
    category: 'Work',
    severity: 'high',
    weight: 12,
    found: 'Data Analyst Intern at Quillmoor Consulting (LinkedIn headline and Instagram bio)',
    howUsed:
      'Knowing where you work lets an attacker pretend to be HR, IT support or your manager. Fake HR emails are one of the most clicked phishing themes.',
    fixSteps: [
      'Instagram: Edit profile > Bio, and remove the company name',
      'LinkedIn: Settings > Visibility > Edit your public profile, and hide your current position from people outside your network',
    ],
    effort: 5,
  },
  {
    id: 'email-format',
    fixTitle: 'Flag emails from outside your company in your inbox',
    title: 'Work email format can be guessed',
    source: 'web',
    category: 'Work',
    severity: 'high',
    weight: 10,
    found: 'Quillmoor uses firstname.lastname@quillmoor.example (seen in 14 public emails)',
    howUsed:
      'With your name and employer, an attacker can guess your work email and target you directly, skipping your personal inbox filters.',
    fixSteps: [
      'In your mail app, create a rule that colours every email not sent from your company domain (Outlook: Settings > Mail > Rules; Gmail: Settings > Filters)',
      'If an "internal" email asks you to sign, pay or log in, confirm with the sender by phone or chat before clicking',
    ],
    effort: 4,
  },
  {
    id: 'phone-forum',
    fixTitle: 'Delete your phone number from the old forum post',
    title: 'Phone number on an old forum profile',
    source: 'web',
    category: 'Contact',
    severity: 'high',
    weight: 12,
    found: '+30 69•• ••• 412 on a 2019 marketplace forum post',
    howUsed:
      'A public phone number enables SMS phishing (smishing), fake courier messages and SIM swap attempts.',
    fixSteps: [
      'Search the forum for your number, then delete or edit the 2019 post (if you lost access, use the forum contact form to ask for removal)',
      'Ask your mobile carrier to add a PIN to your account, so nobody can move your number to a new SIM',
    ],
    effort: 10,
  },
  {
    id: 'routine-location',
    fixTitle: 'Remove the library tag from your posts',
    title: 'Weekly routine visible from tagged posts',
    source: 'instagram',
    category: 'Location',
    severity: 'medium',
    weight: 8,
    found: 'Location tag "University Library" on 11 public posts, mostly Tuesday and Thursday afternoons',
    howUsed:
      'Attackers time their messages for when you are busy or distracted, which makes you more likely to click without checking.',
    fixSteps: [
      'Instagram: open each post with the library tag, tap ... > Edit, and remove the location',
      'Post places after you have left them, not while you are there',
    ],
    effort: 3,
  },
  {
    id: 'manager-name',
    fixTitle: 'Edit the LinkedIn post that names your manager',
    title: 'Your manager can be identified',
    source: 'linkedin',
    category: 'Work',
    severity: 'medium',
    weight: 7,
    found: 'Post congratulating "my manager Nikos Petridis" on LinkedIn',
    howUsed:
      'An email that names your real manager feels trustworthy. This is the core of CEO fraud and fake approval requests.',
    fixSteps: [
      'LinkedIn: open the post, tap ... > Edit post, and remove the name (or ... > Delete post)',
      'Agree with your manager that urgent requests are always confirmed by phone or in person',
    ],
    effort: 5,
  },
  {
    id: 'security-answers',
    fixTitle: 'Replace guessable security answers',
    title: 'Possible security question answers',
    source: 'instagram',
    category: 'Personal',
    severity: 'medium',
    weight: 6,
    found: 'Pet name "Pixel" and birthday (14 March) in public posts',
    howUsed:
      'Many account recovery flows still ask for a pet name or birthday. These are also used in password guessing.',
    fixSteps: [
      'Replace security answers with random words saved in your password manager',
      'Instagram: archive the posts that show your pet name or birthday (... > Archive), so only you can see them',
    ],
    effort: 8,
  },
  {
    id: 'github-email',
    fixTitle: 'Hide your email in GitHub commits',
    title: 'Personal email in public commits',
    source: 'github',
    category: 'Contact',
    severity: 'low',
    weight: 3,
    found: 'daphne.kalogirou@example.com in commit metadata of 2 public repos',
    howUsed:
      'Commit emails are easy to scrape. They link your developer identity to your personal inbox.',
    fixSteps: [
      'Enable "Keep my email address private" in GitHub settings',
      'Use the GitHub noreply address for future commits',
    ],
    effort: 4,
  },
]

// Past scan scores, used for the trend chart on the dashboard
export const scoreHistory = [
  { label: 'Jun', score: 58 },
  { label: 'Jul', score: 61 },
  { label: 'Aug', score: 63 },
  { label: 'Sep', score: 67 },
  { label: 'Oct', score: 72 },
]

export const peerAverage = 49

// The simulated attack. Each highlighted part points to the finding it relies on.
export const attackEmail = {
  fromName: 'Quillmoor HR Team',
  fromAddress: 'hr@quillmoor-portal.example',
  subject: 'Daphne, your internship contract renewal needs a signature',
  paragraphs: [
    [
      { text: 'Hi ' },
      { text: 'Daphne', finding: 'breach-email' },
      { text: ',' },
    ],
    [
      { text: 'As part of the ' },
      { text: 'Data Analyst Intern', finding: 'employer-public' },
      { text: ' renewal process, ' },
      { text: 'Nikos Petridis', finding: 'manager-name' },
      { text: ' has approved your extension. We just need your e-signature on the updated contract.' },
    ],
    [
      { text: 'We know you are ' },
      { text: 'at the library on Tuesday afternoon', finding: 'routine-location' },
      { text: ', so please sign before Tuesday 12:00 to keep your payroll on schedule.' },
    ],
    [
      { text: 'For verification, we will also send a code to your mobile ending in ' },
      { text: '412', finding: 'phone-forum' },
      { text: '.' },
    ],
  ],
  link: 'Review and sign contract',
  signoff: 'Kind regards,\nHuman Resources, Quillmoor Consulting',
}

export const redFlags = [
  {
    title: 'Lookalike sender domain',
    detail: 'quillmoor-portal.example is not quillmoor.example. Always check the part after the @.',
  },
  {
    title: 'Artificial deadline',
    detail: 'A short deadline tied to your pay is designed to make you act before you think.',
  },
  {
    title: 'Too much personal detail',
    detail: 'Real HR does not mention where you spend your afternoons. Oddly specific details are a warning sign.',
  },
  {
    title: 'Code sent by SMS',
    detail: 'The attacker will ask you to read the code back. That code is your real login code.',
  },
]

export const alerts = [
  {
    id: 'a1',
    title: 'New exposure found',
    body: 'Your email appeared in the StudyHub breach.',
    time: '2h ago',
  },
]

// "Real or phishing?" quiz. The number of right answers (0 to 4) is the awareness input of the model.
export const quizQuestions = [
  {
    id: 'q1',
    fromName: 'IT Service Desk',
    fromAddress: 'it-support@quillmoor-helpdesk.example',
    subject: 'Your password expires today',
    body: 'Your Quillmoor password expires in 2 hours. To keep access to your email, confirm your current password here: quillmoor-helpdesk.example/keep-access',
    answer: 'phishing',
    explain:
      'The domain is quillmoor-helpdesk.example, not quillmoor.example, and real IT never asks for your current password.',
  },
  {
    id: 'q2',
    fromName: 'University Library',
    fromAddress: 'library@university.example',
    subject: 'Your reserved book is ready',
    body: 'The book you reserved, "Statistics for Data Analysis", is ready for pickup at the front desk until Friday. No action is needed online.',
    answer: 'real',
    explain:
      'It comes from the real library domain, matches something you did, and asks you to do nothing online.',
  },
  {
    id: 'q3',
    fromName: 'Nikos Petridis',
    fromAddress: 'nikos.petridis.office@mail.example',
    subject: 'Quick favour, are you at your desk?',
    body: 'I am in a client meeting and cannot call. I need 5 gift cards for a client today, can you buy them and send me the codes? I will pay you back tomorrow.',
    answer: 'phishing',
    explain:
      'A personal address using your manager\'s name, urgency, and a request for gift card codes: a classic CEO fraud pattern.',
  },
  {
    id: 'q4',
    fromName: 'Quillmoor Payroll',
    fromAddress: 'payroll@quillmoor.example',
    subject: 'November payslip available',
    body: 'Your November payslip is available. Open the HR portal from your usual bookmark to view it. We will never ask for your password by email.',
    answer: 'real',
    explain:
      'The sender is the real company domain, there is no link to click, and it tells you to use your own bookmark.',
  },
]
