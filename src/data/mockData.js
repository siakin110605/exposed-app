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
    title: 'Email found in 3 data breaches',
    source: 'breaches',
    category: 'Credentials',
    severity: 'high',
    weight: 14,
    found: 'daphne.kalogirou@example.com in PhotoShare (2021), ShopZone (2023), StudyHub (2024)',
    howUsed:
      'Attackers buy breach lists to confirm your email is real and active. Old leaked passwords are tried on your other accounts (credential stuffing).',
    fixSteps: [
      'Change the password on every account that used the leaked one',
      'Turn on two-factor authentication on your email',
      'Use a password manager so each password is unique',
    ],
    effort: 15,
  },
  {
    id: 'employer-public',
    title: 'Employer and role visible on 2 platforms',
    source: 'linkedin',
    category: 'Work',
    severity: 'high',
    weight: 12,
    found: 'Data Analyst Intern at Quillmoor Consulting (LinkedIn headline and Instagram bio)',
    howUsed:
      'Knowing where you work lets an attacker pretend to be HR, IT support or your manager. Fake HR emails are one of the most clicked phishing themes.',
    fixSteps: [
      'Remove your employer from your Instagram bio',
      'On LinkedIn, limit who can see your full profile to connections',
    ],
    effort: 5,
  },
  {
    id: 'email-format',
    title: 'Work email format can be guessed',
    source: 'web',
    category: 'Work',
    severity: 'high',
    weight: 10,
    found: 'Quillmoor uses firstname.lastname@quillmoor.example (seen in 14 public emails)',
    howUsed:
      'With your name and employer, an attacker can guess your work email and target you directly, skipping your personal inbox filters.',
    fixSteps: [
      'Ask your IT team to turn on external sender warnings',
      'Treat any unexpected internal email with links as suspicious',
    ],
    effort: 2,
  },
  {
    id: 'phone-forum',
    title: 'Phone number on an old forum profile',
    source: 'web',
    category: 'Contact',
    severity: 'high',
    weight: 12,
    found: '+30 69•• ••• 412 on a 2019 marketplace forum post',
    howUsed:
      'A public phone number enables SMS phishing (smishing), fake courier messages and SIM swap attempts.',
    fixSteps: [
      'Log in to the forum and delete or edit the old post',
      'Ask your mobile carrier to add a PIN to your account',
    ],
    effort: 10,
  },
  {
    id: 'routine-location',
    title: 'Weekly routine visible from stories',
    source: 'instagram',
    category: 'Location',
    severity: 'medium',
    weight: 8,
    found: 'Tagged at the university library most Tuesdays and Thursdays, 16:00 to 19:00',
    howUsed:
      'Attackers time their messages for when you are busy or distracted, which makes you more likely to click without checking.',
    fixSteps: [
      'Stop tagging recurring locations',
      'Share stories with Close Friends only',
    ],
    effort: 3,
  },
  {
    id: 'manager-name',
    title: 'Your manager can be identified',
    source: 'linkedin',
    category: 'Work',
    severity: 'medium',
    weight: 7,
    found: 'Post congratulating "my manager Nikos Petridis" on LinkedIn',
    howUsed:
      'An email that names your real manager feels trustworthy. This is the core of CEO fraud and fake approval requests.',
    fixSteps: [
      'Edit or archive posts that name colleagues',
      'Agree with your team on how real urgent requests are made',
    ],
    effort: 5,
  },
  {
    id: 'security-answers',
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
      'Hide your birthday from your public profile',
    ],
    effort: 8,
  },
  {
    id: 'github-email',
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
