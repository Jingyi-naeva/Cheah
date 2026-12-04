'use strict';
/* 零依赖 Gmail SMTP 邮件发送（node:tls 直连，无需 npm 包）。
   需要环境变量：SMTP_USER（发件 Gmail）+ SMTP_APP_PASSWORD（Gmail 应用专用密码）。
   没配置时诚实返回错误，绝不假装发送成功。 */
const tls = require('tls');

const SMTP_HOST = 'smtp.gmail.com';
const SMTP_PORT = 465;

function b64(s) { return Buffer.from(String(s), 'utf8').toString('base64'); }
function b64Header(s) { return '=?UTF-8?B?' + b64(s) + '?='; }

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

/* 把 Gmail 的 SMTP 拒绝翻译成人能看懂的中文+英文提示 */
function humanSmtpError(msg) {
  const m = String(msg || '');
  if (/535|5\.7\.8|Username and Password not accepted|Invalid login/i.test(m))
    return 'Gmail 拒绝了登录：应用密码（SMTP_APP_PASSWORD）不对或已失效。请重新生成一个 16 位应用密码，去掉空格再填。 / Gmail rejected the login: the app password is wrong or revoked. Regenerate a 16-character app password and paste it WITHOUT spaces.';
  if (/534|5\.7\.9|Application-specific password/i.test(m))
    return 'Gmail 要求使用应用专用密码（不是 Gmail 登录密码）。 / Gmail requires an App Password (not your normal Gmail password).';
  if (/550|553|5\.1\.7|sender address/i.test(m))
    return '发件邮箱（SMTP_USER）和登录账号不一致，或地址写错了。 / The sender address (SMTP_USER) does not match the login account, or is misspelled.';
  if (/timeout|超时/i.test(m))
    return '连接 Gmail 超时。 / Connection to Gmail timed out.';
  if (/还没配置/i.test(m)) return m;
  return 'Gmail 发信失败：' + m + ' / Gmail sending failed.';
}

/* 发送密码修改验证码。返回 Promise<{ok:true}> 或 Promise<{error}> */
function sendCode(email, code, username) {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_APP_PASSWORD || '').trim();
  if (!user || !pass) {
    return Promise.resolve({ error: '邮箱验证服务还没有配置（需要 SMTP_USER 和 SMTP_APP_PASSWORD 两个环境变量）' });
  }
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
    .catch(e => ({ error: humanSmtpError(e && e.message) }));
}

module.exports = { sendCode };
