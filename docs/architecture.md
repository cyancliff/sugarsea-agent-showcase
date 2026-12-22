# 架构说明 · Architecture overview

SugarSea Assistant 的私有生产服务主要有四个边界。

1. **Agent Core（智能体核心）**负责接收事件、自主决策、记录动作，并判断任务进展。
2. **Memory OS（记忆系统）**负责按用户或群聊隔离记忆，管理事实修订、检索与遗忘。
3. **Surfaces（平台入口）**把平台事件转换为类型化输入，并将核准的结果交给平台适配器执行。QQ 是其中一种入口。
4. **Workbench（工作台）**为操作人员提供决策查看、控制和审计界面。

平台适配器位于决策与记忆边界之外。消息成为回复候选，并不保证智能体会发言。动作已执行与任务已获得有效进展也分别记录。图中展示私有服务各职责的衔接，公开仓库的代码则是分项契约参考实现，并非完整生产服务。

## 群聊回复路径

上排展示消息入口、事件去重、回复门禁、Agent 回合与交付结算。下排展开静默路径、范围记忆、受限工具往返，以及副作用结果对应的任务状态。

[![SugarSea 群聊回复路径](architecture.svg)](architecture.svg)

接话门禁可以让消息直接进入静默出口。只有继续处理的候选才会进入模型回合。按范围读取的记忆和限次工具查找分别给模型提供上下文与观测。工具请求的结果会进入后续模型回合。最终文本必须先通过来源编号核对才能发送。确认未送达时，按重试额度继续尝试；送达结果未知时，将任务阻塞等待核实。

## 事件与交付时序

主图着重说明决策分支。下图展开一个结果未知的交付过程，并区分事件去重、读取范围、持久化发送意图、平台发送尝试及最终结算。

[![SugarSea 事件去重、记忆读取与未知回执的交付时序](delivery-sequence.svg)](delivery-sequence.svg)

## Architecture overview

### Production project shape

The private SugarSea Assistant application is a TypeScript service with four main boundaries:

1. **Agent Core** owns event handling, autonomous decisions, action records, and progress adjudication.
2. **Memory OS** owns scoped episodes, knowledge revisions, recall, usage, and lifecycle operations.
3. **Surfaces** translate platform events into typed inputs and translate approved outcomes into delivery attempts. QQ is one surface.
4. **Workbench** provides operator-facing inspection, controls, and audit views.

The design keeps platform adapters outside the decision and memory domains. A message can enter a response candidate path without guaranteeing a reply. Action execution and accepted progress are separate facts. The figures show how responsibilities connect in the private service. Public modules are separate contract references rather than a complete runnable production service.

## Event and action lifecycle

The sequence diagram above follows one event through the system. The surface sends a normalized event and scope. Agent Core deduplicates and logs it, reads scoped context, decides whether to act, validates the reply and persists a send intent. It then calls the delivery adapter. A known outcome can be settled immediately. An unknown outcome remains blocked for reconciliation.

## Function calling

The [reference loop](../src/agent/tool-loop.ts) accepts a typed model adapter and one read-only function, `lookup`. The [two-lookup test](../tests/tool-loop.test.ts) demonstrates how a single answer can draw from multiple observations.

| Model turn | Model output | What the loop keeps |
| --- | --- | --- |
| 1 | Draft text and a request for the meeting room | The tool result “Maple” under source ID `s1` |
| 2 | Draft text and a request for the meeting time | The tool result “at six” under source ID `s2` |
| 3 | Final text citing `s1` and `s2` | “Maple at six” and the two matching observations |

The loop discards draft chunks whenever a tool is requested. It issues source IDs locally and checks every structured citation against this run's observations before returning the final text. This checks provenance only. Whether the cited material supports the answer needs a separate evaluation.

With a two-round tool budget, the third model turn can answer but cannot start another lookup. All turns share one deadline. Caller cancellation or expiry stops the loop and signals the active adapter. A late response cannot schedule a follow-up call. Adapters must cooperate to stop work already in progress.

## Showcase code

`src/` is a small standalone reference slice. It demonstrates selected contracts in executable form. It deliberately omits production adapters, private policy, account wiring, model prompts, and deployment configuration.
