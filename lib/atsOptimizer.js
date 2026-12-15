/**
 * lib/atsOptimizer.js
 * Verified ATS Keyword Extraction, Job Domain Detection, and Dynamic Project/Skill Prioritization.
 * Matches target job description keywords strictly against candidate's real skills in profile.json
 * (never fabricates skills) and ranks real portfolio projects by domain relevance.
 */

const SKILL_SYNONYM_PATTERNS = [
  { canonical: 'JavaScript (ES6+)', pattern: /\b(javascript|js|es6)\b/i },
  { canonical: 'TypeScript', pattern: /\b(typescript|ts)\b/i },
  { canonical: 'Node.js', pattern: /\b(node|nodejs|node\.js)\b/i },
  { canonical: 'NestJS', pattern: /\b(nest|nestjs|nest\.js)\b/i },
  { canonical: 'Express.js', pattern: /\b(express|expressjs|express\.js)\b/i },
  { canonical: 'React', pattern: /\b(react|reactjs|react\.js)\b/i },
  { canonical: 'Next.js', pattern: /\b(next|nextjs|next\.js)\b/i },
  { canonical: 'React Native (Expo)', pattern: /\b(react\s+native|expo)\b/i },
  { canonical: 'PostgreSQL', pattern: /\b(postgres|postgresql|neon)\b/i },
  { canonical: 'MongoDB', pattern: /\b(mongo|mongodb|mongoose|nosql|gridfs)\b/i },
  { canonical: 'SQL', pattern: /\b(sql|mysql|postgres|postgresql|relational)\b/i },
  { canonical: 'Redis', pattern: /\b(redis|cache|caching)\b/i },
  { canonical: 'Prisma ORM', pattern: /\b(prisma|orm)\b/i },
  { canonical: 'Firebase', pattern: /\b(firebase|firestore)\b/i },
  { canonical: 'REST APIs', pattern: /\b(rest|restful|api|apis|backend)\b/i },
  { canonical: 'Socket.io', pattern: /\b(socket\.io)\b/i },
  { canonical: 'WebSockets', pattern: /\b(websocket|websockets|real-time|realtime)\b/i },
  { canonical: 'Swagger / OpenAPI', pattern: /\b(swagger|openapi)\b/i },
  { canonical: 'Razorpay', pattern: /\b(razorpay|payment|payments|checkout|refund|refunds|returns|webhook|webhooks)\b/i },
  { canonical: 'WhatsApp API', pattern: /\b(whatsapp|baileys|messaging|chatbot)\b/i },
  { canonical: 'LiveKit', pattern: /\b(livekit|webrtc|video\s+rooms?)\b/i },
  { canonical: 'Twilio', pattern: /\b(twilio|sms|messaging)\b/i },
  { canonical: 'Groq AI', pattern: /\b(groq|llama|whisper|llm|ai|agent|mcp)\b/i },
  { canonical: 'Tailwind CSS', pattern: /\b(tailwind|tailwindcss|css)\b/i },
  { canonical: 'TanStack Query', pattern: /\b(tanstack|react-query|react\s+query)\b/i },
  { canonical: 'Zustand', pattern: /\b(zustand|state\s+management)\b/i },
  { canonical: 'GCP', pattern: /\b(gcp|google\s+cloud)\b/i },
  { canonical: 'AWS', pattern: /\b(aws|amazon\s+web\s+services|ec2|s3)\b/i },
  { canonical: 'Cloudflare R2', pattern: /\b(cloudflare|r2|object\s+storage)\b/i },
  { canonical: 'Docker', pattern: /\b(docker|container|containers)\b/i },
  { canonical: 'Nginx', pattern: /\b(nginx|reverse\s+proxy)\b/i },
  { canonical: 'Jest', pattern: /\b(jest|test|testing|unit\s+test|integration\s+test)\b/i },
  { canonical: 'Vitest', pattern: /\b(vitest|testing|unit\s+test)\b/i },
  { canonical: 'JWT', pattern: /\b(jwt|auth|authentication|oauth|session)\b/i },
  { canonical: 'RBAC', pattern: /\b(rbac|authorization|permissions|access\s+control)\b/i },
  { canonical: 'Argon2id', pattern: /\b(argon2|security|encryption|hashing)\b/i },
  { canonical: 'SSRF protection', pattern: /\b(ssrf|security)\b/i },
  { canonical: 'Git', pattern: /\b(git|github|ci\/cd)\b/i }
];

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

  const fallbackOrder = [
    'JavaScript (ES6+)',
    'TypeScript',
    'Node.js',
    'NestJS',
    'React',
    'Next.js',
    'PostgreSQL',
    'MongoDB',
    'Redis',
    'REST APIs',
    'Docker',
    'Jest'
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

/**
 * Detects the target company's primary product/engineering domain to order portfolio projects.
 */
function detectJobDomain(job = {}) {
  const text = `${job.company || ''} ${job.title || ''} ${job.description || ''} ${(job.tags || []).join(' ')}`;
  if (/\b(e[-\s]?commerce|ecommerce|retail|shopping|checkout|cart|refund|refunds|return\s+(?:management|lifecycle|portal|refund)|ecommerce\s+returns?|inventory|catalog|marketplace|fintech|payment|payments|wallet|razorpay|stripe)\b/i.test(text)) {
    return 'ecommerce';
  }
  if (/\b(logistics|freight|fleet|driver|dispatch|supply\s+chain|transportation|shipping|b2b\s+ops)\b/i.test(text)) {
    return 'logistics';
  }
  if (/\b(restaurant|dining|hospitality|food|pos|kitchen|table\s+booking)\b/i.test(text)) {
    return 'hospitality';
  }
  if (/\b(music|audio|streaming|podcast|player|media\s+streaming|react\s+native|mobile\s+app)\b/i.test(text)) {
    return 'media';
  }
  if (/\b(ai|llm|voice|speech|whatsapp|chatbot|agent|agentic|multi[-\s]?agent|mcp|copilot|groq|openai|whisper|automation|livekit|video)\b/i.test(text)) {
    return 'ai';
  }
  return 'general';
}

/**
 * Ranks the candidate's real projects dynamically by domain relevance while preserving all projects.
 */
function rankProjectsForJob(projects = [], job = {}) {
  const domain = detectJobDomain(job);
  const patternsByDomain = {
    ecommerce: [/electro/i, /quickbite/i, /speak/i, /hired|buildmatrix/i, /spotify|doka/i, /attendance/i],
    logistics: [/hired|buildmatrix/i, /quickbite/i, /speak/i, /electro/i, /spotify|doka/i, /attendance/i],
    hospitality: [/quickbite/i, /speak/i, /hired|buildmatrix/i, /electro/i, /spotify|doka/i, /attendance/i],
    media: [/spotify|doka/i, /speak/i, /quickbite/i, /hired|buildmatrix/i, /electro/i, /attendance/i],
    ai: [/speak/i, /quickbite/i, /hired|buildmatrix/i, /electro/i, /spotify|doka/i, /attendance/i],
    general: [/quickbite/i, /speak/i, /hired|buildmatrix/i, /electro/i, /spotify|doka/i, /attendance/i]
  };

  const priorityPatterns = patternsByDomain[domain] || patternsByDomain.general;
  const ordered = [];
  const seen = new Set();

  for (const rx of priorityPatterns) {
    const match = projects.find(p => rx.test(p.title || '') && !seen.has(p.title));
    if (match) {
      seen.add(match.title);
      ordered.push(match);
    }
  }
  for (const p of projects) {
    if (!seen.has(p.title)) {
      seen.add(p.title);
      ordered.push(p);
    }
  }
  return ordered;
}

module.exports = {
  extractTargetJobKeywords,
  prioritizeSkillsForJob,
  resolveRoleTrack,
  detectJobDomain,
  rankProjectsForJob
};
