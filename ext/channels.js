VP.listen(async (job, source, step) => {
  const { sleep, wait } = VP;
  // 视频号页面装在 wujie 的 shadow DOM 里
  const root = () => document.querySelector("wujie-app")?.shadowRoot || document;
  const q = (s) => root().querySelector(s);
  const input = await wait(() => q('input[type="file"]'), "视频上传入口（确认已登录）", 180000);
  await sleep(3000);
  VP.putFile(input, await VP.getFile(job, source, "video"));
  step("视频已放入");

  const editor = await wait(() => q('div[data-placeholder="添加描述"]'), "描述框", 180000);
  await sleep(3000);
  VP.paste(editor, [job.content || job.title, job.tags.map((t) => "#" + t).join(" ")].filter(Boolean).join("\n"));

  // 短标题要求 6-16 字，不能有逗号等标点
  const short = job.title.replace(/[，,。.!！?？、;；]/g, " ").trim().slice(0, 16);
  const title = q('input[placeholder*="短标题"], input[placeholder*="概括视频主要内容"]');
  let note = "";
  if (title && short.length >= 6) VP.setValue(title, short);
  else note = "（短标题没填：少于 6 个字或没找到输入框）";

  await VP.uploaded(root);
  if (job.cover) {
    try {
      (await wait(() => q("div.cover-preview-wrap > div"), "封面入口", 15000)).click();
      const file = await wait(() => q("div.cover-control-wrap input[type='file']"), "封面上传框", 15000);
      VP.putFile(file, await VP.getFile(job, source, "cover"));
      await sleep(3000);
      await VP.clickText(() => q("div.finder-dialog-footer") || root(), ["确认"], 15000);
      await sleep(2000);
    } catch (err) {
      note += "（封面没传上：" + err.message + "）";
    }
  }

  await VP.clickText(root, job.auto ? ["发表"] : ["保存草稿"]);
  await sleep(5000);
  return (job.auto ? "已点“发表”" : "已点“保存草稿”") + "，请到后台确认" + note;
});
