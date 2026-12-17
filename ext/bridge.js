// 装在试用页上：网页 <-> 扩展后台
const jobs = new Map();
const CHUNK = 4 * 1024 * 1024;
const say = (msg) => window.postMessage({ vpFromExt: true, ...msg }, location.origin);

window.addEventListener("message", (e) => {
  if (e.source !== window || !e.data?.vp) return;
  if (e.data.vp === "ping") return say({ type: "pong" });
  if (e.data.vp !== "publish") return;
  const { platforms, job } = e.data;
  const id = crypto.randomUUID();
  const { video, cover, ...rest } = job;
  jobs.set(id, { video, cover });
  const info = (f) => f && { name: f.name, type: f.type, size: f.size };
  chrome.runtime.sendMessage({ type: "start", platforms, job: { ...rest, id, video: info(video), cover: info(cover) } });
});

chrome.runtime.onMessage.addListener((m, _sender, reply) => {
  if (m.type === "status") return say(m);
  if (m.type !== "chunk") return;
  const file = jobs.get(m.id)?.[m.key];
  if (!file) return reply(null);
  const reader = new FileReader();
  reader.onload = () => reply(reader.result.split(",")[1] || "");
  reader.readAsDataURL(file.slice(m.index * CHUNK, (m.index + 1) * CHUNK));
  return true;
});
