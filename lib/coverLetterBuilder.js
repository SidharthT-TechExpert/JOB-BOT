/**
 * lib/coverLetterBuilder.js
 * Generates tailored high-converting pitches for:
 * - Full Stack Developer / Software Engineer – Full Stack
 * - Node.js Developer & Backend Developer
 * - React Developer
 */

function generateColdPitch(profile, job) {
  const company = job.company || 'Hiring Team';
  const title = job.title || 'Full Stack / Node.js Developer';
  const keySkills = (job.matchedKeywords || []).slice(0, 3).join(', ') || 'JavaScript, Node.js, React, and SQL/MongoDB';

  return `Hi ${company} Hiring Team,

I came across your opening for the ${title} role at ${company} and noticed your focus on ${keySkills} — this aligns directly with my full-stack engineering work.

Here is how I have solved real-world engineering problems across production applications:
• Speak & Shine (Primary Portfolio): Engineered backend API integrations, WhatsApp automation workflows, and real-time Groq AI pipelines in Node.js, React, MongoDB, and Redis — cutting video processing server RAM by 93% with in-browser preprocessing.
• HIRED: Built a full-stack modular monolith (NestJS, PostgreSQL, React) with Argon2id + dual-mode JWT rotation, 3-tier RBAC, Cloudflare R2 presigned uploads, and Jest test coverage.
• QuickBite: Designed a multi-role NestJS + PostgreSQL/Prisma restaurant operations platform with tenant-isolated authorization, ACID transactions, and real-time WebSocket kitchen queues.

I would love to contribute to ${company}'s engineering team. You can review my live deployments and repositories here:
• Portfolio: ${profile.portfolio}
• GitHub: ${profile.github}
• LinkedIn: ${profile.linkedin}

Looking forward to connecting!

Best regards,
${profile.name}
${profile.email}`;
}

module.exports = { generateColdPitch };
