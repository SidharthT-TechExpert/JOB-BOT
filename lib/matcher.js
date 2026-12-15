/**
 * lib/matcher.js
 * ATS scoring, experience filtering, and India-remote eligibility screening tuned for:
 * - Full Stack Developer / Software Engineer – Full Stack
 * - Node.js Developer & Backend Developer
 * - React Developer
 *
 * Target: ₹7–10 LPA (0–3 yrs / Junior / Associate / New Grad friendly).
 */

const TARGET_KEYWORDS = [
  { key: 'node', label: 'Node.js', weight: 15, pattern: /\b(node|nodejs|node\.js)\b/i },
  { key: 'react', label: 'React / Next.js', weight: 15, pattern: /\b(react|reactjs|react\.js|next\.js|nextjs|turborepo)\b/i },
  { key: 'javascript', label: 'JavaScript', weight: 12, pattern: /\b(javascript|js|es6|full[-\s]?stack)\b/i },
  { key: 'nestjs', label: 'NestJS', weight: 14, pattern: /\b(nest|nestjs|nest\.js)\b/i },
  { key: 'typescript', label: 'TypeScript', weight: 12, pattern: /\b(typescript|ts)\b/i },
  { key: 'ai_agents', label: 'AI Agents & Agentic Coding', weight: 12, pattern: /\b(ai\s+agents?|agentic(\s+coding|\s+workflows?)?|multi[-\s]?agent|mcp|model\s+context\s+protocol|llm|groq|openai|claude|langgraph|tool[-\s]?calling|ai\s+automation|copilot)\b/i },
  { key: 'mongodb', label: 'MongoDB', weight: 12, pattern: /\b(mongo|mongodb|mongoose|nosql|gridfs)\b/i },
  { key: 'sql', label: 'SQL / PostgreSQL', weight: 12, pattern: /\b(sql|postgres|postgresql|mysql|prisma)\b/i },
  { key: 'express', label: 'Express.js', weight: 9, pattern: /\b(express|expressjs|express\.js)\b/i },
  { key: 'integration', label: 'API Integrations', weight: 8, pattern: /\b(integration|integrations|webhook|webhooks|whatsapp|baileys|livekit|sdk|rest\s*api|api)\b/i },
  { key: 'ecommerce', label: 'E-Commerce & Payments', weight: 8, pattern: /\b(e[-\s]?commerce|payment|payments|checkout|refund|returns|inventory|catalog|razorpay|stripe)\b/i },
  { key: 'testing', label: 'Testing & QA', weight: 7, pattern: /\b(jest|testing|unit\s+test|integration\s+test|vitest|playwright|ci\/cd)\b/i },
  { key: 'redis', label: 'Redis', weight: 6, pattern: /\b(redis|caching)\b/i },
  { key: 'websockets', label: 'WebSockets', weight: 6, pattern: /\b(websocket|socket\.io|real-time|realtime)\b/i },
  { key: 'security', label: 'Auth & RBAC', weight: 6, pattern: /\b(jwt|rbac|auth|authentication|authorization|security|argon2)\b/i },
  { key: 'cloud', label: 'Deployment & Cloud', weight: 6, pattern: /\b(aws|cloud|gcp|cloudflare|docker|nginx|deployment|vercel|railway)\b/i }
];

const SENIOR_OR_EXPERIENCED_EXCLUSIONS = [
  /\b(senior|sr\.?|lead|principal|staff|head\s+of|director|vp|vice\s+president|chief|manager|architect|4\+?\s*years|5\+?\s*years|6\+?\s*years|7\+?\s*years|8\+?\s*years|10\+?\s*years|experienced|expérimenté)\b/i
];

const HIGH_EXPERIENCE_FIELD_REGEX = /\b(?:[4-9]|10)\+(?!\w)|\b[4-9]\s*[-–to]+\s*\d+\s*years?\b/i;

