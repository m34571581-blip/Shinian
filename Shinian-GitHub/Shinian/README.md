# 拾念 · Shinian

随手记录灵感，按主题回顾，用双向关联把零散的想法串成思维导图。

两个版本共用相近的交互，数据各自独立。它们都支持自动记录时间、首句命名、关键词分类、手动修改、标签、收藏、搜索、思维导图、回收站与文件导入导出。

|  | [离线版](offline/README.md) | [在线版](online/README.md) |
| --- | --- | --- |
| 快速开始 | 下载 [index.html](offline/index.html) 到本机，用浏览器打开 | 进入 online 目录安装、构建并初始化 D1 |
| 身份 | 无需登录 | 拾念账号，原私有部署还支持平台身份 |
| 笔记存放 | 浏览器 IndexedDB | 服务端 Cloudflare D1 |
| 备份 | JSON、Markdown、加密文件 | JSON、Markdown |
| 适合场景 | 个人离线记录 | 同一账户在多台设备使用 |

## 先试用离线版

在 GitHub 进入 offline/index.html，下载原始文件，固定保存在自己的设备上。用 Edge 或 Chrome 普通窗口打开即可输入，按 Ctrl + Enter 或 Command + Enter 保存。GitHub 文件预览只显示源码。笔记保存在浏览器中，不会被写回 HTML。

## 在两个版本间迁移

1. 在来源版本的“数据管理”导出 JSON。备份仅包含已保存、未移入回收站的笔记。
2. 在目标版本进入“数据管理”，选择“导入文件”。重复编号或相同正文可能被跳过。
3. 检查条数、时间、分类和关联。确认成功前保留原文件。两个版本不会自动同步。

JSON 与 Markdown 是明文。只在本机使用时，无需将笔记导入在线版。请将私人备份放在仓库目录之外。

## 目录导航

- [online](online/) 包含前后端源码、依赖锁文件、数据库迁移、构建配置与账户测试。
- [offline](offline/) 包含可直接使用的 HTML、对应源码与独立构建脚本。
- [在线版架构与内容框架](docs/architecture.md) 说明页面结构、数据模型、接口与原部署边界。

## 一次上传两个版本

解压后，把包含本 README 的 Shinian 文件夹作为仓库根目录。使用 GitHub Desktop 时，可在该文件夹中创建本地仓库，核对变更，提交后选择 Publish repository。建议第一次发布时勾选 Keep this code private。

使用 Git 命令时，请先创建一个空的 GitHub 仓库，然后在本 README 所在目录打开终端。将示例地址替换为自己的仓库地址。

```sh
git init -b main
git add .
git status --short
git commit -m "Add Shinian online and offline editions"
git remote add origin https://github.com/YOUR-USERNAME/Shinian.git
git push -u origin main
```

网页上传时，把解压后的目录内容一起上传，确保 online/.openai/hosting.json、.gitignore 等隐藏文件也在提交列表中。直接上传 ZIP 只会保留压缩文件。提交源码不会自动部署在线服务或迁移已有数据库。

## 发布边界

已排除原站身份配置、个人备份、运行数据库、依赖目录与 Git 历史。仓库保留演示笔记和用于测试的虚构数据。第三方依赖遵循各自许可。项目作者可在决定分发条件后另行添加仓库许可证。
