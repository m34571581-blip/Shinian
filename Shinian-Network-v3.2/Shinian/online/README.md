# 拾念 · 在线版

使用 React、Vinext、Cloudflare Workers 和 D1。原部署使用私有站点入口。仓库不含原站项目编号、已注册账号、生产数据库或登录凭据。

## 本地开发

推荐 Node.js 24 与 npm。在 online 目录执行以下命令。数据库初始化命令只适用于全新的本地数据库。

```sh
npm ci
npm run build
npm run db:init:local
npm run dev
```

按终端提示打开本地地址。可在地址末尾添加 /?account=register 测试注册，或使用 /?account=login 测试登录。开发预览可能启用模拟平台身份。第二次启动只需 npm run dev。迁移已执行过的库时，仅应用未执行的 SQL 文件。

## 检查与维护

- npm run check:accounts 使用 Node.js 内置 SQLite 在内存中检查账号和笔记隔离，不读写生产库。
- npx tsc --noEmit 执行类型检查。
- db/schema.ts 声明数据表。修改后执行 npm run db:generate，审查并提交新迁移，保留历史迁移。
- app/page.jsx、app/access.jsx 对应工作区与登录界面。app/api 下有账号和灵感接口。
- 参阅[架构文档](../docs/architecture.md)了解原部署中的页面、身份与数据流。

## 部署前

GitHub Pages 只能托管静态内容。完整在线版需要支持 Worker 服务端运行时和独立 D1 数据库的环境。使用自己的项目配置，绑定名称为 DB，按序执行 drizzle 下的数据库迁移。项目内的 .openai/hosting.json 只保留构建所需的绑定声明，vite.config.ts 中的占位数据库编号仅用于本地开发。

原部署依赖可信平台提供的身份头及登录、退出路由。在其他环境部署时，应在可信入口移除外部提交的身份头，禁用旧身份分支或接入经过验证的平台身份，并关闭模拟认证。不要把开发服务器直接发布到公网。生产环境需 HTTPS。新环境的身份、Cookie、限流和数据库访问需独立验证。

## 知识网络与拆分

共享逻辑位于本版本源码中的 knowledge.mjs 与 Explorer.jsx。详见[仓库首页](../README.md)。在仓库根目录运行 `node offline/knowledge.test.mjs` 可验证拆分和自动关联。
