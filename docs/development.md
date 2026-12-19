# 开发说明

网页是 React + Vite，源码在 `src/`，构建到 `dist/`。后台是没有依赖的 Node 24 程序，在 `backend/`，不需要构建。

## 网页构建与提交

公开仓库随源码提交完整的 `dist/`，让从 GitHub 或 Gitee 添加的用户直接使用网页。保留 `panda.json` 里的 `development.build` 和根目录的 `package-lock.json`，供平台按需构建。

修改网页源码或 `public/` 后，使用 Node 24 重新构建。

```sh
pnpm install
pnpm run build
git add -A -- dist/
```

检查 `dist/index.html` 引用的脚本、样式和图标都在提交中，连同源码一起提交，并移除被替换的旧文件。不要提交 `node_modules/` 或 `data/`。本地开发时用平台的 `app reload` 或窗口上的「重新加载」查看效果。

## 后台

| 文件 | 内容 |
| --- | --- |
| `server.mjs` | 平台控制协议和 `/api` 接口。stdout 只能输出协议消息，日志写 stderr |
| `translate.mjs` | DeepSeek 请求、提示词、对回复的检查 |
| `speech.mjs` | Fish Audio 请求和朗读缓存（`APP_CACHE_DIR/speech`，最多 200 个文件） |
| `store.mjs` | SQLite 读写和过期清理 |
| `languages.mjs` | 按文字判断语种 |
| `errors.mjs` | 给用户看的错误和超时处理 |

要注意的地方：

- Fish Audio 的 `model` 请求头漏写或写错时，会退回收费的 `s3-pro`。改模型名前先查[官方价格页](https://docs.fish.audio/developer-guide/models-pricing/pricing-and-rate-limits.md)。
- DeepSeek 默认开启思考模式，这里明确关闭。JSON 模式偶尔返回空内容，所以会自动重试一次。
- 日语单词朗读时发送假名，否则单独的汉字可能被读成中文。
- 网页不直接访问外部地址，所以清单里没有 `runtimeRequirements`。

主题、默认语言、语速等偏好存在 localStorage。

## 界面

样式按定稿「云白极简」写在 `src/styles.css`。四种目标语言的主色和背景是 `--zh`、`--en`、`--ja`、`--ko` 和对应的 `-bg`，由 `.app` 的 `data-lang` 选用。定稿只有浅色，深色是按同样的结构补的。系统打开「减少动态效果」时关闭全部动画。

启动器和网页标题栏共用静态图标 `public/icon/app-icon.png`（1024 × 1024）。替换图片后重新构建网页即可同步更新。

从「句子里的词」查词时，`App.tsx` 在内存里暂存原文、译文、语言选择和阅读位置。点「返回原句」或按 Esc 会取消未完成的查词，恢复原句并将焦点移回所点的词卡，无需重新翻译。编辑输入或另开记录后清除这个返回入口。
