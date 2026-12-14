/**
 * lib/fetcher.js
 * Multi-Platform Job Aggregator with structured YC Inertia.js metadata extraction:
 * 1. Y Combinator Jobs & Startups (location, salaryRange, minExperience, visa, oneLiner)
 * 2. Hacker News / YC Who is Hiring (Latest Monthly Thread, active listings only)
 * 3. Kerala IT Parks (Infopark Kochi Phase 1 & 2, Ernakulam)
 * 4. Hasjob India (Indian Tech Startups)
 * 5. RemoteOK & Remotive (India-eligible Remote Tech Roles)
 */

const { decodeHtmlEntities, sanitizeHttpUrl } = require('./security');

async function fetchWithTimeout(url, options = {}, timeoutMs = 12000) {
  return fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs)
  });
}

function extractSalaryFromText(text) {
  if (!text) return '';
  const match = text.match(/(?:₹|INR|Rs\.?)\s*\d+(?:\.\d+)?(?:\s*[-–to]+\s*\d+(?:\.\d+)?)?\s*(?:LPA|lakhs?|k|pm|\/mo)?|(?:€|\$|£)\s*\d{2,3}(?:,\d{3})*(?:\.\d+)?k?(?:\s*[-–]\s*(?:€|\$|£)?\d{2,3}(?:,\d{3})*(?:\.\d+)?k?)?(?:\s*(?:EUR|USD|k|\/yr|year|\/month))?/i);
  return match ? match[0].trim() : '';
}

function parseInertiaPageProps(html) {
  const match = html.match(/data-page="([^"]+)"|data-page='([^']+)'/);
  if (!match) return null;
  try {
    const decoded = decodeHtmlEntities(match[1] || match[2]);
    return JSON.parse(decoded);
  } catch (_) {
    return null;
  }
}

async function fetchFromYCombinator() {
  const targetQueries = [
    'Full Stack Developer',
    'Node.js',
    'Backend Engineer',
    'React Developer',
    'Software Engineer'
  ];

  const jobs = [];
  const seen = new Set();

  for (const query of targetQueries) {
    try {
      const url = `https://www.ycombinator.com/jobs?query=${encodeURIComponent(query)}`;
      const res = await fetchWithTimeout(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!res.ok) continue;
      const html = await res.text();

      const pageData = parseInertiaPageProps(html);
      const postings = pageData && pageData.props && Array.isArray(pageData.props.jobPostings)
        ? pageData.props.jobPostings
        : [];

      if (postings.length > 0) {
        for (const p of postings) {
          const fullUrl = sanitizeHttpUrl(
            p.url && p.url.startsWith('/') ? `https://www.ycombinator.com${p.url}` : p.url,
            ''
          );
          if (!fullUrl || seen.has(fullUrl)) continue;
          seen.add(fullUrl);

          const location = decodeHtmlEntities(p.location || 'YC Startup');
          const salary = decodeHtmlEntities(p.salaryRange || '');
          const minExperience = decodeHtmlEntities(p.minExperience || '');
          const visa = decodeHtmlEntities(p.visa || '');
          const oneLiner = decodeHtmlEntities(p.companyOneLiner || '');
          const skills = Array.isArray(p.skills) ? p.skills.map(s => decodeHtmlEntities(s)) : [];
          const isRemoteText = /\bremote\b/i.test(location);
          const isIndiaExplicit = /\b(india|worldwide|anywhere|apac|global)\b/i.test(location);

          const cleanTitle = decodeHtmlEntities(p.title || 'Software Engineer');
          const cleanCompany = decodeHtmlEntities(p.companyName || 'YC Startup');

          jobs.push({
            id: `yc-${p.id || fullUrl.split('/').pop()}`,
            title: cleanTitle,
            company: cleanCompany,
            location,
            salary,
            minExperience,
            visa,
            remote: isRemoteText,
            isYC: true,
            isStartup: true,
            isIndiaRemote: isIndiaExplicit,
            url: fullUrl,
            description: `${cleanTitle} at ${cleanCompany}. ${oneLiner} Role type: ${p.roleSpecificType || p.prettyRole || 'Engineering'}. Location: ${location}. Experience: ${minExperience}. Visa: ${visa}. ${skills.join(', ')}`.trim(),
            tags: ['YC', p.roleSpecificType || 'Engineering', ...skills].filter(Boolean),
            postedAt: p.createdAt || new Date().toISOString(),
            source: 'Y Combinator'
          });
        }
        continue;
      }

      // Fallback HTML parser if Inertia payload unavailable
      const regex = /href=["'](\/companies\/([^"'/]+)\/jobs\/([^"'/]+))["'][^>]*>([\s\S]*?)<\/a>/gi;
      let m;
      while ((m = regex.exec(html)) !== null) {
        const fullUrl = sanitizeHttpUrl(`https://www.ycombinator.com${m[1]}`, '');
        if (!fullUrl || seen.has(fullUrl)) continue;
        seen.add(fullUrl);

        const companyName = decodeHtmlEntities(m[2].replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()));
        const jobTitle = decodeHtmlEntities(m[4].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
        if (!jobTitle) continue;

        jobs.push({
          id: `yc-${m[3]}`,
          title: jobTitle,
          company: companyName,
          location: 'YC Startup (Location Unspecified)',
          salary: '',
          minExperience: '',
          visa: '',
          remote: false,
          isYC: true,
          isStartup: true,
          isIndiaRemote: false,
          url: fullUrl,
          description: `${jobTitle} at ${companyName}. Y Combinator backed startup.`,
          tags: ['YC', 'Startup'],
          postedAt: new Date().toISOString(),
          source: 'Y Combinator'
        });
      }
    } catch (e) {
      console.warn('[YC] Fetch warning:', e.message);
    }
  }

  return jobs;
}

