'use strict';
/* 零依赖邮件发送（无需 npm 包）。两种方式，自动选择：
   1) Mailjet HTTP API 方式（推荐，Render 免费版可用，设置最简单）：
      - 环境变量 MAILJET_API_KEY + MAILJET_SECRET_KEY（Mailjet 后台首页/API 页直接显示）
      - 环境变量 SMTP_USER（发件 Gmail，必须在 Mailjet 后台验证过这个发件人）
   1b) BREVO_API_KEY 方式（备用）：需要 BREVO_API_KEY + SMTP_USER（Brevo 后台验证发件人）
   2) SMTP 直连方式（本地/付费主机可用；Render 免费版封了 SMTP 端口，不可用）：
      - 环境变量 SMTP_USER + SMTP_APP_PASSWORD（Gmail 应用专用密码）
   没配置时诚实返回错误，绝不假装发送成功。 */
const tls = require('tls');
const https = require('https');

const SMTP_HOST = 'smtp.gmail.com';
const SMTP_PORT = 465;

function b64(s) { return Buffer.from(String(s), 'utf8').toString('base64'); }
function b64Header(s) { return '=?UTF-8?B?' + b64(s) + '?='; }

/* 把常见的失败翻译成人能看懂的中文+英文提示 */
function humanError(msg) {
  const m = String(msg || '');
  if (/535|5\.7\.8|Username and Password not accepted|Invalid login/i.test(m))
    return 'Gmail 拒绝了登录：应用密码（SMTP_APP_PASSWORD）不对或已失效。请重新生成一个 16 位应用密码，去掉空格再填。 / Gmail rejected the login: the app password is wrong or revoked. Regenerate a 16-character app password and paste it WITHOUT spaces.';
  if (/534|5\.7\.9|Application-specific password/i.test(m))
    return 'Gmail 要求使用应用专用密码（不是 Gmail 登录密码）。 / Gmail requires an App Password (not your normal Gmail password).';
  if (/550|553|5\.1\.7|sender address/i.test(m))
    return '发件邮箱（SMTP_USER）和登录账号不一致，或地址写错了。 / The sender address (SMTP_USER) does not match the login account, or is misspelled.';
  if (/401|unauthorized|invalid.?api.?key/i.test(m))
    return '发信服务的密钥不对。请核对：MAILJET_API_KEY 和 MAILJET_SECRET_KEY 两串都要从 Mailjet 后台 API keys 页完整复制（Secret Key 很长，别只复制一半、别和 API Key 弄反）。如果核对无误仍报错，可能是 Mailjet 账号还没激活（登录后台看有没有黄色提示条/激活邮件）。详情: ' + m.slice(0, 140) + ' / The email API key is invalid. Double-check both MAILJET_API_KEY and MAILJET_SECRET_KEY copied fully from the Mailjet API keys page (not swapped, not truncated). If they are correct, your Mailjet account may not be activated yet (check for a yellow banner or activation email). detail: ' + m.slice(0, 140);
  if (/sender/i.test(m))
    return '发信服务里还没有验证这个发件邮箱。Mailjet：后台 Senders & Domains 添加并去 Gmail 点确认链接；Brevo：后台 Senders。 / Verify this sender email in the email service dashboard first (Mailjet: Senders & Domains, Brevo: Senders).';
  if (/超时|timeout/i.test(m))
    return '连接邮件服务超时。（提示：Render 免费版封锁了 SMTP 端口，请用 BREVO_API_KEY 方式发信） / Connection timed out. (Note: Render free tier blocks SMTP ports - use the BREVO_API_KEY method instead.)';
  return '邮件发送失败：' + m + ' / Email sending failed.';
}

/* ---------- 方式1a：Mailjet HTTP API（Render 免费版可用，设置最简单） ---------- */
function mailjetSend(user, toEmail, subject, textBody) {
  return new Promise((resolve, reject) => {
    const pub = (process.env.MAILJET_API_KEY || '').trim();
    const sec = (process.env.MAILJET_SECRET_KEY || '').trim();
    const payload = JSON.stringify({
      Messages: [{
        From: { Email: user, Name: 'RorLa' },
        To: [{ Email: toEmail }],
        Subject: subject,
        TextPart: textBody,
      }],
    });
    const req = https.request({
      hostname: 'api.mailjet.com',
      path: '/v3.1/send',
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'authorization': 'Basic ' + Buffer.from(pub + ':' + sec).toString('base64'),
        'content-length': Buffer.byteLength(payload),
      },
      timeout: 20000,
    }, res => {
      let buf = '';
      res.on('data', d => { buf += d; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) return resolve(true);
        reject(new Error('Mailjet API ' + res.statusCode + ': ' + String(buf).slice(0, 200)));
      });
    });
    req.on('timeout', () => req.destroy(new Error('Mailjet 连接超时(20s)')));
    req.on('error', e => reject(e));
    req.write(payload);
    req.end();
  });
}

/* ---------- 方式1b：Brevo HTTP API（备用） ---------- */
function brevoSend(user, toEmail, subject, textBody) {
  return new Promise((resolve, reject) => {
    const key = (process.env.BREVO_API_KEY || '').trim();
    const payload = JSON.stringify({
      sender: { email: user, name: 'RorLa' },
      to: [{ email: toEmail }],
      subject: subject,
      textContent: textBody,
    });
    const req = https.request({
      hostname: 'api.brevo.com',
      path: '/v3/smtp/email',
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'content-type': 'application/json',
        'api-key': key,
        'content-length': Buffer.byteLength(payload),
      },
      timeout: 20000,
    }, res => {
      let buf = '';
      res.on('data', d => { buf += d; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) return resolve(true);
        reject(new Error('Brevo API ' + res.statusCode + ': ' + String(buf).slice(0, 200)));
      });
    });
    req.on('timeout', () => req.destroy(new Error('Brevo 连接超时(20s)')));
    req.on('error', e => reject(e));
    req.write(payload);
    req.end();
  });
}

