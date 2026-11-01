/**
 * lib/matcher.js
 * Specialized filter & ranker for:
 * 1. Kerala IT Hubs (Infopark Kochi, Technopark, Kerala Startups)
 * 2. India-based Tech Startups & Intermediate Product Companies (Remote from Kerala)
 * 3. Junior / Associate / Full-Stack / Backend / Web Developer priority (Excludes Seniors & non-tech)
 */

const TARGET_KEYWORDS = [
  { key: 'node', label: 'Node.js', weight: 15, pattern: /\b(node|nodejs|node\.js)\b/i },
  { key: 'react', label: 'React', weight: 14, pattern: /\b(react|reactjs|react\.js)\b/i },
  { key: 'nestjs', label: 'NestJS', weight: 14, pattern: /\b(nest|nestjs|nest\.js)\b/i },
  { key: 'sql', label: 'SQL / PostgreSQL', weight: 12, pattern: /\b(sql|postgres|postgresql|mysql)\b/i },
  { key: 'mongodb', label: 'MongoDB', weight: 12, pattern: /\b(mongo|mongodb|nosql)\b/i },
  { key: 'typescript', label: 'TypeScript', weight: 10, pattern: /\b(typescript|ts)\b/i },
  { key: 'javascript', label: 'JavaScript', weight: 8, pattern: /\b(javascript|es6|web|full[-\s]?stack)\b/i },
  { key: 'express', label: 'Express.js', weight: 7, pattern: /\b(express|expressjs|express\.js)\b/i },
  { key: 'redis', label: 'Redis', weight: 6, pattern: /\b(redis|caching)\b/i },
  { key: 'websockets', label: 'WebSockets', weight: 6, pattern: /\b(websocket|socket\.io|real-time|realtime)\b/i },
  { key: 'security', label: 'Security & Auth', weight: 6, pattern: /\b(jwt|rbac|auth|security|argon2)\b/i },
  { key: 'rest', label: 'REST APIs', weight: 5, pattern: /\b(rest|restful|api|apis)\b/i },
  { key: 'cloud', label: 'Cloud / AWS', weight: 5, pattern: /\b(aws|cloud|gcp|docker)\b/i }
];

// STRICT EXCLUSIONS: Senior, Lead, 5+ Years, Non-Tech
const SENIOR_OR_EXPERIENCED_EXCLUSIONS = [
  /\b(senior|sr\.?|lead|principal|staff|head\s+of|director|vp|vice\s+president|chief|architect|6\+?\s*years|5\+?\s*years|experienced|expérimenté)\b/i
];

const NON_DEV_EXCLUSIONS = [
  /\b(compliance|content|writer|creative|designer|graphic|sales|telecaller|receptionist|telecom|nurse|hr|recruiter|odoo\s+functional|marketing|bpo|voice)\b/i
];

// MUST be a software engineering / developer role
const DEV_TITLE_PATTERNS = [
  /\b(software\s+engineer|developer|full[-\s]?stack|backend|frontend|web\s+developer|programmer|engineer|fellow|solutions\s+engineer)\b/i
];

const JUNIOR_PATTERNS = [
  /\b(junior|jr\.?|associate|entry[-\s]?level|fresher|freshers|graduate|trainee|early[-\s]?career|intern|internship)\b/i
];

function scoreJob(job, profile) {
  const title = job.title.toLowerCase();
  const fullText = `${job.title} ${job.description} ${(job.tags || []).join(' ')} ${job.location}`.toLowerCase();

  // 1. Must be a developer/engineer role
  let isDevTitle = false;
  for (const pat of DEV_TITLE_PATTERNS) {
    if (pat.test(title)) {
      isDevTitle = true;
      break;
    }
  }
  if (!isDevTitle) return null;

  // 2. Reject non-tech titles
  for (const neg of NON_DEV_EXCLUSIONS) {
    if (neg.test(title)) return null;
  }

  // 3. Reject Senior / Lead / 5+ years
  for (const neg of SENIOR_OR_EXPERIENCED_EXCLUSIONS) {
    if (neg.test(title)) return null;
  }

  let rawScore = 30; // Base score for valid dev role
  const matchedKeywords = [];

  // Junior / Associate bonus (+25)
  let isExplicitJunior = false;
  for (const jPat of JUNIOR_PATTERNS) {
    if (jPat.test(title) || jPat.test(fullText)) {
      isExplicitJunior = true;
      rawScore += 25;
      break;
    }
  }

  // 🌴 KERALA LOCATION BONUS (+35 points!)
  const isKerala = job.isKerala || /kerala|kochi|infopark|trivandrum|technopark|calicut|kakkanad|thrissur|cherthala/i.test(fullText);
  if (isKerala) {
    rawScore += 35;
  }

  // 🇮🇳 INDIA REMOTE / STARTUP BONUS (+20 points!)
  const isIndiaRemote = job.isIndiaRemote || /india|bangalore|bengaluru|mumbai|pune|hyderabad|chennai|gurgaon|noida|delhi|hasjob/i.test(fullText);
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

  // Full-Stack stack synergy
  if (matchedKeywords.some(k => k.includes('Node')) && matchedKeywords.some(k => k.includes('React'))) {
    rawScore += 8;
  }

  let geoCategory = 'global_remote';
  if (isKerala) geoCategory = 'kerala';
  else if (isIndiaRemote) geoCategory = 'india';

  const atsScore = Math.min(99, Math.max(45, Math.round((rawScore / 115) * 100)));

  return {
    ...job,
    atsScore,
    isKerala,
    isIndiaRemote,
    geoCategory,
    isExplicitJunior,
    matchedKeywords: matchedKeywords.length ? matchedKeywords : ['Full-Stack', 'JavaScript', 'Node.js', 'React'],
    matchReason: `${isKerala ? '🌴 Kerala IT Hub Match | ' : isIndiaRemote ? '🇮🇳 India Startup Remote | ' : ''}Matched: ${matchedKeywords.slice(0, 3).join(', ')}`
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

  // Priority Sorting:
  // 1. Kerala IT Park roles first
  // 2. India-based Startup Remote roles second
  // 3. Global Remote Startups third
  scored.sort((a, b) => {
    if (a.isKerala && !b.isKerala) return -1;
    if (!a.isKerala && b.isKerala) return 1;
    if (a.isIndiaRemote && !b.isIndiaRemote) return -1;
    if (!a.isIndiaRemote && b.isIndiaRemote) return 1;
    return b.atsScore - a.atsScore;
  });

  // Limit 2 per company for diversity
  const companyCounts = {};
  const diverseTop = [];

  for (const job of scored) {
    const normCompany = (job.company || 'Unknown').trim().toLowerCase();
    companyCounts[normCompany] = (companyCounts[normCompany] || 0) + 1;
    if (companyCounts[normCompany] <= 2) {
      diverseTop.push(job);
      if (diverseTop.length >= limit) break;
    }
  }

  return diverseTop;
}

module.exports = { scoreJob, shortlistTopJobs };
