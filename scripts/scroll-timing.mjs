/**
 * Scroll timing for the homepage, with no dependencies: drives an installed
 * Chrome over the DevTools protocol, scrolls from the top to How It Works one
 * step per frame, and reports how long the frames took.
 *
 *   npm run build && npx next start -p 3010
 *   node scripts/scroll-timing.mjs [url] [--cpu=4] [--shots=dir] [--size=1366x768]
 *
 * --cpu slows the processor by that factor; --shots saves a screenshot at fixed
 * points of the hero, to compare the look before and after a change.
 * CHROME overrides the browser's path.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const flag = (name, fallback) => args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? fallback;
const url = args.find((a) => !a.startsWith("--")) ?? "http://localhost:3010";
const cpu = Number(flag("cpu", 1));
const shots = flag("shots", "");
const [width, height] = flag("size", "1366x768").split("x").map(Number);

const chrome = [
    process.env.CHROME,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
].find((p) => p && existsSync(p));
if (!chrome) throw new Error("Chrome not found: set CHROME to its path.");

const profile = mkdtempSync(join(tmpdir(), "scroll-timing-"));
const browser = spawn(chrome, [
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "about:blank",
]);

try {
    const port = await new Promise((resolve, reject) => {
        let log = "";
        browser.stderr.on("data", (d) => {
            log += d;
            const m = log.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/);
            if (m) resolve(m[1]);
        });
        browser.on("exit", () => reject(new Error(`Chrome exited:\n${log}`)));
    });
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
    await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));

    let id = 0;
    const waiting = new Map();
    ws.addEventListener("message", ({ data }) => {
        const msg = JSON.parse(data);
        waiting.get(msg.id)?.(msg);
        waiting.delete(msg.id);
    });
    const send = (method, params = {}) =>
        new Promise((resolve, reject) => {
            waiting.set(++id, (msg) => (msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result)));
            ws.send(JSON.stringify({ id, method, params }));
        });
    const run = async (expression) => {
        const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
    };
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    await send("Page.navigate", { url });
    for (let waited = 0; !(await run(`!!document.querySelector("#how-it-works")`).catch(() => false)); waited += 500) {
        if (waited > 30000) throw new Error(`The homepage did not load: ${await run("location.href")}`);
        await sleep(500);
    }
    await sleep(3000);
    await send("Emulation.setCPUThrottlingRate", { rate: cpu });

    const page = await run(`({
        nodes: document.getElementsByTagName("*").length,
        rects: document.getElementsByTagName("rect").length,
        end: Math.round(document.querySelector("#how-it-works").getBoundingClientRect().top + scrollY),
    })`);

    const frames = await run(`new Promise((resolve) => {
        const times = [];
        let last = performance.now(), y = 0;
        const done = () => resolve(times.slice(1));
        const step = (t) => {
            times.push(t - last);
            last = t;
            y += 24;
            window.scrollTo({ top: y, behavior: "instant" });
            if (y < ${page.end}) requestAnimationFrame(step);
            else done();
        };
        requestAnimationFrame(step);
        setTimeout(done, 40000);
    })`);

    const sorted = [...frames].sort((a, b) => a - b);
    const at = (p) => Math.round(sorted[Math.floor(p * (sorted.length - 1))]);
    console.log(
        `${width}x${height} cpu=${cpu}x | elements ${page.nodes}, rects ${page.rects} | ` +
            `frames ${sorted.length}: median ${at(0.5)} ms, p95 ${at(0.95)} ms, worst ${at(1)} ms`,
    );

    if (shots) {
        mkdirSync(shots, { recursive: true });
        await send("Emulation.setCPUThrottlingRate", { rate: 1 });
        await run(`window.scrollTo({ top: 0, behavior: "instant" })`);
        await sleep(1000);
        for (const share of [0, 0.1, 0.2, 0.3, 0.45, 0.6, 0.8, 1]) {
            await run(`window.scrollTo({ top: ${Math.round(page.end * share)}, behavior: "instant" })`);
            await sleep(900);
            const { data } = await send("Page.captureScreenshot", { format: "png" });
            writeFileSync(join(shots, `hero-${String(share * 100).padStart(3, "0")}.png`), Buffer.from(data, "base64"));
        }
    }
    ws.close();
} finally {
    browser.kill();
    await new Promise((resolve) => setTimeout(resolve, 500));
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
