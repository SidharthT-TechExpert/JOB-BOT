/**
 * lib/matcher.js
 * ATS scoring & shortlisting engine tuned for:
 * - Full Stack Developer
 * - Node.js Developer
 * - Backend Developer
 * - React Developer
 * - Software Engineer – Full Stack
 *
 * Target compensation: ₹7–10 LPA (Junior / Associate / 0–3 yrs).
 * Supports: Y Combinator Startups, Kerala IT Hubs, India Remote & Startup Feeds.
 */

const TARGET_KEYWORDS = [
  { key: 'node', label: 'Node.js', weight: 15, pattern: /\b(node|nodejs|node\.js)\b/i },
  { key: 'react', label: 'React', weight: 15, pattern: /\b(react|reactjs|react\.js|next\.js|nextjs)\b/i },
  { key: 'javascript', label: 'JavaScript', weight: 12, pattern: /\b(javascript|js|es6|full[-\s]?stack)\b/i },
  { key: 'nestjs', label: 'NestJS', weight: 14, pattern: /\b(nest|nestjs|nest\.js)\b/i },
  { key: 'typescript', label: 'TypeScript', weight: 12, pattern: /\b(typescript|ts)\b/i },
  { key: 'mongodb', label: 'MongoDB', weight: 12, pattern: /\b(mongo|mongodb|mongoose|nosql)\b/i },
  { key: 'sql', label: 'SQL / PostgreSQL', weight: 12, pattern: /\b(sql|postgres|postgresql|mysql|prisma)\b/i },
  { key: 'express', label: 'Express.js', weight: 9, pattern: /\b(express|expressjs|express\.js)\b/i },
  { key: 'integration', label: 'API Integrations', weight: 8, pattern: /\b(integration|integrations|webhook|webhooks|whatsapp|sdk|rest\s*api|api)\b/i },
  { key: 'testing', label: 'Testing & QA', weight: 7, pattern: /\b(jest|testing|unit\s+test|integration\s+test|vitest|playwright|ci\/cd)\b/i },
  { key: 'redis', label: 'Redis', weight: 6, pattern: /\b(redis|caching)\b/i },
  { key: 'websockets', label: 'WebSockets', weight: 6, pattern: /\b(websocket|socket\.io|real-time|realtime)\b/i },
  { key: 'security', label: 'Auth & RBAC', weight: 6, pattern: /\b(jwt|rbac|auth|authentication|authorization|security|argon2)\b/i },
  { key: 'cloud', label: 'Deployment & Cloud', weight: 6, pattern: /\b(aws|cloud|gcp|cloudflare|docker|deployment|vercel|railway)\b/i }
];

// STRICT EXCLUSIONS: Senior, Lead, 4+ Years, Non-Dev
const SENIOR_OR_EXPERIENCED_EXCLUSIONS = [
  /\b(senior|sr\.?|lead|principal|staff|head\s+of|director|vp|vice\s+president|chief|manager|architect|4\+?\s*years|5\+?\s*years|6\+?\s*years|7\+?\s*years|8\+?\s*years|experienced|expérimenté)\b/i
];

const NON_DEV_EXCLUSIONS = [
  /\b(compliance|content|writer|creative|designer|graphic|ui\s*\/\s*ux|ux\s*\/\s*ui|sales|telecaller|receptionist|telecom|nurse|hr|recruiter|marketing|bpo|voice|business\s+development|bde|business\s+analyst|qa|test\s+engineer|tester|testing|quality\s+analyst|manual\s+tester|automation\s+tester|technical\s+support|support\s+engineer|service\s+desk|help\s*desk|executive|accountant|seo|operations|support\s+associate|clerk|wordpress|shopify)\b/i
];

// TARGET TITLE CLUSTERS ALIGNED TO JOB STRATEGY
const TARGET_TITLE_RULES = [
  {
    category: 'Software Engineer – Full Stack',
    pattern: /\b(software\s+engineer\s*[-–—]\s*full[-\s]?stack|full[-\s]?stack\s+software\s+engineer)\b/i,
    weight: 44
  },
  {
    category: 'Full Stack Developer',
    pattern: /\b(full[-\s]?stack\s+(developer|engineer)|fullstack\s+(developer|engineer))\b/i,
    weight: 43
  },
  {
    category: 'Node.js Developer',
    pattern: /\b(node\.?js\s+(developer|engineer)|node\s+(developer|engineer))\b/i,
    weight: 41
  },
  {
    category: 'Backend Developer',
    pattern: /\b(backend\s+(developer|engineer)|back[-\s]?end\s+(developer|engineer)|api\s+(developer|engineer))\b/i,
    weight: 40
  },
  {
    category: 'React Developer',
    pattern: /\b(react\.?js\s+(developer|engineer)|react\s+(developer|engineer)|frontend\s+(developer|engineer))\b/i,
    weight: 38
  },
  {
    category: 'Software Engineer',
    pattern: /\b(software\s+engineer|web\s+developer|product\s+engineer|sde|ai\s+engineer|solutions?\s+engineer)\b/i,
    weight: 32
  }
];

const JUNIOR_PATTERNS = [
  /\b(junior|jr\.?|associate|entry[-\s]?level|fresher|freshers|graduate|new\s+grad|trainee|early[-\s]?career|0[-\s]?2\s*years?|0[-\s]?3\s*years?|1[-\s]?3\s*years?)\b/i
];

const DEV_TITLE_REGEX = /\b(engineer|developer|programmer|coder|sde|swe|node|react|backend|full[-\s]?stack)\b/i;

