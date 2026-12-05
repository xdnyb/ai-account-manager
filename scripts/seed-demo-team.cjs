// Expand the local trial ledger without changing existing people or assignments.
const { PrismaClient } = require("@prisma/client");
const db = new PrismaClient();

async function expand(tx) {
  const names = ["陈禾", "沈悦", "方远", "顾言", "唐宁", "许知", "陆青", "江澄", "苏晴", "周川"];
  const count = await tx.employee.count();
  const occupied = new Set((await tx.employee.findMany({ select: { name: true } })).map(p => p.name));
  const additions = names.filter(name => !occupied.has(name)).slice(0, Math.max(0, 10 - count));
  const tags = new Set((await tx.toolRequest.findMany({ select: { deviceTag: true } })).map(r => r.deviceTag));
  for (const login of await tx.deviceLogin.findMany({ select: { label: true } })) tags.add(login.label.split("·")[0].trim());
  const tools = [["ChatGPT", "Plus", 14000], ["Claude", "Pro", 12000], ["Codex", "Team", 20000]];
  for (const [index, name] of additions.entries()) {
    const person = await tx.employee.create({ data: { name } });
    const tag = Array.from({ length: 20 }, (_, i) => "PC-" + String(i + 1).padStart(3, "0")).find(t => !tags.has(t));
    if (!tag) throw new Error("没有可用的演示电脑编号");
    tags.add(tag);
    const [platform, label, feeCents] = tools[index % tools.length];
    await tx.toolRequest.create({ data: { employeeId: person.id, kind: "computer", tool: "公司电脑", reason: "入职领用", state: "已发放", outcome: tag, deviceTag: tag } });
    await tx.aiAccount.create({ data: { code: ({ ChatGPT: "GPT", Claude: "CLD", Codex: "CDX" }[platform]) + "-" + String(person.id).padStart(2, "0"), platform, label, feeCents, provider: platform === "Claude" ? "Anthropic" : "OpenAI", employeeId: person.id, registrant: name, payer: "公司", due: "2026-12-" + (15 + index), logins: { create: { employeeId: person.id, label: tag } } } });
  }
  console.log("新增人员、电脑、账号各", additions.length);
}
async function ensureAdminDevice(tx) {
  const admin = await tx.employee.findFirst({ where: { role: "admin", employment: "在职" }, orderBy: { id: "asc" } });
  if (!admin) return;
  const issued = await tx.toolRequest.findMany({ where: { kind: "computer" } });
  const logins = await tx.deviceLogin.findMany({ select: { employeeId: true, label: true } });
  if (issued.some(r => r.employeeId === admin.id && r.state === "已发放") || logins.some(l => l.employeeId === admin.id)) return;
  const tags = new Set([...issued.map(r => r.deviceTag), ...logins.map(l => l.label.split("·")[0].trim())]);
  let index = 1;
  const tagFor = n => "PC-" + String(n).padStart(3, "0");
  while (tags.has(tagFor(index))) index++;
  const tag = tagFor(index);
  await tx.toolRequest.create({ data: { employeeId: admin.id, kind: "computer", tool: "公司电脑", reason: "办公领用", state: "已发放", deviceTag: tag, outcome: tag } });
}

// Amounts are sample monthly budgets for the demo, not provider quotes.
async function expandPortfolio(tx) {
  const issued = await tx.toolRequest.findMany({
    where: { kind: "computer", state: "已发放", deviceTag: { not: null }, applicant: { employment: "在职" } },
    include: { applicant: true },
    orderBy: { id: "asc" },
  });
  const desks = [...new Map(issued.map(r => [r.employeeId, r])).values()];
  if (desks.length < 3) return;
  const platforms = [
    ["SD", "Seedance", "字节跳动", "视频生成", 24000],
    ["MM", "MiniMax", "MiniMax", "语音合成", 16000],
    ["DS", "DeepSeek", "DeepSeek", "模型 API", 8000],
  ];
  let created = 0;
  for (const [index, [prefix, platform, provider, purpose, feeCents]] of platforms.entries()) {
    for (let slot = 0; slot < 4; slot++) {
      const code = prefix + "-" + String(slot + 1).padStart(2, "0");
      if (await tx.aiAccount.findUnique({ where: { code } })) continue;
      const ownerIndex = (slot * 2 + index) % desks.length;
      const owner = desks[ownerIndex];
      const colleague = desks[(ownerIndex + 1) % desks.length];
      const shared = slot % 2 === 0;
      const logins = [{ employeeId: owner.employeeId, label: owner.deviceTag }];
      if (shared) logins.push(
        { employeeId: colleague.employeeId, label: owner.deviceTag },
        { employeeId: colleague.employeeId, label: colleague.deviceTag },
      );
      await tx.aiAccount.create({ data: {
        code, platform, provider, label: purpose,
        feeCents, employeeId: owner.employeeId, registrant: owner.applicant.name,
        payer: "公司", due: "2026-12-" + (10 + slot * 3 + index),
        shared: shared ? { create: { employeeId: colleague.employeeId } } : undefined,
        logins: { create: logins },
      } });
      created++;
    }
  }
  console.log("新增跨领域演示账号", created);
}
db.$transaction(async tx => {
  const previous = await tx.aiAccount.findMany({where:{code:{startsWith:"DEMO-"}}});
  for (const account of previous) {
    const match = /^DEMO-(?:(SD|MM|DS)-)?(\d+)$/.exec(account.code);
    if (!match) continue;
    const prefix = match[1] || {ChatGPT:"GPT", Claude:"CLD", Codex:"CDX"}[account.platform];
    if (!prefix) continue;
    const code = prefix + "-" + match[2].padStart(2,"0");
    await tx.aiAccount.update({where:{id:account.id},data:{code,label:account.label.replace(/ · (团队|个人)演示$/, "")}});
    await tx.payment.updateMany({where:{accountId:account.id,code:account.code},data:{code}});
    await tx.handoff.updateMany({where:{account:account.code},data:{account:code}});
  }
  await tx.toolRequest.updateMany({where:{reason:"演示数据 · 入职领用"},data:{reason:"入职领用"}});
  await expand(tx);
  await expandPortfolio(tx);
  await ensureAdminDevice(tx);
  const sampleJobs = [
    [1, "管理员", "初级IT支持"], [2, "林晓", "全栈开发"], [3, "周宁", "运营"],
    [4, "小白", "文案助理"], [5, "陈禾", "视频剪辑"], [6, "沈悦", "运营助理"],
    [7, "方远", "拍摄 + AI 影像"], [8, "顾言", "产品开发助理"],
    [9, "唐宁", "财务助理"], [10, "许知", "全栈设计师"],
  ];
  for (const [id, name, jobTitle] of sampleJobs) {
    await tx.employee.updateMany({ where: { id, name, jobTitle: "" }, data: { jobTitle } });
  }
}).catch(err => { console.error(err); process.exitCode = 1; }).finally(() => db.$disconnect());