const NON_DEV_EXCLUSIONS = [
  /\b(compliance|content|writer|creative|designer|graphic|ui\s*\/\s*ux|ux\s*\/\s*ui|sales|telecaller|receptionist|telecom|nurse|hr|recruiter|marketing|bpo|voice|business\s+development|bde|business\s+analyst|qa|test\s+engineer|tester|testing|quality\s+analyst|manual\s+tester|automation\s+tester|technical\s+support|support\s+engineer|service\s+desk|help\s*desk|executive|accountant|seo|operations|support\s+associate|clerk|wordpress|shopify|devops|sre|founding\s+security)\b/i
];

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
    pattern: /\b(react\.?js\s+(developer|engineer)|react\s+(developer|engineer)|next\.?js\s+(developer|engineer)|frontend\s+(developer|engineer))\b/i,
    weight: 38
  },
  {
    category: 'AI / Agentic Systems Developer',
    pattern: /\b(ai\s+(engineer|developer|automation)|agentic\s+(engineer|developer|systems)|llm\s+(engineer|developer)|full[-\s]?stack\s+ai\s+(engineer|developer))\b/i,
    weight: 37
  },
  {
    category: 'Software Engineer',
    pattern: /\b(software\s+engineer|web\s+developer|product\s+engineer|sde|solutions?\s+engineer)\b/i,
    weight: 32
  }
];

const JUNIOR_PATTERNS = [
  /\b(junior|jr\.?|associate|entry[-\s]?level|fresher|freshers|graduate|new\s+grad|new\s+grads|trainee|early[-\s]?career|0[-\s]?2\s*years?|0[-\s]?3\s*years?|1[-\s]?3\s*years?|any\s*\(new\s+grads\s+ok\))\b/i
];

const DEV_TITLE_REGEX = /\b(engineer|developer|programmer|coder|sde|swe|node|react|next\.?js|backend|full[-\s]?stack|agentic|ai)\b/i;

/**
 * Evaluates whether a listing is realistically eligible for an India-based remote/relocation applicant.
 */
function evaluateEligibility(job) {
  const loc = (job.location || '').trim();
  const visa = (job.visa || '').trim();
  const full = `${loc} ${visa} ${job.description || ''}`;
  const warnings = [];

  if (/\bus\s+citizen\/visa\s+only\b|\bsecurity\s+clearance\b|\bmust\s+be\s+authorized\s+to\s+work\s+in\s+the\s+us\b/i.test(full)) {
    warnings.push('US work authorization / citizen only');
    return { status: 'RESTRICTED', label: '🇺🇸 US Auth Required', warnings };
  }

  if (/\b(remote\s*\(?\s*(us|usa|uk|eu|europe|canada|north\s+america)\s*\)?|100%\s+us\s+remote|must\s+be\s+based\s+in\s+the\s+us|direct-hire\s+w-?2|(us|uk|eu)\s+only)\b/i.test(loc + ' ' + (job.description || '')) && !/\b(india|worldwide|anywhere|global|apac)\b/i.test(loc + ' ' + (job.description || ''))) {
    warnings.push(`Region-restricted remote (${loc})`);
    return { status: 'RESTRICTED', label: `⚠️ Region Restricted (${loc})`, warnings };
  }

  const isIndiaOrGlobal = Boolean(job.isKerala)
    || Boolean(job.isIndiaRemote)
    || /\b(india|kochi|kerala|bengaluru|bangalore|mumbai|pune|hyderabad|chennai|delhi|noida|gurgaon|worldwide|anywhere|global|apac|open\s+to\s+india)\b/i.test(loc);

  if (isIndiaOrGlobal) {
    return { status: 'INDIA_ELIGIBLE', label: '✅ India / Remote Eligible', warnings };
  }

  // Foreign onsite or unspecified remote region (e.g., Barcelona, ES; San Francisco, US)
  if (loc) {
    warnings.push(`Listed in ${loc} — confirm India remote/contractor support before applying`);
  } else {
    warnings.push('Remote eligibility from India not explicitly confirmed');
  }
  return { status: 'CONFIRM_REMOTE', label: `⚠️ Confirm India Remote (${loc || 'Check Location'})`, warnings };
}

