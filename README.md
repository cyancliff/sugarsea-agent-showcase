# SugarSea Agent Showcase

[![CI](https://github.com/cyancliff/sugarsea-agent-showcase/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/cyancliff/sugarsea-agent-showcase/actions/workflows/ci.yml) · [中文](#中文) · [English](#english)

## 中文

**SugarSea Assistant** 是一个用 TypeScript 开发的常驻个人智能体。心跳或消息事件唤醒它后，会先通过接话门禁判断是否继续处理。通过门禁的候选再按用户或群聊范围读取记忆，并在限定时间内调用工具。QQ 是消息入口之一，Web 工作台用于查看决策与交付记录。

这个仓库用合成数据和可运行的参考代码展示关键设计。完整服务、私人人设、聊天记录和部署配置保留在私有仓库。

### 从一个群聊问题看系统设计

假设群里有人问“读书会改到哪里了？”

1. **该接话吗？** [回复门禁](src/qq/reply-gate.ts)检查消息是否明确指向他人、近期是否发过言、是否还有回复额度。进入候选后仍可能保持静默。
2. **能用哪些记忆？** [记忆模块](src/memory/scoped-memory.ts)按群聊或个人范围检索。地点从 Cedar 改到 Maple 后，后续检索只返回新版本。
3. **还需要查证吗？** [多轮工具循环](src/agent/tool-loop.ts)把查询结果交给下一轮模型，暂存流式文本，核对最终引用的来源编号，再返回答案。
4. **发出去了吗？** [任务结算](src/tasks/settlement.ts)区分已执行、确认未执行和结果未知。回执不明确时先暂停，避免重复发送。

### 合成评测结果

| 评测问题 | 私有项目的实验结果 |
| --- | --- |
| [检索到了多少相关材料？](docs/testing-and-evaluation.md#labeled-retrieval) | 60 题的宏平均 Recall@5 为 **95.8%** |
| [回答需要的证据齐了吗？](docs/testing-and-evaluation.md#labeled-retrieval) | 在可回答题中，前五条检索结果包含全部必要证据的比例为 **49/50（98%）** |
| [长期记忆对回答有帮助吗？](docs/testing-and-evaluation.md#memory-qa) | 同一版本、同一组题，移除长期记忆与助手观察时通过 **10/24**，保留时通过 **22/24** |
| [应该立即接话吗？](docs/testing-and-evaluation.md#reply-gating) | 400 条人工标注的合成群聊场景中，立即回复的精确率 **86.2%**，召回率 **74.1%** |

以上数字来自受控实验。公开仓库自带的 6 题检索示例用于演示评分方法，独立于表中实验。详见[测试与评测说明](docs/testing-and-evaluation.md)。

### 本地运行

使用 Node.js 22 或更高版本。安装依赖后，检查可离线运行，无需模型密钥或 QQ 账号。

```bash
npm ci
npm run check
```

[架构与时序图](docs/architecture.md) · [工具循环测试](tests/tool-loop.test.ts) · [隐私边界](docs/privacy-and-release-boundary.md)

### 架构图

下面两张图分别展示群聊回复路径，以及事件去重、记忆读取和回执结算的时序。

[![SugarSea 群聊回复路径（中文版与英文版）](docs/architecture.svg)](docs/architecture.svg)

接话门禁可以让消息直接进入静默出口。继续处理的候选才进入模型回合。记忆和限次工具调用分别提供上下文和观测结果。核对来源编号后才发送。确认未送达可以在额度内重试，结果未知则暂停核实。

[查看完整尺寸的群聊回复图](docs/architecture.svg) · [查看完整尺寸的事件与回执时序图](docs/delivery-sequence.svg) · [代码架构与时序说明](docs/architecture.md)

## English

**SugarSea Assistant** is a long-running personal agent built in TypeScript. Heartbeats and messages wake the agent. A reply gate decides whether to continue. Eligible candidates retrieve memories within their user or group scope and call tools under a shared deadline. QQ is one messaging adapter. A web workbench lets the operator inspect decisions and delivery records.

This repository contains runnable reference implementations and synthetic fixtures. The full service, private persona, conversations and deployment settings stay private.

### How a group message travels through the system

Consider a message asking “Where did the book club move?”

1. **Should the agent speak?** The [reply gate](src/qq/reply-gate.ts) checks who was addressed, cooldowns and available budget. An eligible message may still receive no reply.
2. **Which facts can it use?** [Scoped memory](src/memory/scoped-memory.ts) limits recall to the selected user or group. Once the room changes from Cedar to Maple, only the new revision appears in search.
3. **Does it need another lookup?** The [function-calling loop](src/agent/tool-loop.ts) feeds observations into later turns, buffers streamed text and checks the final source IDs before returning an answer.
4. **Was the message sent?** [Settlement](src/tasks/settlement.ts) distinguishes confirmed delivery, confirmed failure and an unknown outcome. An ambiguous receipt pauses retries.

### Synthetic evaluation results

| Experiment | Private project results |
| --- | --- |
| [Retrieval](docs/testing-and-evaluation.md#labeled-retrieval) | Macro Recall@5 was **95.8%** across 60 queries |
| [Evidence completeness](docs/testing-and-evaluation.md#labeled-retrieval) | The top five contained all required evidence for **49/50** answerable queries |
| [Memory QA](docs/testing-and-evaluation.md#memory-qa) | On the same build and questions, **10/24** passed without recalled memory and assistant observations, **22/24** with them |
| [Reply gating](docs/testing-and-evaluation.md#reply-gating) | Immediate replies reached **86.2% precision** and **74.1% recall** on 400 human-labeled synthetic group chat scenarios |

These controlled studies are separate from the public six-query scoring demo. See [testing and evaluation](docs/testing-and-evaluation.md) for methods, trade-offs and limitations.

### Run locally

Use Node.js 22 or later. After installation, the checks run offline without a model key or QQ account.

```bash
npm ci
npm run check
```

[Architecture and sequence diagram](docs/architecture.md) · [Tool loop tests](tests/tool-loop.test.ts) · [Privacy boundary](docs/privacy-and-release-boundary.md)

### Architecture diagrams

These figures show the group reply path and the sequence for event deduplication, memory reads and delivery settlement.

The [group reply diagram](docs/architecture.svg) and [event and delivery sequence](docs/delivery-sequence.svg) are available at full size. A message may exit at the reply gate without a response. Scoped memory and bounded lookups supply context and observations on separate branches. Confirmed failures may be retried within budget. Unknown outcomes pause for reconciliation.

## 目录与架构 · Repository map

| Path | 中文 | English |
| --- | --- | --- |
| [src/agent/](src/agent/) | 事件去重、执行时限、多轮工具调用 | Event deduplication, tick deadlines and tool use |
| [src/memory/](src/memory/) | 记忆范围、修订与遗忘 | Scoped recall, corrections and forgetting |
| [src/qq/](src/qq/) | 接话条件与原因码 | Reply eligibility and reason codes |
| [src/tasks/](src/tasks/) | 交付结果与重试策略 | Delivery outcomes and retry policy |
| [src/evaluation/](src/evaluation/) | 词面排序与检索指标 | Lexical ranking and retrieval metrics |
| [tools/](tools/) | 合成检索示例（`npm run evaluate:retrieval`） | Synthetic retrieval demo |
| [tests/](tests/) | 离线契约测试 | Offline contract tests |
| [docs/](docs/) | 设计、实验与隐私说明 | Architecture, experiments and privacy |
