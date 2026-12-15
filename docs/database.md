# 数据库

`data/main.sqlite`，由后台首次启动时创建，表结构版本记在 `dict_schema`，现在是 1。

## entries

每条翻译或查词一行，历史和收藏共用。

| 列 | 含义 |
| --- | --- |
| `id` | 主键 |
| `text` | 用户输入的原文 |
| `kind` | `word` 单词，`sentence` 句子 |
| `source`、`target` | `zh`、`en`、`ja`、`ko`。单词一次包含全部语言，`target` 只是占位 |
| `result_json` | 结果，结构见 `src/api.ts` 的 `WordResult` 和 `SentenceResult` |
| `created_at` | 最近一次翻译的时间，Unix 毫秒 |
| `in_history` | 1 表示显示在历史记录里 |
| `favorited_at` | 收藏时间，Unix 毫秒；空值表示没有收藏 |

`text`、`kind`、`source`、`target` 相同的内容只有一行，再次翻译会更新它。

清空历史或超过保留时间时，没收藏的行被删除，收藏的行只把 `in_history` 改成 0。

## settings

`name`、`value` 键值表。`retention_days` 是历史保留天数：7、30、90，或 0（一直保留），默认 30。
