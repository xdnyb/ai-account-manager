# AI Account Manager

约 20 人团队的 AI 账号管理界面原型，使用 Next.js App Router、TypeScript、Tailwind CSS、Prisma 和 SQLite。

## 本地启动

使用 Node.js 20.20.1 或兼容版本。在项目根目录首次执行：

```sh
cp .env.example .env
npm ci
npm run db:init
npm run users:init
npm run dev
```

打开 http://localhost:3000 ，使用工号（如 E0001）和密码登录。已有账号也可用原邮箱登录。管理员在员工管理中填写姓名即可开户，通过首次登录邀请让员工自行设置密码。开发环境在 .env.local 中设置 LOCAL_TEST_AUTOFILL=1 并通过 localhost 访问，即可直接选择测试身份登录。首次运行 users:init 会将本地初始凭据写入仅当前用户可读的 .local-logins，并在数据库中保存加盐密码哈希。统一工作台为 `/workspace`，菜单、数据范围和操作权限取决于登录账号的角色。旧入口 `/admin` 和 `/employee` 自动跳转并保留查询参数。生产模式使用 `npm run build` 和 `npm start`。

## 项目结构

- `src/app` 包含根布局、全局样式和各页面路由。
- `src/components` 包含品牌标识、共用工作台和基础 UI 组件。
- `src/lib` 包含演示数据和样式工具。
- `prisma` 包含数据模型和可重复部署的迁移。SQLite 文件位于 prisma/dev.db，已加入 Git 忽略列表。
- `components.json` 配置 shadcn/ui 的组件路径和 Tailwind 样式入口。

## 当前可用范围

管理员可以发起交接、选择接收员工和关联账号。员工提交结果后，管理员可以通过或填写意见并退回。任务状态、处理结果和最近审核信息保存在 SQLite 中。员工只能读取和处理分配给自己的任务。生产模式的登录会话要求 HTTPS。

「员工管理」支持创建员工与办理离职。「账号管理」支持新建订阅、分配闲置账号、登记付款、发起退回。离职时每个占用账号生成一个退回任务。员工提交结果后，管理员审核通过才释放账号，最后一项完成时停用该员工的系统登录。管理员须在对应供应商处自行处理实际访问权限。

「费用管理」按付款月份查看账号、员工、工具的实付合计，同时显示当前月费预算。付款记录保存当时的使用人；未登记的付款不推算为实付。工作台按上海日期显示未来七天内和已经到期的订阅，登记续费付款后更新到期日。初始化的四条订阅是可操作的样本，历史付款初始为空。操作日志页仍是示例。
