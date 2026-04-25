const nodemailer = require('nodemailer');
module.exports.sendAlert = async (to, name, role, jobs) => {
  if (!process.env.EMAIL_USER) return;
  const t = nodemailer.createTransport({ host: process.env.EMAIL_HOST||'smtp.gmail.com', port:587, secure:false, auth:{ user:process.env.EMAIL_USER, pass:process.env.EMAIL_PASS }});
  const html = `<div style="font-family:sans-serif;max-width:600px;background:#111;color:#fff;padding:24px;border-radius:12px"><h2 style="color:#fff">⚡ SmartJob AI — New Jobs for "${role}"</h2><p>Hi ${name}, we found ${jobs.length} new matching jobs:</p>${jobs.slice(0,5).map(j=>`<div style="background:#161616;border:1px solid #2A2A2A;border-radius:8px;padding:16px;margin:8px 0"><strong>${j.title}</strong><br><span style="color:#BFBFBF">${j.company} · ${j.location}</span><br><span style="color:#4ade80">${j.salaryINRFormatted||'Salary Not Disclosed'}</span><br><a href="${j.applyUrl}" style="color:#fff">Apply →</a></div>`).join('')}</div>`;
  await t.sendMail({ from: process.env.EMAIL_FROM||'SmartJob AI <noreply@smartjob.ai>', to, subject: `🔔 ${jobs.length} New Jobs — SmartJob AI`, html });
};
