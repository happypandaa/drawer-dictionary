# 开发说明

网页是 React + Vite，源码在 `src/`，构建到 `dist/`。后台是没有依赖的 Node 24 程序，在 `backend/`，不需要构建。

```sh
npm ci
npm run build
```

改完后用平台的 `app reload` 或窗口上的「重新加载」生效。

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

logo 有两份，改的时候要一起改：`src/icons.tsx` 的 `Logo`（会眨眼）和 `public/icon/app-icon.svg`。应用图标用的是由后者生成的 PNG：

```sh
sips -s format png -z 512 512 public/icon/app-icon.svg --out public/icon/app-icon.png
```
