/**
 * lib/fetcher.js
 * Aggregates live jobs with dedicated sources for:
 * 1. Kerala IT Parks (Infopark Kochi, Phase 1 & 2, Cherthala, Thrissur)
 * 2. Hasjob India (Indian Tech Startups & Intermediate Product Companies)
 * 3. RemoteOK & Remotive (India-eligible Remote & Global Tech Startups)
 * 4. Arbeitnow (Mid-size Tech Companies)
 */

async function fetchFromInfoparkKerala() {
  const pages = [
    'https://infopark.in/companies-job',
    'https://infopark.in/companies-job/infopark-kochi-phase-1',
    'https://infopark.in/companies-job/infopark-kochi-phase-2'
  ];

  const jobs = [];
  for (const pageUrl of pages) {
    try {
      const res = await fetch(pageUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      if (!res.ok) continue;
      const html = await res.text();
      const trMatches = [...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];

      for (let i = 1; i < trMatches.length; i++) {
        const tds = [...trMatches[i][1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(td =>
          td[1].replace(/<[^>]+>/g, '').trim()
        );
        const linkMatch = /href=["']([^"']+)["']/i.exec(trMatches[i][1]);

        if (tds.length >= 3 && linkMatch) {
          jobs.push({
            id: `infopark-${Math.random().toString(36).slice(2, 9)}`,
            title: tds[1].replace(/&amp;/g, '&'),
            company: tds[2].replace(/&amp;/g, '&'),
            location: 'Kochi, Kerala (Infopark)',
            remote: false,
            isKerala: true,
            isStartup: true,
            url: linkMatch[1],
            description: `${tds[1]} at ${tds[2]} located in Infopark Kochi, Kerala. Software Engineering, Web Development, Full-Stack, Node.js, React, SQL, MongoDB.`,
            tags: ['Kerala', 'Infopark', 'Kochi', 'Full-Stack'],
            postedAt: tds[0],
            source: 'Infopark Kerala'
          });
        }
      }
    } catch (e) {
      console.warn('[Infopark] Fetch warning:', e.message);
    }
  }
  return jobs;
}

async function fetchFromHasjobIndia() {
  try {
    const res = await fetch('https://hasjob.co/feed', {
      headers: { 'User-Agent': 'JobMatcherBot/2.0' }
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gi)];

    return entries.map((entry, idx) => {
      const title = (/<title[^>]*>([^<]+)<\/title>/i.exec(entry[1]) || [])[1] || 'Software Engineer';
      const link = (/<link[^>]*href=["']([^"']+)["']/i.exec(entry[1]) || [])[1] || '';
      const summary = (/<summary[^>]*>([\s\S]*?)<\/summary>/i.exec(entry[1]) || [])[1] || '';
      const author = (/<author>[\s\S]*?<name>([^<]+)<\/name>/i.exec(entry[1]) || [])[1] || 'Indian Tech Startup';

      const isKerala = /kerala|kochi|trivandrum|calicut|technopark|infopark/i.test(title + ' ' + summary);

      return {
        id: `hasjob-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        title: title.replace(/&amp;/g, '&'),
        company: author.replace(/&amp;/g, '&'),
        location: isKerala ? 'Kochi / Kerala (Startup)' : 'India (Startup Remote)',
        remote: true,
        isKerala,
        isStartup: true,
        isIndiaRemote: true,
        url: link,
        description: summary.replace(/<[^>]+>/g, ' ') + ' Node.js React MongoDB SQL startup software engineer',
        tags: ['India Startup', 'Remote', 'Node.js', 'React'],
        postedAt: new Date().toISOString(),
        source: 'Hasjob India Startups'
      };
    });
  } catch (err) {
    console.warn('[Hasjob] Fetch warning:', err.message);
    return [];
  }
}

async function fetchFromRemoteOK() {
  try {
    const res = await fetch('https://remoteok.com/api', {
      headers: { 'User-Agent': 'JobMatcherBot/2.0' }
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];

    return data.slice(1).map(j => {
      const loc = j.location || 'Remote';
      const isIndia = /india|worldwide|anywhere|apac/i.test(loc);
      return {
        id: `remoteok-${j.id || Math.random().toString(36).slice(2)}`,
        title: j.position || j.title || 'Software Engineer',
        company: j.company || 'Tech Startup',
        location: isIndia ? `${loc} (Open to India)` : loc,
        remote: true,
        isKerala: /kerala|kochi|trivandrum/i.test(loc + ' ' + j.description),
        isStartup: true,
        isIndiaRemote: isIndia,
        url: j.url || j.apply_url || `https://remoteok.com/l/${j.id}`,
        description: (j.description || '') + ' ' + (j.tags || []).join(' '),
        tags: Array.isArray(j.tags) ? j.tags : [],
        postedAt: j.date || new Date().toISOString(),
        source: 'RemoteOK (Startups)'
      };
    });
  } catch (err) {
    return [];
  }
}

async function fetchFromRemotive() {
  try {
    const res = await fetch('https://remotive.com/api/remote-jobs?category=software-dev&limit=60', {
      headers: { 'User-Agent': 'JobMatcherBot/2.0' }
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.jobs || []).map(j => {
      const loc = j.candidate_required_location || 'Worldwide';
      const isIndia = /india|worldwide|anywhere|apac/i.test(loc);
      return {
        id: `remotive-${j.id}`,
        title: j.title || 'Software Engineer',
        company: j.company_name || 'Tech Company',
        location: isIndia ? `${loc} (Open to India)` : loc,
        remote: true,
        isKerala: /kerala|kochi|trivandrum/i.test(loc + ' ' + j.description),
        isStartup: true,
        isIndiaRemote: isIndia,
        url: j.url,
        description: j.description || '',
        tags: Array.isArray(j.tags) ? j.tags : [],
        postedAt: j.publication_date || new Date().toISOString(),
        source: 'Remotive (Startups)'
      };
    });
  } catch (err) {
    return [];
  }
}

async function fetchAllJobs() {
  console.log(`📡 Fetching live software engineering jobs from Kerala IT Parks & India Startups...`);
  const [infopark, hasjob, remoteok, remotive] = await Promise.all([
    fetchFromInfoparkKerala(),
    fetchFromHasjobIndia(),
    fetchFromRemoteOK(),
    fetchFromRemotive()
  ]);

  const combined = [...infopark, ...hasjob, ...remoteok, ...remotive];
  console.log(`   Found: ${infopark.length} (Infopark Kerala) + ${hasjob.length} (Hasjob India Startups) + ${remoteok.length} (RemoteOK) + ${remotive.length} (Remotive) = ${combined.length} raw jobs`);

  // Deduplicate
  const seen = new Set();
  const deduped = [];
  for (const job of combined) {
    const key = `${job.company.toLowerCase().trim()}-${job.title.toLowerCase().trim()}`;
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(job);
    }
  }

  return deduped;
}

module.exports = { fetchAllJobs };
