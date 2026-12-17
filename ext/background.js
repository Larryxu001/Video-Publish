const PLATFORMS = {
  youtube: { name: "YouTube", url: "https://www.youtube.com/upload", host: "studio.youtube.com" },
  x: { name: "X", url: "https://x.com/compose/post", host: "x.com" },
  douyin: { name: "抖音", url: "https://creator.douyin.com/creator-micro/content/upload", host: "creator.douyin.com" },
  channels: { name: "视频号", url: "https://channels.weixin.qq.com/platform/post/create", host: "channels.weixin.qq.com" },
  xhs: { name: "小红书", url: "https://creator.xiaohongshu.com/publish/publish?target=video", host: "creator.xiaohongshu.com" },
};

chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m.type === "start") {
    run(m, sender.tab.id);
    return;
  }
  // 平台页面要文件时，向试用页取一段再转交
  if (m.type === "chunk") {
    chrome.tabs.sendMessage(m.source, m).then(reply, () => reply(null));
    return true;
  }
  if (m.type === "step") tell(m.source, m.platform, m.text);
});

const tell = (source, platform, text) =>
  chrome.tabs.sendMessage(source, { type: "status", platform, text }).catch(() => {});

function loaded(tabId, host) {
  return new Promise((resolve, reject) => {
    const end = Date.now() + 60000;
    const timer = setInterval(async () => {
      const tab = await chrome.tabs.get(tabId).catch(() => null);
      if (tab && tab.status === "complete" && new URL(tab.url).host === host) {
        clearInterval(timer);
        resolve();
      } else if (!tab || Date.now() > end) {
        clearInterval(timer);
        reject(new Error(tab ? "页面打不开，或需要先登录" : "标签页被关掉了"));
      }
    }, 500);
  });
}

// 一个一个来，保证正在操作的标签页在最前面
async function run({ platforms, job }, source) {
  for (const key of platforms) {
    const p = PLATFORMS[key];
    if (!p) continue;
    try {
      tell(source, p.name, "打开页面…");
      const tab = await chrome.tabs.create({ url: p.url, active: true });
      await loaded(tab.id, p.host);
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["common.js", key + ".js"] });
      const result = await chrome.tabs.sendMessage(tab.id, { type: "run", job, source, platform: p.name });
      tell(source, p.name, (result.ok ? "✅ " : "❌ ") + result.text);
    } catch (err) {
      tell(source, p.name, "❌ " + err.message);
    }
  }
  tell(source, "全部", "结束");
}