/* ---------- 方式2：Gmail SMTP 直连（本地/付费主机可用） ---------- */
function smtpDialogue(user, pass, toEmail, message) {
  return new Promise((resolve, reject) => {
    const seq = [
      { expect: /^220/, act: () => sock.write('EHLO rorla.local\r\n') },
      { expect: /^250/, act: () => sock.write('AUTH LOGIN\r\n') },
      { expect: /^334/, act: () => sock.write(b64(user) + '\r\n') },
      { expect: /^334/, act: () => sock.write(b64(pass) + '\r\n') },
      { expect: /^235/, act: () => sock.write('MAIL FROM:<' + user + '>\r\n') },
      { expect: /^250/, act: () => sock.write('RCPT TO:<' + toEmail + '>\r\n') },
      { expect: /^250/, act: () => sock.write('DATA\r\n') },
      { expect: /^354/, act: () => sock.write(message + '\r\n.\r\n') },
      { expect: /^250/, act: () => sock.write('QUIT\r\n') },
      { expect: /^221/, act: () => { finish(true, null); } },
    ];
    let i = 0;
    let buf = '';
    let finished = false;
    const sock = tls.connect({ host: SMTP_HOST, port: SMTP_PORT, servername: SMTP_HOST });
    const timer = setTimeout(() => finish(false, new Error('SMTP 连接超时(20s)')), 20000);
    function finish(ok, err) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      try { sock.destroy(); } catch (e) {}
      if (ok) resolve(true); else reject(err || new Error('SMTP 失败'));
    }
    sock.on('data', d => {
      buf += d.toString('utf8');
      let idx;
      while ((idx = buf.indexOf('\r\n')) >= 0) {
        const line = buf.slice(0, idx);
        buf = buf.slice(idx + 2);
        if (!/^\d{3} /.test(line)) continue; /* 多行回复的中间行(250-xxx)跳过 */
        const step = seq[i++];
        if (!step) continue;
        if (!step.expect.test(line)) { finish(false, new Error('SMTP 应答异常: ' + line.slice(0, 120))); return; }
        step.act();
        if (finished) return;
      }
    });
    sock.on('error', e => finish(false, e));
    sock.on('close', () => { if (!finished) finish(false, new Error('SMTP 连接被提前关闭')); });
  });
}

/* 发送密码修改验证码。返回 Promise<{ok:true}> 或 Promise<{error}>
   优先用 BREVO_API_KEY（HTTP，Render 免费版可用），否则退回 SMTP 直连。 */
function sendCode(email, code, username) {
  const user = (process.env.SMTP_USER || '').trim();
  const brevoKey = (process.env.BREVO_API_KEY || '').trim();
  const pass = (process.env.SMTP_APP_PASSWORD || '').trim();
  const subject = 'RorLa 密码修改验证码 / Verification code';
  const body = [
    '你好' + (username ? ' ' + username : '') + '，',
    '',
    '你的 RorLa 密码修改验证码是：' + code,
    '10 分钟内有效。如果不是你在操作，请忽略这封邮件，密码不会改变。',
    '',
    'Your RorLa password-change verification code: ' + code,
    'Valid for 10 minutes. If this was not you, please ignore this email - your password will not change.',
    '',
    '- RorLa',
  ].join('\r\n');
  const mjPub = (process.env.MAILJET_API_KEY || '').trim();
  const mjSec = (process.env.MAILJET_SECRET_KEY || '').trim();
  if (mjPub && mjSec) {
    if (!user) return Promise.resolve({ error: '用 Mailjet 发信还需要设 SMTP_USER（发件 Gmail，须在 Mailjet 后台验证过）。 / MAILJET keys also require SMTP_USER (the sender Gmail, verified in Mailjet).' });
    return mailjetSend(user, email, subject, body).then(() => ({ ok: true })).catch(e => ({ error: humanError(e && e.message) }));
  }
  if (!brevoKey && (!user || !pass)) {
    return Promise.resolve({ error: '邮箱验证服务还没有配置。推荐：① Mailjet 方式：设 MAILJET_API_KEY + MAILJET_SECRET_KEY + SMTP_USER（Render 免费版可用，设置最简单）；备选：② Brevo 方式：设 BREVO_API_KEY + SMTP_USER；③ Gmail SMTP 方式：设 SMTP_USER + SMTP_APP_PASSWORD（本地或付费主机）。 / Email sending is not configured. Recommended: Mailjet (MAILJET_API_KEY + MAILJET_SECRET_KEY + SMTP_USER, works on Render free tier). Alternatives: Brevo or Gmail SMTP.' });
  }
  if (brevoKey) {
    if (!user) return Promise.resolve({ error: '用 Brevo 发信还需要设 SMTP_USER（发件 Gmail，须在 Brevo 后台验证过）。 / BREVO_API_KEY also requires SMTP_USER (the sender Gmail, verified in Brevo).' });
    return brevoSend(user, email, subject, body).then(() => ({ ok: true })).catch(e => ({ error: humanError(e && e.message) }));
  }
  const message = [
    'From: RorLa <' + user + '>',
    'To: <' + email + '>',
    'Subject: ' + b64Header('RorLa 密码修改验证码'),
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    '',
    body,
  ].join('\r\n');
  return smtpDialogue(user, pass, email, message)
    .then(() => ({ ok: true }))
    .catch(e => ({ error: humanError(e && e.message) }));
}

module.exports = { sendCode };
