VP.listen(async (job, source, step) => {
  const { sleep, wait } = VP;
  const input = await wait(() => document.querySelector('input[type="file"]'), "视频上传入口（确认已登录）");
  await sleep(6000); // 放得太早页面收不到
  VP.putFile(input, await VP.getFile(job, source, "video"));
  step("视频已放入");

  const title = await wait(() => document.querySelector('input[placeholder*="标题"]'), "标题框", 120000);
  VP.setValue(title, job.title.slice(0, 20));
  const editor = await wait(() => document.querySelector(".ProseMirror"), "正文框");
  VP.typeInto(editor, [job.content, job.tags.map((t) => "#" + t).join(" ")].filter(Boolean).join("\n"));
  await VP.uploaded(() => document);
  // 发布、暂存按钮在封闭的 shadow DOM 里，扩展要用专门接口打开
  const root = () => {
    const host = document.querySelector("xhs-publish-btn");
    return (host && chrome.dom.openOrClosedShadowRoot(host)) || document;
  };
  await VP.clickText(root, job.auto ? ["发布"] : ["暂存离开"]);
  await sleep(5000);
  return (job.auto ? "已点“发布”" : "已点“暂存离开”") + "，请到后台确认" + (job.cover ? "（封面没有传，需要的话在草稿里手动选）" : "");
});
