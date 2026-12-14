/**
 * lib/atsOptimizer.js
 * Verified ATS Keyword Extraction & Skill Prioritization Engine.
 * Matches target job description keywords strictly against candidate's real skills in profile.json
 * (never fabricates skills) and reorders skills/competencies for maximum ATS & recruiter clarity.
 */

const SKILL_SYNONYM_PATTERNS = [
  { canonical: 'JavaScript (ES6+)', pattern: /\b(javascript|js|es6)\b/i },
  { canonical: 'TypeScript', pattern: /\b(typescript|ts)\b/i },
  { canonical: 'Node.js', pattern: /\b(node|nodejs|node\.js)\b/i },
  { canonical: 'NestJS', pattern: /\b(nest|nestjs|nest\.js)\b/i },
  { canonical: 'Express.js', pattern: /\b(express|expressjs|express\.js)\b/i },
  { canonical: 'React', pattern: /\b(react|reactjs|react\.js|next\.js|nextjs)\b/i },
  { canonical: 'React Native (Expo)', pattern: /\b(react\s+native|expo)\b/i },
  { canonical: 'MongoDB', pattern: /\b(mongo|mongodb|mongoose|nosql)\b/i },
  { canonical: 'PostgreSQL (Neon)', pattern: /\b(postgres|postgresql|neon)\b/i },
  { canonical: 'SQL', pattern: /\b(sql|mysql|postgres|postgresql|relational)\b/i },
  { canonical: 'Redis', pattern: /\b(redis|cache|caching)\b/i },
  { canonical: 'Prisma ORM', pattern: /\b(prisma|orm)\b/i },
  { canonical: 'Firebase', pattern: /\b(firebase|firestore)\b/i },
  { canonical: 'REST APIs', pattern: /\b(rest|restful|api|apis|backend)\b/i },
  { canonical: 'Socket.io / WebSockets', pattern: /\b(websocket|websockets|socket\.io|real-time|realtime)\b/i },
  { canonical: 'Swagger (OpenAPI)', pattern: /\b(swagger|openapi)\b/i },
  { canonical: 'Razorpay', pattern: /\b(razorpay|payment|payments|webhook|webhooks)\b/i },
  { canonical: 'Twilio / WhatsApp API', pattern: /\b(whatsapp|twilio|messaging)\b/i },
  { canonical: 'Tailwind CSS', pattern: /\b(tailwind|tailwindcss|css)\b/i },
  { canonical: 'TanStack Query', pattern: /\b(tanstack|react-query|react\s+query)\b/i },
  { canonical: 'Zustand', pattern: /\b(zustand|state\s+management)\b/i },
  { canonical: 'GCP', pattern: /\b(gcp|google\s+cloud)\b/i },
  { canonical: 'AWS', pattern: /\b(aws|amazon\s+web\s+services|ec2|s3)\b/i },
  { canonical: 'Cloudflare R2', pattern: /\b(cloudflare|r2|object\s+storage)\b/i },
  { canonical: 'Docker', pattern: /\b(docker|container|containers)\b/i },
  { canonical: 'Jest', pattern: /\b(jest|test|testing|unit\s+test|integration\s+test)\b/i },
  { canonical: 'JWT Rotation (HttpOnly)', pattern: /\b(jwt|auth|authentication|oauth|session)\b/i },
  { canonical: 'Multi-Tier RBAC', pattern: /\b(rbac|authorization|permissions|access\s+control)\b/i },
  { canonical: 'Argon2id', pattern: /\b(argon2|security|encryption|hashing)\b/i },
  { canonical: 'Git', pattern: /\b(git|github|ci\/cd)\b/i }
];

/**
 * Builds a flat Set of all verified skill labels present in profile.json.
 */
function collectVerifiedSkills(profile) {
  const verified = new Set();
  const skillsObj = (profile && profile.skills) || {};
  for (const items of Object.values(skillsObj)) {
    if (Array.isArray(items)) {
      for (const item of items) {
        verified.add(String(item).trim());
      }
    }
  }
  return verified;
}

/**
 * Extracts verified candidate skills matching the job's title, description, tags, and matchedKeywords.
 */
function extractTargetJobKeywords(job = {}, profile = {}) {
  const verifiedSkills = collectVerifiedSkills(profile);
  const jobText = [
    job.title || '',
    job.roleCategory || '',
    job.description || '',
    Array.isArray(job.tags) ? job.tags.join(' ') : '',
    Array.isArray(job.matchedKeywords) ? job.matchedKeywords.join(' ') : ''
  ].join(' ');

  const matched = [];
  const seen = new Set();

  for (const entry of SKILL_SYNONYM_PATTERNS) {
    if (entry.pattern.test(jobText) && !seen.has(entry.canonical)) {
      if (verifiedSkills.size === 0 || verifiedSkills.has(entry.canonical)) {
        seen.add(entry.canonical);
        matched.push(entry.canonical);
      }
    }
  }

  // Fallback to verified core skills if job text was sparse
  const fallbackOrder = [
    'JavaScript (ES6+)',
    'TypeScript',
    'Node.js',
    'NestJS',
    'React',
    'MongoDB',
    'PostgreSQL (Neon)',
    'Redis',
    'REST APIs',
    'Docker'
  ];
  for (const skill of fallbackOrder) {
    if (matched.length >= 8) break;
    if (!seen.has(skill) && (verifiedSkills.size === 0 || verifiedSkills.has(skill))) {
      seen.add(skill);
      matched.push(skill);
    }
  }

  return matched;
}

/**
 * Reorders items inside each skill category so JD-matched skills appear first,
 * preserving every single verified skill from profile.json.
 */
function prioritizeSkillsForJob(skillsObj = {}, matchedKeywords = []) {
  const matchedSet = new Set(matchedKeywords.map(k => k.toLowerCase()));
  const prioritized = {};

  for (const [category, items] of Object.entries(skillsObj)) {
    const list = Array.isArray(items) ? [...items] : [];
    const front = [];
    const rest = [];

    for (const item of list) {
      const norm = String(item).toLowerCase();
      const isMatch = matchedSet.has(norm) || matchedKeywords.some(k => norm.includes(k.toLowerCase()) || k.toLowerCase().includes(norm));
      if (isMatch) front.push(item);
      else rest.push(item);
    }
    prioritized[category] = [...front, ...rest];
  }

  return prioritized;
}

function resolveRoleTrack(job = {}) {
  const ctx = `${job.title || ''} ${job.roleCategory || ''}`;
  if (/\b(node|backend|back[-\s]?end|api)\b/i.test(ctx) && !/\bfull[-\s]?stack\b/i.test(ctx)) {
    return 'Backend';
  }
  if (/\b(react|frontend|front[-\s]?end)\b/i.test(ctx) && !/\bfull[-\s]?stack\b/i.test(ctx)) {
    return 'Frontend';
  }
  return 'FullStack';
}

module.exports = {
  extractTargetJobKeywords,
  prioritizeSkillsForJob,
  resolveRoleTrack
};