function scoreJob(job, profile) {
  const title = (job.title || '').toLowerCase();
  const minExp = (job.minExperience || '').toLowerCase();
  const fullText = `${job.title || ''} ${job.description || ''} ${(job.tags || []).join(' ')} ${job.location || ''} ${job.salary || ''} ${minExp}`.toLowerCase();

  for (const neg of NON_DEV_EXCLUSIONS) {
    if (neg.test(title)) return null;
  }
  for (const neg of SENIOR_OR_EXPERIENCED_EXCLUSIONS) {
    if (neg.test(title)) return null;
  }
  if (minExp && HIGH_EXPERIENCE_FIELD_REGEX.test(minExp)) {
    return null;
  }
  if (!DEV_TITLE_REGEX.test(title)) {
    return null;
  }

  const eligibility = evaluateEligibility(job);
  if (eligibility.status === 'RESTRICTED') {
    return null;
  }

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

  let isExplicitJunior = false;
  for (const jPat of JUNIOR_PATTERNS) {
    if (jPat.test(title) || jPat.test(minExp) || jPat.test(fullText)) {
      isExplicitJunior = true;
      rawScore += 20;
      break;
    }
  }

  const isYC = Boolean(job.isYC) || /y\s*combinator|hacker\s*news|yc\s*startup/i.test(fullText + ' ' + (job.source || ''));
  const isKerala = Boolean(job.isKerala) || /\b(kerala|kochi|infopark|trivandrum|technopark|calicut|kakkanad|ernakulam)\b/i.test(fullText);
  const isIndiaRemote = eligibility.status === 'INDIA_ELIGIBLE' && !isKerala;

  if (isKerala) rawScore += 30;
  else if (isIndiaRemote) rawScore += 24;
  else if (eligibility.status === 'CONFIRM_REMOTE') rawScore -= 18;

  if (isYC && eligibility.status === 'INDIA_ELIGIBLE') rawScore += 18;
  else if (isYC) rawScore += 6;

  for (const kw of TARGET_KEYWORDS) {
    if (kw.pattern.test(fullText)) {
      rawScore += kw.weight;
      matchedKeywords.push(kw.label);
    }
  }

  if (matchedKeywords.some(k => k.includes('Node')) && matchedKeywords.some(k => k.includes('React'))) {
    rawScore += 10;
  }
  if (matchedKeywords.some(k => k.includes('MongoDB')) || matchedKeywords.some(k => k.includes('SQL'))) {
    rawScore += 5;
  }

  const atsScore = Math.min(99, Math.max(45, Math.round((rawScore / 130) * 100)));

  return {
    ...job,
    atsScore,
    roleCategory: matchedCategory || 'Full Stack Developer',
    isExplicitJunior,
    isYC,
    isKerala,
    isIndiaRemote,
    eligibilityStatus: eligibility.status,
    eligibilityLabel: eligibility.label,
    eligibilityWarnings: eligibility.warnings,
    matchedKeywords: matchedKeywords.length ? matchedKeywords : ['Node.js', 'React', 'JavaScript', 'REST APIs'],
    matchReason: `${matchedCategory || 'Full Stack Developer'} | ${eligibility.label} | Matched: ${matchedKeywords.slice(0, 3).join(', ')}`
  };
}

function shortlistTopJobs(jobs, profile, limit = 10) {
  const scored = [];
  for (const job of jobs) {
    const evaluated = scoreJob(job, profile);
    if (evaluated) scored.push(evaluated);
  }

  scored.sort((a, b) => b.atsScore - a.atsScore);

  const keralaJobs = scored.filter(j => j.isKerala);
  const linkedInJobs = scored.filter(j => j.isLinkedIn && !j.isKerala);
  const indiaEligible = scored.filter(j => j.eligibilityStatus === 'INDIA_ELIGIBLE' && !j.isKerala && !j.isLinkedIn);
  const confirmRemote = scored.filter(j => j.eligibilityStatus === 'CONFIRM_REMOTE');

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

  // Balance across Kerala hubs, LinkedIn India, and verified India/Global Remote startups
  for (const j of keralaJobs) {
    if (selected.filter(x => x.isKerala).length >= 3) break;
    addJob(j);
  }
  for (const j of linkedInJobs) {
    if (selected.filter(x => x.isLinkedIn).length >= 3) break;
    addJob(j);
  }
  for (const j of indiaEligible) {
    if (selected.length >= 9) break;
    addJob(j);
  }
  for (const j of confirmRemote) {
    if (selected.length >= limit) break;
    addJob(j);
  }
  for (const j of scored) {
    if (selected.length >= limit) break;
    addJob(j);
  }

  selected.sort((a, b) => {
    if (a.eligibilityStatus !== b.eligibilityStatus) {
      return a.eligibilityStatus === 'INDIA_ELIGIBLE' ? -1 : 1;
    }
    return b.atsScore - a.atsScore;
  });

  return selected;
}

module.exports = { scoreJob, shortlistTopJobs, evaluateEligibility };
