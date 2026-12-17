// 各平台脚本共用的小工具
globalThis.VP = (() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function wait(find, what, timeout = 60000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const found = find();
      if (found) return found;
      await sleep(500);
    }
    throw new Error("没找到：" + what);
  }

  async function getFile(job, source, key) {
    const info = job[key];
    const parts = [];
    for (let index = 0; index * 4 * 1024 * 1024 < info.size; index++) {
      const b64 = await chrome.runtime.sendMessage({ type: "chunk", id: job.id, key, index, source });
      if (b64 == null) throw new Error("读不到文件，试用页别关");
      parts.push(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
    }
    return new File(parts, info.name, { type: info.type });
  }

  function putFile(input, file) {
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }

  // 可编辑区域：全选后整段替换
  function typeInto(el, text) {
    el.focus();
    document.execCommand("selectAll");
    document.execCommand(text ? "insertText" : "delete", false, text);
  }

  // input / textarea
  function setValue(el, value) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(proto.prototype, "value").set.call(el, value);
    el.dispatchEvent(new InputEvent("input", { bubbles: true }));
  }

  function paste(el, text) {
    el.focus();
    const data = new DataTransfer();
    data.setData("text/plain", text);
    el.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data }));
  }

  const usable = (el) => !el.disabled && el.getAttribute("aria-disabled") !== "true" && !/disabled/i.test(String(el.className));

  // 按文字点按钮；找不到时把页面上的按钮文字带回来，方便排查
  async function clickText(root, texts, timeout = 300000) {
    const all = () => [...root().querySelectorAll('button, [role="button"], [data-testid]')];
    try {
      const button = await wait(
        () => all().find((b) => texts.includes(b.textContent.trim()) && usable(b)),
        "可点的“" + texts[0] + "”按钮",
        timeout
      );
      button.click();
    } catch (err) {
      const seen = [...new Set(all().map((b) => b.textContent.trim()).filter((t) => t && t.length < 12))];
      throw new Error(err.message + "（页面上的按钮：" + seen.slice(0, 25).join("/") + "）");
    }
  }

  // 等“上传中”之类的字样消失
  async function uploaded(root) {
    await sleep(8000);
    // 只看页面上看得见的文字（textContent 会把脚本和隐藏内容也算进去）
    const visible = () => {
      const r = root();
      if (r.body) return r.body.innerText;
      return [...(r.children || [])].map((c) => c.innerText || "").join(" ") || r.innerText || "";
    };
    // 抖音有一句固定提示“如作品还在上传中……”，不能算
    await wait(() => !/上传中|正在上传|取消上传|Uploading/.test(visible().replace(/还在上传中/g, "")), "视频上传完成", 600000);
    await sleep(3000);
  }

  function listen(fill) {
    if (globalThis.vpListening) return;
    globalThis.vpListening = true;
    chrome.runtime.onMessage.addListener((m, _s, reply) => {
      if (m.type !== "run") return;
      const step = (text) => chrome.runtime.sendMessage({ type: "step", source: m.source, platform: m.platform, text });
      fill(m.job, m.source, step).then(
        (text) => reply({ ok: true, text }),
        (err) => reply({ ok: false, text: err.message })
      );
      return true;
    });
  }

  return { sleep, wait, getFile, putFile, typeInto, setValue, paste, clickText, uploaded, listen };
})();
