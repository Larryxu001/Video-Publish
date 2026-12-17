VP.listen(async (job, source, step) => {
  const { sleep, wait } = VP;
  const root = () => document;
  const input = await wait(() => document.querySelector('input[type="file"]'), "视频上传入口（确认已登录）");
  await sleep(3000);
  VP.putFile(input, await VP.getFile(job, source, "video"));
  step("视频已放入");

  const title = await wait(() => document.querySelector('input[placeholder*="作品标题"]'), "标题框", 180000);
  VP.setValue(title, job.title.slice(0, 30));
  const editor = await wait(() => document.querySelector('div.editor-kit-container[contenteditable="true"]'), "简介框");
  VP.paste(editor, job.content + " ");
  for (const tag of job.tags.slice(0, 5)) {
    await sleep(1000);
    VP.paste(editor, " #" + tag);
  }

  let note = "";
  if (job.cover) {
    try {
      (await wait(() => document.querySelector("div.content-upload-new"), "封面入口", 15000)).firstChild.firstChild.firstChild.click();
      const file = await wait(() => document.querySelector('input[type="file"].semi-upload-hidden-input'), "封面上传框", 15000);
      VP.putFile(file, await VP.getFile(job, source, "cover"));
      await sleep(3000);
      await VP.clickText(root, ["完成"], 15000);
    } catch (err) {
      note = "（封面没传上：" + err.message + "）";
    }
  }

  await VP.uploaded(root);
  await VP.clickText(root, job.auto ? ["发布"] : ["暂存离开"]);
  await sleep(5000);
  return (job.auto ? "已点“发布”" : "已点“暂存离开”") + "，请到后台确认" + note;
});
