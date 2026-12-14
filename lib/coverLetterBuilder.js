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
  const keySkills = (job.matchedKeywords || []).slice(0, 3).join(', ') || 'JavaScript, Node.js, React, and PostgreSQL/MongoDB';

  return `Hi ${company} Hiring Team,

I came across your opening for the ${title} role at ${company} and noticed your focus on ${keySkills} — this aligns directly with my full-stack and backend engineering work.

Here is a snapshot of production systems I have built:
• Speak & Shine (Live: https://speak-shine.sidhartht.online): Engineered WhatsApp automation workflows, Groq AI moderation/feedback, real-time Socket.io rooms, Redis caching/rate limiting, JWT rotation with reuse detection, and Cloudflare R2 presigned uploads (Node.js, React, MongoDB, Redis).
• HireD TMS / BuildMatrix (5-Member Team Project | GitHub: https://github.com/Buildathon-HireD-Brototype-2026/BuildMatrix): Collaborated in a 5-member team building a NestJS + PostgreSQL (Neon) modular monolith powering 3 client apps (React Admin, B2B Portal, Expo Driver App) with Argon2id, dual-mode JWT rotation, and 3-tier RBAC.
• QuickBite (WIP: https://qickbite.com): Designing and building a multi-role NestJS + PostgreSQL/Prisma restaurant & KDS platform with default-deny tenant guards and Redis caching.
• Electro & Attendance Tracker (https://electro.sidhartht.online | https://attendance-trackers.vercel.app): Built 15-min Redis stock reservation + Razorpay payments on GCP, Firebase RBAC attendance tracking, plus a NestJS/MongoDB/React Native Spotify Clone with HTTP 206 byte-range audio streaming.

I would love to bring this engineering focus to ${company}. You can explore my portfolio and repositories here:
• Portfolio: ${profile.portfolio}
• GitHub: ${profile.github}
• LinkedIn: ${profile.linkedin}

Looking forward to connecting!

Best regards,
${profile.name}
${profile.email}`;
}

module.exports = { generateColdPitch };
