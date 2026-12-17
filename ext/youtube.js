VP.listen(async (job, source, step) => {
  const { sleep, wait } = VP;
  const dialog = await wait(() => document.querySelector("ytcp-uploads-dialog"), "上传框（确认已登录）");
  const q = (s) => dialog.querySelector(s);

  VP.putFile(await wait(() => q('input[type="file"]'), "视频上传入口"), await VP.getFile(job, source, "video"));
  step("视频已放入");

  const title = await wait(() => q("#title-textarea #textbox"), "标题框");
  await sleep(3000);
  const tags = job.tags.map((t) => "#" + t).join(" ");
  VP.typeInto(title, [job.title, tags].filter(Boolean).join(" ").slice(0, 100));
  VP.typeInto(await wait(() => q("#description-textarea #textbox"), "说明框"), job.content);

  let coverNote = "";
  if (job.cover) {
    try {
      VP.putFile(await wait(() => q("input#file-loader"), "缩略图入口", 30000), await VP.getFile(job, source, "cover"));
      await sleep(5000);
      step("封面已放入");
    } catch (err) {
      coverNote = "（封面没传上：" + err.message + "）";
    }
  }

  const kids = job.youtube.kids ? "VIDEO_MADE_FOR_KIDS_MFK" : "VIDEO_MADE_FOR_KIDS_NOT_MFK";
  (await wait(() => q(`tp-yt-paper-radio-button[name="${kids}"]`), "儿童内容选项")).click();
  await sleep(1500);
  const toVisibility = async () => {
    for (let i = 0; i < 3; i++) {
      (await wait(() => q('#next-button[aria-disabled="false"]'), "“继续”按钮")).click();
      await sleep(3000);
    }
  };
  // “存草稿”= 按私享保存：只有自己能看，不发布；不受“自动点发布”影响
  const draft = job.youtube.visibility === "DRAFT";
  const chosen = draft ? "PRIVATE" : job.youtube.visibility;
  await toVisibility();
  if (!draft && !job.auto) return "已填好，停在“公开范围”这一步，没点保存和发布" + coverNote;

  const visibility = () => q(`tp-yt-paper-radio-button[name="${chosen}"]`);
  (await wait(visibility, "公开范围选项")).click();
  await sleep(1500);
  (await wait(() => q('#done-button[aria-disabled="false"]'), "“保存/发布”按钮", 600000)).click();
  await sleep(3000);
  // 检查还没跑完时，YouTube 会再弹一次确认框
  const anyway = [...document.querySelectorAll("ytcp-button, button")].find(
    (b) => b.offsetParent && /^(仍要发布|仍然发布|Publish anyway)$/i.test(b.innerText.trim()));
  if (anyway) anyway.click();
  await sleep(5000);
  if (draft) return "已按“私享”保存，没有发布。上传完成前别关这个标签页" + coverNote;
  const label = { PUBLIC: "公开", UNLISTED: "不公开列出", PRIVATE: "私享" }[chosen];
  return `已按“${label}”提交，上传完成前别关这个标签页` + coverNote;
});