/**
 * Enriches shortlisted YC job postings with full JD, company long description,
 * and skills from the individual YC job page for deeper ATS keyword tailoring.
 */
async function enrichShortlistedJobs(jobs = []) {
  return Promise.all(jobs.map(async (job) => {
    let isYcCompanyJob = false;
    try {
      const parsed = new URL(job.url || '');
      isYcCompanyJob = parsed.hostname === 'www.ycombinator.com' && parsed.pathname.startsWith('/companies/');
    } catch (_) {
      isYcCompanyJob = false;
    }
    if (!job.isYC || !isYcCompanyJob) {
      return job;
    }
    try {
      const res = await fetchWithTimeout(job.url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, 8000);
      if (!res.ok) return job;
      const html = await res.text();
      const pageData = parseInertiaPageProps(html);
      const props = (pageData && pageData.props) || {};
      const detailJob = props.job || {};
      const company = props.company || {};

      const fullDesc = decodeHtmlEntities(
        [
          detailJob.description || '',
          company.one_liner || '',
          company.long_description || ''
        ].join(' ').replace(/<[^>]+>/g, ' ')
      ).replace(/\s+/g, ' ').trim();

      const skills = Array.isArray(detailJob.skills) && detailJob.skills.length
        ? detailJob.skills.map(s => decodeHtmlEntities(s))
        : (job.tags || []);

      return {
        ...job,
        location: decodeHtmlEntities(detailJob.location || job.location),
        salary: decodeHtmlEntities(detailJob.salaryRange || job.salary || ''),
        minExperience: decodeHtmlEntities(detailJob.minExperience || job.minExperience || ''),
        visa: decodeHtmlEntities(detailJob.visa || job.visa || ''),
        description: fullDesc ? fullDesc.slice(0, 2500) : job.description,
        tags: [...new Set([...(job.tags || []), ...skills])].filter(Boolean)
      };
    } catch (_) {
      return job;
    }
  }));
}

