VP.listen(async (job, source, step) => {
  const { sleep, wait } = VP;
  // 用弹出的发帖窗口：关掉它时可以选“保存”为草稿
  const dialog = () => document.querySelector('[role="dialog"]');
  const q = (s) => dialog()?.querySelector(s);
  const box = await wait(() => q('textarea, div[contenteditable="true"]'), "发帖窗口（确认已登录）");
  await sleep(2000);
  const text = [job.title, job.content, job.tags.map((t) => "#" + t).join(" ")].filter(Boolean).join("\n");
  box.focus();
  if (box.tagName === "TEXTAREA") VP.setValue(box, text);
  else VP.typeInto(box, text);

  VP.putFile(await wait(() => q('input[type="file"]'), "视频上传入口"), await VP.getFile(job, source, "video"));
  step("文字和视频已放入");
  await VP.uploaded(() => dialog() || document);
  if (job.auto) {
    await VP.clickText(() => dialog() || document, ["发帖", "Post", "发布", "发佈"]);
    await sleep(5000);
    return "已点“发帖”，请到主页确认";
  }
  (await wait(() => q('[data-testid="app-bar-close"], [aria-label="关闭"], [aria-label="Close"]'), "关闭按钮")).click();
  await sleep(1500);
  await VP.clickText(() => document, ["保存", "Save"], 15000);
  await sleep(3000);
  return "已点“保存”，请到发帖窗口的“草稿”里确认";
});
