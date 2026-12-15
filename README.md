# 抽屉小词典

熊猫小抽屉里的中英日韩互译小词典。输入一句话得到翻译，输入一个词得到词典释义。

- 句子：译文，日语汉字上标假名，日语和韩语附罗马音。
- 单词：中文释义、另外三种语言的对应词和读音、一个例句。
- 朗读：原文、译文、单词和例句都可以读出来，语速三档。
- 历史记录和收藏夹，可以搜索，收藏可以导出成 CSV。
- 浅色、深色或跟随系统。

## 需要的 Key

在熊猫小抽屉主窗口点这个应用的「更多操作」→「查看详情」，在「应用配置」一行点「修改」。填好保存后，重新加载应用生效。

| 配置 | 用途 | 服务和模型（已内置） |
| --- | --- | --- |
| DeepSeek Key | 翻译和词典，必需 | `api.deepseek.com`，`deepseek-flash`，关闭思考模式 |
| Fish Audio Key | 朗读，可不填 | `api.fish.audio`，免费模型 `s3-pro-free` |

DeepSeek 按用量从你的账户扣费。`s3-pro-free` 在 Fish Audio 的合理使用范围内免费。

Key 由平台保存，只交给本机后台使用，网页拿不到，代码和日志里也没有。

## 哪些内容会发到网上

要翻译的文字发给 DeepSeek，要朗读的文字发给 Fish Audio。请求都由本机后台发出，网页自己不访问外部地址。历史和收藏只存在本机的 `data/main.sqlite`。

## 开发

见 [docs/development.md](docs/development.md) 和 [docs/database.md](docs/database.md)。