async function fetchFromHNWhoIsHiring() {
  try {
    const threadRes = await fetchWithTimeout('https://hn.algolia.com/api/v1/search_by_date?tags=ask_hn,story,author_whoishiring&query=Who+is+hiring&hitsPerPage=1');
    if (!threadRes.ok) return [];
    const threadData = await threadRes.json();
    const latestThread = threadData.hits?.[0];
    if (!latestThread) return [];

    const commentsRes = await fetchWithTimeout(`https://hn.algolia.com/api/v1/search_by_date?tags=comment,story_${latestThread.objectID}&hitsPerPage=300`);
    if (!commentsRes.ok) return [];
    const commentsData = await commentsRes.json();

    const jobs = [];
    const hits = commentsData.hits || [];

    for (const c of hits) {
      if (c.parent_id !== c.story_id) continue;

      const rawText = c.comment_text || '';
      const cleanText = decodeHtmlEntities(rawText.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

      const candidateRegex = /\b(seeking\s+work|seeking\s+freelance|available\s+for\s+hire|hire\s+me|open\s+to\s+work|open\s+for\s+roles|open\s+to\s+(remote|new\s+roles|opportunities)|looking\s+for\s+(a\s+)?(role|job|opportunity|opportunities|work)|i('?m| am)\s+(a|an)?\s+(software|junior|full|backend|web|engineer|developer)|my\s+name\s+is|portfolio:\s*http|resume:\s*http|curriculum\s+vitae|\bcv\b)\b/i;
      if (candidateRegex.test(cleanText)) continue;
      if (/\b(applications\s+closed|position\s+filled|no\s+longer\s+hiring)\b/i.test(cleanText)) continue;
      if (/^\s*location\s*:\s*/i.test(cleanText)) continue;

      const hiringRegex = /\b(we('re| are)\s+(hiring|looking\s+for)|join\s+our\s+team|full[-\s]?time|onsite|remote|equity|salary|\$|€|£|apply|careers|apply\s+at)\b/i;
      if (!hiringRegex.test(cleanText)) continue;

      if (!/full[-\s]?stack|node|react|backend|software\s+engineer|developer|nestjs|typescript/i.test(cleanText)) {
        continue;
      }

      const firstLine = cleanText.split(/[\n\r]/)[0] || '';
      const parts = firstLine.split('|').map(p => p.trim()).filter(Boolean);
      if (parts.length < 2) continue;

      const company = parts[0];
      if (/^location|^remote|^http|^hiring|software\s+engineer|full[-\s]?stack|developer/i.test(company) || company.length > 40 || company.length < 2) continue;

      const titleCandidate = parts.find(p => /engineer|developer|node|react|backend|full[-\s]?stack/i.test(p)) || parts[1];
      if (!titleCandidate || titleCandidate.length > 60) continue;

      const rawLocPart = parts.find(p => p.length <= 60 && /remote|india|bangalore|us|eu|london|berlin|ny|sf|hybrid|onsite/i.test(p)) || '';
      const isIndiaRemote = /\b(worldwide|anywhere|india|global|remote\s*\(global\))\b/i.test(cleanText);

      jobs.push({
        id: `hn-${c.objectID}`,
        title: titleCandidate,
        company,
        location: rawLocPart || (/remote/i.test(firstLine) ? 'Remote (Check Region)' : 'Hybrid / Onsite'),
        salary: extractSalaryFromText(cleanText),
        minExperience: '',
        visa: '',
        remote: /\bremote\b/i.test(cleanText),
        isYC: true,
        isStartup: true,
        isIndiaRemote,
        url: `https://news.ycombinator.com/item?id=${c.objectID}`,
        description: cleanText.slice(0, 900),
        tags: ['YC HN', 'Startup'],
        postedAt: c.created_at || new Date().toISOString(),
        source: 'Hacker News (YC)'
      });
    }
    return jobs;
  } catch (err) {
    console.warn('[HN Who is Hiring] Warning:', err.message);
    return [];
  }
}

async function fetchFromInfoparkKerala() {
  const pages = [
    'https://infopark.in/companies-job',
    'https://infopark.in/companies-job/infopark-kochi-phase-1',
    'https://infopark.in/companies-job/infopark-kochi-phase-2'
  ];

  const jobs = [];
  const seenUrls = new Set();

  for (const pageUrl of pages) {
    try {
      const res = await fetchWithTimeout(pageUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      if (!res.ok) continue;
      const html = await res.text();
      const cards = html.split(/<div\s+class=["']company-area\s+job-area["'][^>]*>/i).slice(1);

      for (const rawCard of cards) {
        const card = rawCard.replace(/<!--[\s\S]*?-->/g, '');
        const titleRaw = (/<p\s+class=["'][^"']*comp-name[^"']*["'][^>]*>([\s\S]*?)<\/p>/i.exec(card) || [])[1] || '';
        const companyRaw = (/<p\s+class=["'][^"']*job-comp-name[^"']*["'][^>]*>([\s\S]*?)<\/p>/i.exec(card) || [])[1] || '';
        const descRaw = (/<p\s+class=["'][^"']*job-desc-clamp[^"']*["'][^>]*>([\s\S]*?)<\/p>/i.exec(card) || [])[1] || '';
        const expMatch = (/<img[^>]+job\.svg[^>]*>\s*<span>([\s\S]*?)<\/span>/i.exec(card) || [])[1] || '';
        const linkMatch = /<a[^>]+href=["']([^"']+)["'][^>]*class=["'][^"']*job-apply[^"']*["']/i.exec(card)
          || /<a[^>]+class=["'][^"']*job-apply[^"']*["'][^>]+href=["']([^"']+)["']/i.exec(card);

        const title = decodeHtmlEntities(titleRaw.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
        const company = decodeHtmlEntities(companyRaw.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
        const description = decodeHtmlEntities(descRaw.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
        const minExperience = decodeHtmlEntities(expMatch.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
        const rawHref = linkMatch ? linkMatch[1].trim() : '';
        const resolvedUrl = sanitizeHttpUrl(
          rawHref.startsWith('/') ? `https://infopark.in${rawHref}` : rawHref,
          ''
        );

        if (!title || !company || !resolvedUrl || seenUrls.has(resolvedUrl)) continue;
        seenUrls.add(resolvedUrl);

        jobs.push({
          id: `infopark-${Buffer.from(resolvedUrl).toString('base64url').slice(-10)}`,
          title,
          company,
          location: 'Kochi, Kerala (Infopark)',
          salary: extractSalaryFromText(description),
          minExperience,
          visa: '',
          remote: /remote/i.test(card),
          isKerala: true,
          isStartup: true,
          isIndiaRemote: true,
          url: resolvedUrl,
          description: description || `${title} at ${company} in Infopark Kochi, Kerala.`,
          tags: ['Kerala', 'Infopark', 'Kochi'],
          postedAt: new Date().toISOString(),
          source: 'Infopark Kerala'
        });
      }
    } catch (e) {
      console.warn('[Infopark] Fetch warning:', e.message);
    }
  }
  return jobs;
}

async function fetchFromHasjobIndia() {
  try {
    const res = await fetchWithTimeout('https://hasjob.co/feed', {
      headers: { 'User-Agent': 'JobMatcherBot/2.1' }
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gi)];

    return entries.map((entry, idx) => {
      const titleRaw = (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(entry[1]) || [])[1] || 'Software Engineer';
      const linkRaw = (/<link[^>]*href=["']([^"']+)["']/i.exec(entry[1]) || [])[1] || '';
      const summaryRaw = (/<summary[^>]*>([\s\S]*?)<\/summary>/i.exec(entry[1]) || [])[1] || '';
      const authorRaw = (/<author>[\s\S]*?<name>([\s\S]*?)<\/name>/i.exec(entry[1]) || [])[1] || 'Indian Tech Startup';

      const title = decodeHtmlEntities(titleRaw).replace(/\s+/g, ' ').trim();
      const company = decodeHtmlEntities(authorRaw).replace(/\s+/g, ' ').trim();
      const description = decodeHtmlEntities(summaryRaw.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
      const url = sanitizeHttpUrl(linkRaw, '');
      const isKerala = /kerala|kochi|trivandrum|calicut|technopark|infopark/i.test(title + ' ' + description);

      return {
        id: `hasjob-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        company,
        location: isKerala ? 'Kochi / Kerala (Startup)' : 'India (Startup Remote)',
        salary: extractSalaryFromText(description),
        minExperience: '',
        visa: '',
        remote: true,
        isKerala,
        isStartup: true,
        isIndiaRemote: true,
        url,
        description,
        tags: ['India Startup', 'Remote'],
        postedAt: new Date().toISOString(),
        source: 'Hasjob India Startups'
      };
    }).filter(j => Boolean(j.url));
  } catch (err) {
    console.warn('[Hasjob] Fetch warning:', err.message);
    return [];
  }
}

async function fetchFromRemoteOK() {
  try {
    const res = await fetchWithTimeout('https://remoteok.com/api', {
      headers: { 'User-Agent': 'JobMatcherBot/2.1' }
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];

    return data.slice(1).map(j => {
      const loc = decodeHtmlEntities(j.location || 'Remote');
      const isIndia = /\b(india|worldwide|anywhere|apac|global)\b/i.test(loc);
      const url = sanitizeHttpUrl(j.url || j.apply_url || (j.id ? `https://remoteok.com/l/${j.id}` : ''), '');
      const salary = (j.salary_min && j.salary_max)
        ? `$${Math.round(j.salary_min / 1000)}k–$${Math.round(j.salary_max / 1000)}k`
        : '';
      return {
        id: `remoteok-${j.id || Math.random().toString(36).slice(2)}`,
        title: decodeHtmlEntities(j.position || j.title || 'Software Engineer'),
        company: decodeHtmlEntities(j.company || 'Tech Startup'),
        location: isIndia ? `${loc} (Open to India)` : loc,
        salary,
        minExperience: '',
        visa: '',
        remote: true,
        isKerala: /kerala|kochi|trivandrum/i.test(loc + ' ' + (j.description || '')),
        isStartup: true,
        isIndiaRemote: isIndia,
        url,
        description: decodeHtmlEntities((j.description || '').replace(/<[^>]+>/g, ' ')) + ' ' + (j.tags || []).join(' '),
        tags: Array.isArray(j.tags) ? j.tags : [],
        postedAt: j.date || new Date().toISOString(),
        source: 'RemoteOK'
      };
    }).filter(j => Boolean(j.url));
  } catch (err) {
    return [];
  }
}

async function fetchFromRemotive() {
  try {
    const res = await fetchWithTimeout('https://remotive.com/api/remote-jobs?category=software-dev&limit=60', {
      headers: { 'User-Agent': 'JobMatcherBot/2.1' }
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.jobs || []).map(j => {
      const loc = decodeHtmlEntities(j.candidate_required_location || 'Worldwide');
      const isIndia = /\b(india|worldwide|anywhere|apac|global)\b/i.test(loc);
      const url = sanitizeHttpUrl(j.url, '');
      return {
        id: `remotive-${j.id}`,
        title: decodeHtmlEntities(j.title || 'Software Engineer'),
        company: decodeHtmlEntities(j.company_name || 'Tech Company'),
        location: isIndia ? `${loc} (Open to India)` : loc,
        salary: decodeHtmlEntities(j.salary || ''),
        minExperience: '',
        visa: '',
        remote: true,
        isKerala: /kerala|kochi|trivandrum/i.test(loc + ' ' + (j.description || '')),
        isStartup: true,
        isIndiaRemote: isIndia,
        url,
        description: decodeHtmlEntities((j.description || '').replace(/<[^>]+>/g, ' ')),
        tags: Array.isArray(j.tags) ? j.tags : [],
        postedAt: j.publication_date || new Date().toISOString(),
        source: 'Remotive'
      };
    }).filter(j => Boolean(j.url));
  } catch (err) {
    return [];
  }
}

async function fetchAllJobs() {
  console.log('📡 Fetching live jobs across Y Combinator, Infopark Kerala, Hasjob & Remote Feeds...');
  const [ycJobs, hnJobs, infopark, hasjob, remoteok, remotive] = await Promise.all([
    fetchFromYCombinator(),
    fetchFromHNWhoIsHiring(),
    fetchFromInfoparkKerala(),
    fetchFromHasjobIndia(),
    fetchFromRemoteOK(),
    fetchFromRemotive()
  ]);

  const combined = [...ycJobs, ...hnJobs, ...infopark, ...hasjob, ...remoteok, ...remotive];
  console.log(`   Found: ${ycJobs.length} (Y Combinator) + ${hnJobs.length} (HN Who is Hiring) + ${infopark.length} (Infopark Kerala) + ${hasjob.length} (Hasjob Startups) + ${remoteok.length} (RemoteOK) + ${remotive.length} (Remotive) = ${combined.length} raw jobs`);

  const seen = new Set();
  const deduped = [];
  for (const job of combined) {
    const key = `${(job.company || '').toLowerCase().trim()}-${(job.title || '').toLowerCase().trim()}`;
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(job);
    }
  }

  return deduped;
}

module.exports = {
  fetchAllJobs,
  fetchFromInfoparkKerala,
  fetchFromYCombinator,
  enrichShortlistedJobs
};
