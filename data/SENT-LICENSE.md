# 例句数据来源与许可

本仓库 `data/sent-zh.txt.gz` 与 `data/sent-en.txt.gz` 由 [Tatoeba](https://tatoeba.org) 例句语料编译而成。

- 来源：Tatoeba sentence exports（https://downloads.tatoeba.org）
- 许可：Creative Commons Attribution 2.0 FR（CC-BY 2.0 FR）
- 版权：© Tatoeba 贡献者（CC-BY 条款要求署名，本文件即为署名）
- 筛选方式：`tools/build-sent.js`，每词保留最多 3 个最短自然例句

本文件为衍生作品，依同一许可（CC-BY 2.0 FR）分发。
重新生成方式：下载 `cmn_sentences_detailed.tsv.bz2` 与 `eng_sentences_detailed.tsv.bz2`，解压后运行 `node tools/build-sent.js /tmp/cmn.tsv /tmp/eng.tsv`。
