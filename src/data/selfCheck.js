// "Check yourself": 8 questions, one per exposure the models know.
// The answers replace the demo scan, so the score, the prediction, the attack and the fix plan are the user's own.
// Only yes / no answers and one number are stored. The real details (employer, phone, names) are never asked for.

import { findings as demoFindings } from './mockData.js'

export const selfQuestions = [
  {
    id: 'breach-email',
    question: 'In how many data breaches is a password you still use?',
    hint: 'Look up your email on haveibeenpwned.com, then count only the sites whose password you never changed.',
    type: 'count',
    max: 5,
  },
  {
    id: 'employer-public',
    question: 'Can a stranger see where you work?',
    hint: 'Open your LinkedIn or Instagram profile in a private browser window.',
  },
  {
    id: 'email-format',
    question: 'Can your work email be guessed, with no warning on outside emails?',
    hint: 'For example, colleagues use name.surname@company and your inbox does not mark external senders.',
    needs: 'employer-public',
  },
  {
    id: 'phone-forum',
    question: 'Is your phone number on a public page?',
    hint: 'Search for your number in quotes. Think of old ads, forums and business pages.',
  },
  {
    id: 'routine-location',
    question: 'Do your public posts show where you usually are?',
    hint: 'For example, location tags from the same gym, library or cafe every week.',
  },
  {
    id: 'manager-name',
    question: 'Do your public posts name your manager or colleagues?',
    hint: 'Posts, comments and tags on LinkedIn count too.',
  },
  {
    id: 'security-answers',
    question: 'Are your birthday, pet name or similar details in public posts?',
    hint: 'These are common answers to account recovery questions.',
  },
  {
    id: 'github-email',
    question: 'Is your personal email in public code commits?',
    hint: 'Only if you publish code, for example on GitHub. Otherwise answer No.',
  },
]

// Text for a person's own findings. Severity, category, time and "how it is used" are the same as in the demo.
const ownText = {
  'breach-email': {
    fixTitle: 'Change the leaked passwords and turn on 2FA',
  },
  'employer-public': {
    title: 'Your employer is public',
    fixTitle: 'Hide your employer from public profiles',
    found: 'Your employer is visible to people who do not know you',
    fixSteps: [
      'LinkedIn: Settings > Visibility > Edit your public profile, and hide your current position',
      'Remove the company name from your bio on other networks',
    ],
  },
  'email-format': {
    found: 'Your work email address can be guessed and outside emails carry no warning',
  },
  'phone-forum': {
    title: 'Your phone number is public',
    fixTitle: 'Remove your phone number from public pages',
    found: 'Your phone number is on a page anyone can open',
    fixSteps: [
      'Search for your number in quotes, then edit or delete each page that shows it (or ask the site to remove it)',
      'Ask your mobile carrier to add a PIN to your account, so nobody can move your number to a new SIM',
    ],
  },
  'routine-location': {
    title: 'Your routine is visible from your posts',
    fixTitle: 'Remove location tags from your posts',
    found: 'Your public posts show places you visit regularly',
    fixSteps: [
      'Edit the posts that tag a place you visit often, and remove the location',
      'Post places after you have left them, not while you are there',
    ],
  },
  'manager-name': {
    title: 'Your manager or colleagues are named',
    fixTitle: 'Edit the posts that name your manager or colleagues',
    found: 'Your public posts name people you work with',
    fixSteps: [
      'Open the posts that name them, and remove the name or delete the post',
      'Agree with your manager that urgent requests are always confirmed by phone or in person',
    ],
  },
  'security-answers': {
    found: 'Your birthday, pet name or similar details are in public posts',
    fixSteps: [
      'Replace security answers with random words saved in your password manager',
      'Hide or archive the posts that show these details',
    ],
  },
  'github-email': {
    fixTitle: 'Hide your email in code commits',
    found: 'Your personal email is in public commits',
  },
}

export function buildFindings(answers) {
  return demoFindings
    .filter((f) => answers[f.id])
    .map((f) => {
      const own = { ...f, ...ownText[f.id] }
      if (f.id !== 'breach-email') return own
      const n = answers[f.id]
      return {
        ...own,
        breaches: n,
        weight: breachPoints(n),
        title: n === 1 ? 'A leaked password is still in use' : `Leaked passwords from ${n} breaches still in use`,
        found: `You still use a password from ${n} data breach${n === 1 ? '' : 'es'}`,
      }
    })
}

// 14 points for the 3 breaches of the demo profile, 2 more or less for each breach
export function breachPoints(n) {
  return n > 0 ? 8 + 2 * n : 0
}

// The simulated attack for a person's own answers. The app does not know the real details,
// so each one is a placeholder in brackets that shows where the attacker would put it.
export function buildAttack(answers, name) {
  const has = (id) => Boolean(answers[id])
  const paragraphs = [[{ text: `Hi ${name || 'there'},` }]]

  if (has('employer-public')) {
    const p = [{ text: 'We are updating the staff records at ' }, { text: '[your employer]', finding: 'employer-public' }, { text: '.' }]
    if (has('manager-name')) p.push({ text: ' ' }, { text: '[your manager]', finding: 'manager-name' }, { text: ' asked us to collect the missing signatures.' })
    paragraphs.push(p)
  } else if (has('manager-name')) {
    paragraphs.push([{ text: '[your colleague]', finding: 'manager-name' }, { text: ' shared a document with you and is waiting for your answer.' }])
  } else {
    paragraphs.push([{ text: 'We noticed a problem with your account and need you to confirm your details.' }])
  }
  if (has('email-format')) paragraphs.push([{ text: 'This message was sent to ' }, { text: '[your work email]', finding: 'email-format' }, { text: ' as an internal notice.' }])
  if (has('breach-email')) paragraphs.push([{ text: 'Your password for ' }, { text: '[a site from the leak]', finding: 'breach-email' }, { text: ' was found online, so you have to log in again.' }])
  if (has('github-email')) paragraphs.push([{ text: 'This also affects ' }, { text: '[your public code project]', finding: 'github-email' }, { text: '.' }])
  if (has('routine-location')) paragraphs.push([{ text: 'Please finish before you go to ' }, { text: '[your usual place]', finding: 'routine-location' }, { text: ' today.' }])
  if (has('security-answers')) paragraphs.push([{ text: 'To show this is really us: your birthday is ' }, { text: '[your birthday]', finding: 'security-answers' }, { text: '.' }])
  if (has('phone-forum')) paragraphs.push([{ text: 'We will send a code to ' }, { text: '[your phone number]', finding: 'phone-forum' }, { text: '.' }])

  const work = has('employer-public')
  return {
    fromName: work ? '[your employer] HR Team' : 'Account Support',
    fromAddress: work ? 'hr@your-employer-portal.example' : 'support@account-help.example',
    subject: work ? 'Your signature is missing' : 'Action needed on your account',
    paragraphs,
    link: work ? 'Review and sign' : 'Confirm my details',
    signoff: work ? 'Kind regards,\nHuman Resources' : 'Kind regards,\nAccount Support',
  }
}

export const selfRedFlags = [
  {
    title: 'Lookalike sender domain',
    detail: 'The part after the @ looks right but is not the real domain. Always compare it with an address you trust.',
  },
  {
    title: 'Pressure to act now',
    detail: 'Missing signatures, account problems and deadlines are there to make you act before you think.',
  },
  {
    title: 'Personal details used as proof',
    detail: 'Knowing your employer, birthday or routine proves nothing. All of it can come from public pages.',
  },
  {
    title: 'A link to log in, or a code by SMS',
    detail: 'Open the site from your own bookmark instead, and never read a code back to anyone.',
  },
]