function scoreJob(job, profile) {
  const title = (job.title || '').toLowerCase();
  const fullText = `${job.title || ''} ${job.description || ''} ${(job.tags || []).join(' ')} ${job.location || ''} ${job.salary || ''}`.toLowerCase();

  // 1. Exclude non-dev and senior roles
  for (const neg of NON_DEV_EXCLUSIONS) {
    if (neg.test(title)) return null;
  }
  for (const neg of SENIOR_OR_EXPERIENCED_EXCLUSIONS) {
    if (neg.test(title)) return null;
  }

  // Must be an engineering / software development role
  if (!DEV_TITLE_REGEX.test(title)) {
    return null;
  }

  // 2. Match Target Title Category (Check title first, then full text)
  let matchedCategory = null;
  let titleScore = 0;

  for (const rule of TARGET_TITLE_RULES) {
    if (rule.pattern.test(title)) {
      matchedCategory = rule.category;
      titleScore = rule.weight;
      break;
    }
  }

  if (!matchedCategory) {
    for (const rule of TARGET_TITLE_RULES) {
      if (rule.pattern.test(fullText)) {
        matchedCategory = rule.category;
        titleScore = rule.weight;
        break;
      }
    }
  }

  if (!matchedCategory && !fullText.includes('engineer') && !fullText.includes('developer')) {
    return null;
  }

  let rawScore = titleScore || 25;
  const matchedKeywords = [];

  // Junior / Associate / 0-3 yrs bonus (+22)
  let isExplicitJunior = false;
  for (const jPat of JUNIOR_PATTERNS) {
    if (jPat.test(title) || jPat.test(fullText)) {
      isExplicitJunior = true;
      rawScore += 22;
      break;
    }
  }

  // Y Combinator / Startup bonus (+20)
  const isYC = Boolean(job.isYC) || /y\s*combinator|hacker\s*news|yc\s*startup/i.test(fullText + ' ' + (job.source || ''));
  if (isYC) {
    rawScore += 20;
  }

  // Kerala tech hub bonus (+28)
  const isKerala = Boolean(job.isKerala) || /kerala|kochi|infopark|trivandrum|technopark|calicut|kakkanad|ernakulam/i.test(fullText);
  if (isKerala) {
    rawScore += 28;
  }

  // India / Remote startup bonus (+20)
  const isIndiaRemote = Boolean(job.isIndiaRemote) || /india|bangalore|bengaluru|mumbai|pune|hyderabad|chennai|delhi|noida|gurgaon|hasjob/i.test(fullText);
  if (isIndiaRemote && !isKerala) {
    rawScore += 20;
  }

  // Tech stack matching
  for (const kw of TARGET_KEYWORDS) {
    if (kw.pattern.test(fullText)) {
      rawScore += kw.weight;
      matchedKeywords.push(kw.label);
    }
  }

  // Full-Stack synergy bonuses
  if (matchedKeywords.some(k => k.includes('Node')) && matchedKeywords.some(k => k.includes('React'))) {
    rawScore += 10;
  }
  if (matchedKeywords.some(k => k.includes('MongoDB')) || matchedKeywords.some(k => k.includes('SQL'))) {
    rawScore += 5;
  }

  const atsScore = Math.min(99, Math.max(50, Math.round((rawScore / 130) * 100)));

  return {
    ...job,
    atsScore,
    roleCategory: matchedCategory || 'Full Stack Developer',
    isExplicitJunior,
    isYC,
    isKerala,
    isIndiaRemote,
    matchedKeywords: matchedKeywords.length ? matchedKeywords : ['Node.js', 'React', 'JavaScript', 'REST APIs'],
    matchReason: `${matchedCategory || 'Full Stack Developer'} | ${isYC ? 'YC Startup | ' : isKerala ? 'Kerala Hub | ' : isIndiaRemote ? 'India Remote | ' : ''}Matched: ${matchedKeywords.slice(0, 3).join(', ')}`
  };
}

function shortlistTopJobs(jobs, profile, limit = 10) {
  const scored = [];
  for (const job of jobs) {
    const evaluated = scoreJob(job, profile);
    if (evaluated) {
      scored.push(evaluated);
    }
  }

  scored.sort((a, b) => b.atsScore - a.atsScore);

  const ycJobs = scored.filter(j => j.isYC);
  const keralaJobs = scored.filter(j => j.isKerala);
  const indiaRemote = scored.filter(j => (j.isIndiaRemote || (j.source || '').includes('Hasjob')) && !j.isKerala && !j.isYC);

  const selected = [];
  const seenCompanies = new Set();

  function addJob(job) {
    const norm = (job.company || '').trim().toLowerCase();
    if (!seenCompanies.has(norm) && selected.length < limit) {
      seenCompanies.add(norm);
      selected.push(job);
      return true;
    }
    return false;
  }

  // Balance across India/Kerala hubs, YC startups, and remote feeds
  for (const j of keralaJobs) {
    if (selected.filter(x => x.isKerala).length >= 3) break;
    addJob(j);
  }
  for (const j of indiaRemote) {
    if (selected.filter(x => x.isIndiaRemote && !x.isKerala && !x.isYC).length >= 4) break;
    addJob(j);
  }
  for (const j of ycJobs) {
    if (selected.filter(x => x.isYC).length >= 3) break;
    addJob(j);
  }

  // Backfill remaining slots with highest scoring roles
  for (const j of scored) {
    if (selected.length >= limit) break;
    addJob(j);
  }

  selected.sort((a, b) => b.atsScore - a.atsScore);
  return selected;
}

module.exports = { scoreJob, shortlistTopJobs };
