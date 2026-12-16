<p align="center">
  <img src="public/icon/app-icon.png" width="76" height="76" alt="抽屉小词典图标">
</p>

<h1 align="center">抽屉小词典</h1>

<p align="center">中英日韩互译，点词看释义，按 Esc 回原句。</p>

[熊猫小抽屉](https://panda.zhimibuhui.com/) 是一款管理和运行小应用的桌面软件。把小词典的 GitHub 或 Gitee 链接粘贴到小抽屉里，添加后就能从「我的应用」打开独立的查词窗口。

- **第一次用**　先[下载并安装熊猫小抽屉](https://panda.zhimibuhui.com/download/)（macOS / Windows）。
- **已有小抽屉**　直接[添加小词典](#快速安装)，准备一个 DeepSeek Key 即可。

<p align="center">
  <img src="docs/images/sentence.png" width="46%" alt="句子翻译示例，日语译文标有假名和罗马音，下方列出天気、公園和散歩">
  <img src="docs/images/word.png" width="46%" alt="点开散歩后的词卡，显示读音、中文释义、中英韩对应词、例句和返回原句按钮">
</p>

## 快速安装

两个地址任选一个，复制到熊猫小抽屉里即可。

**Gitee（国内）**

```text
https://gitee.com/mycolorfuldays/drawer-dictionary.git
```

**GitHub**

```text
https://github.com/happypandaa/drawer-dictionary.git
```

1. 打开「我的应用」→「添加应用」，把地址粘贴到「有应用链接」，点「添加」。
2. 看到「允许运行准备脚本？」时，核对来源后点「准备并添加」，等待完成。
3. 在「应用配置」里填入 **DeepSeek Key**，点「保存配置」，再点「打开应用」。

## 服务配置

只填 DeepSeek Key 就能翻译和查词。想听朗读，再填 Fish Audio Key。

| 配置项 | 用途 | 获取方式 |
| --- | --- | --- |
| DeepSeek Key（必填） | 翻译、释义、读音标注和例句，按用量从你的账户扣费 | [创建 DeepSeek Key](https://platform.deepseek.com/api_keys) |
| Fish Audio Key（选填） | 朗读原文、译文、单词和例句，支持三档语速 | [创建 Fish Audio Key](https://fish.audio/app/api-keys/) |

小词典已选好模型，翻译用 `deepseek-flash`，朗读用 `s3-pro-free`。额度和价格以服务商公布的信息为准。

以后要修改密钥，在熊猫小抽屉里点小词典的「更多操作」→「查看详情」→「应用配置」→「修改」。保存后，重新加载已打开的小词典。

## 试试从句子里查词

> 今天天气真好，我们去公园散步吧。

1. 选「日」作为目标语言，输入上面这句话，按 `Enter` 翻译。
2. 译文下方会列出最多三个词。点其中一个，比如截图里的「散歩」，查看读音、释义和例句。
3. 点「返回原句」或按 `Esc` 回到刚才的阅读位置，无需重新翻译。

## 其他功能

- **直接查词**　输入一个词，查看中文释义、另外三种语言的对应词和例句。
- **看读音**　日语汉字上方标注假名，日语和韩语译文附罗马音。
- **复习生词**　首页可直接打开刚查过的内容。历史记录和收藏夹都能搜索，收藏可导出为 CSV。
- **调整外观**　可选浅色、深色或跟随系统。

## 数据与隐私

- **联网请求**　翻译和查词时，输入的文字会发给 DeepSeek。朗读时，需要合成语音的文字会发给 Fish Audio。
- **密钥**　熊猫小抽屉保存密钥，由本机后台调用服务。小词典的网页无法读取密钥。
- **本地记录**　历史和收藏保存在本机的 `data/main.sqlite`。历史默认保留 30 天，清空历史不会删除收藏。

## 开发

[开发说明](docs/development.md) · [数据库结构](docs/database.md)
