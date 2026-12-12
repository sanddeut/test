// 최종안 스모크 테스트 + 캡처. 실행: node tests/final/smoke.mjs
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../..');
const shots = path.join(here, 'shots');
mkdirSync(shots, { recursive: true });

const PORT = 8765;
const server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: repo, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const base = `http://localhost:${PORT}/final/`;

const failures = [];
const check = (cond, msg) => { if (!cond) failures.push(msg); };

const browser = await chromium.launch();
async function open(q) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base + q);
  await page.waitForTimeout(250);
  return { page, errors };
}

try {
  // 화면 1–16 × 두 입력 방식
  for (const mode of ['voice', 'text']) {
    for (let n = 1; n <= 16; n++) {
      const { page, errors } = await open(`?s=${n}&mode=${mode}`);
      const tag = `${mode}-${n}`;
      check(errors.length === 0, `${tag}: console errors ${errors.join(' | ')}`);
      check(await page.locator('#answer').isVisible(), `${tag}: #answer hidden`);
      const shown = await page.evaluate(() => document.body.dataset.screen);
      check(shown === String(n), `${tag}: data-screen=${shown}`);
      const effMode = n === 16 ? 'voice' : mode;
      if (n !== 1) {
        const sel = n === 16 ? '#input .listen-field' : effMode === 'voice' ? '#input .talk-btn' : '#input textarea[rows="2"]';
        check(await page.locator(sel).count() === 1, `${tag}: input area for ${effMode} missing`);
      }
      const top = await page.locator('#topbar').innerText();
      check(!/AI 도우미|쓰는 중|입력하는 중|멈춰 있어요/.test(top), `${tag}: status chip still shown "${top}"`);
      check(await page.locator('#answer .sub, #answer small').count() === 0, `${tag}: subtext still shown`);
      const fits = await page.evaluate(() => { const a = document.querySelector('#answer'); return a.scrollHeight <= a.clientHeight + 1; });
      check(fits, `${tag}: #answer overflows`);
      if (n === 15) check(/AI 도우미/.test(await page.locator('#answer .ai-cursor').innerText()), `${tag}: AI cursor missing`);
      await page.screenshot({ path: path.join(shots, `${tag}.png`) });
      await page.close();
    }
  }

  // 쿠폰: 8번에서 칩을 누르면 합계가 바뀜
  {
    const { page } = await open('?s=8&mode=voice');
    const before = await page.locator('#answer').innerText();
    check(/18,000원/.test(before), 'coupon: 18,000 before');
    await page.getByRole('button', { name: '쿠폰 적용하기' }).click();
    await page.waitForTimeout(200);
    const after = await page.locator('#answer').innerText();
    check(/16,000원/.test(after), 'coupon: 16,000 after');
    await page.close();
  }
  // 키패드: 네 번 누르면 10번
  {
    const { page } = await open('?s=9&mode=voice');
    for (const d of ['1', '2', '3', '4']) await page.locator(`#answer .key[data-key="${d}"]`).click();
    await page.waitForTimeout(900);
    check(await page.evaluate(() => document.body.dataset.screen) === '10', 'keypad: not on screen 10');
    await page.close();
  }
  // 클릭 흐름: 멈추기 → 12 → 이어서 하기 → 4
  {
    const { page } = await open('?s=4&mode=voice');
    await page.getByRole('button', { name: '멈추기' }).click();
    check(await page.evaluate(() => document.body.dataset.screen) === '12', 'stop: not 12');
    await page.getByRole('button', { name: '이어서 하기' }).click();
    check(await page.evaluate(() => document.body.dataset.screen) === '4', 'resume: not 4');
    await page.close();
  }
  // 앱 화면 보기 → 15 → 대화로 돌아가기 → 6
  {
    const { page } = await open('?s=15&mode=text');
    check(await page.getByRole('button', { name: '앱 화면 보기' }).count() === 0, 'appview: text button still shown');
    await page.getByRole('button', { name: '대화로 돌아가기' }).click();
    check(await page.evaluate(() => document.body.dataset.screen) === '6', 'appview back: not 6');
    // 기기 뒤로 → 13, 방금 한 일 문구
    await page.getByRole('button', { name: '뒤로 가기' }).click();
    check(await page.evaluate(() => document.body.dataset.screen) === '13', 'back: not 13');
    check(/목적지 정하기/.test(await page.locator('body').innerText()), 'back: label missing');
    await page.getByRole('button', { name: '계속하기' }).click();
    // 이전 → 14 (지난 단계 하나), 한 번 더 이전 → 그 앞 단계, 다음 두 번 → 지금(6)
    await page.getByRole('button', { name: '이전 대화' }).click();
    check(await page.evaluate(() => document.body.dataset.screen) === '14', 'history: not 14');
    check(/서울 용산역으로 바꿨어요/.test(await page.locator('#answer').innerText()), 'history: not showing the step before 6');
    check(await page.locator('#answer .log').count() === 0, 'history: still a bubble list');
    await page.getByRole('button', { name: '이전 대화' }).click();
    check(/어느 용산역에서/.test(await page.locator('#answer').innerText()), 'history: prev did not go one step back');
    await page.getByRole('button', { name: '다음 대화' }).click();
    await page.getByRole('button', { name: '다음 대화' }).click();
    check(await page.evaluate(() => document.body.dataset.screen) === '6', 'history: next did not return to now');
    await page.close();
  }
  // 타이머 중 오버레이: 4번 재생 중 멈추고 10초 기다려도 다음 화면으로 넘어가지 않음
  {
    const { page } = await open('?s=4&mode=voice&play=1');
    await page.getByRole('button', { name: '멈추기' }).click();
    await page.waitForTimeout(7000);
    check(await page.evaluate(() => document.body.dataset.screen) === '12', 'stale timer advanced while stopped');
    await page.close();
  }
  // 자동 재생: 처음부터 끝까지 대본대로 (말로 하기는 16번을 거침)
  for (const [mode, want] of [['voice', '1 16 2 3 4 5 16 5 6 7 8 9 10 11'], ['text', '1 2 3 4 5 6 7 8 9 10 11']]) {
    const { page, errors } = await open(`?mode=${mode}&play=1`);
    const seq = []; const t0 = Date.now();
    while (Date.now() - t0 < 90000) {
      const s = await page.evaluate(() => document.body.dataset.screen);
      if (seq[seq.length - 1] !== s) seq.push(s);
      if (s === '11') break;
      await page.waitForTimeout(100);
    }
    check(seq.join(' ') === want, `autoplay ${mode}: ${seq.join(' ')}`);
    check(errors.length === 0, `autoplay ${mode}: errors ${errors.join(' | ')}`);
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
}

if (failures.length) {
  console.log('FAIL\n' + failures.join('\n'));
  process.exit(1);
}
console.log('PASS');
