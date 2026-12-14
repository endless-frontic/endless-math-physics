# 技能档案语义：已实现行为与路线图

[English](PROFILE.md) | 中文

本文件准确描述档案存储在 0.4.0 版本中做了什么、以及它尚未做什么。它刻意不宣称代码并未实现的评测级指标。

## 已实现（v0.4.0）

存储文件是 `$DSH_HOME/storages/endless-math-physics/skill-profiles.json`（`lib/skill-profile.js`）。每个技能保留一行记录：

| 字段 | 含义 |
|---|---|
| `name`、`category`、`benchmarks` | 每次读取时从当前 SKILL.md 刷新的身份信息。 |
| `triggered` | 为该技能记录的 `skill` 工具加载次数。这是**加载次数**，不是任务次数。 |
| `succeeded` | 该技能显式 `outcome success` 记录的数量。 |
| `failed` | 该技能显式 `outcome failure` 记录的数量。 |
| `lastTriggered` | 最近一次记录加载的时间戳，或 `null`。 |
| `lastOutcome` | 最近一次显式结果的 `{ ok, at }`，或 `null`。 |
| `sessions` | 最近加载过该技能的最多 50 个会话 id。 |
| `notes` | 保留字段；当前代码不会写入。 |

写入路径：

1. **触发**：插件监听 `tools/result`。一次带有字符串 `name` 参数的 `skill` 工具调用（无论成功或失败）会记录一次触发和一条 `kind: "load"` 使用记录。失败的加载仍计为一次触发（`triggered` 增加；使用记录带有 `ok: false`，并在 `/endless-skill usage` 中显示为 `errors` 计数）。
2. **结果**：`/endless-skill outcome success|failure [skill ...]` 为每个被点名的技能记录一次结果。不带技能名时，作用于当前会话中加载过的所有技能（来自使用日志）。不会有任何自动推断结果。

种子规则：档案文件尚不存在时，首次读取会从现有使用日志初始化 `triggered`、`lastTriggered` 和 `sessions`。此后，档案存储即为权威来源，使用日志不再被重新合并。

来自已配置外部技能包的技能参与同一存储：它们的卡片是只读的第三方内容，但其加载、档案与显式结果会像内置技能一样被记录（类别为 `external`）。

## 影响解读的限制

- **会话级，而非运行级。**模型是否真正遵循了所加载的技能、任务是否正确，都无法从 harness 观察到，因此档案无法推断这两者。`succeeded`/`failed` 只表示“人类或模型记录了这一判定”，没有更强的含义。
- **加载不是尝试。**在同一会话中加载同一技能三次，会使 `triggered` 增加三次。
- **无评测器集成。**没有评分答案关联，没有基准拆分，也没有因果基线。
- **没有规范的成功率。**`succeeded / (succeeded + failed)` 是一个可用的探索性比值，但它不是任务成功率；不要将其作为任务成功率报告。

## 路线图（v0.4.0 未实现）

以下内容曾为实验性 bundle 制定规范，但**不在**本代码中，也不得作为实际行为记录：

- 尝试级计数器：按 `(sessionId, skill)` 对统计 `attempts / correct / wrong / missing`，其中 `missing` 与 `wrong` 保持区分；
- 支撑技能辅助计数器与部分计分；
- 按基准的计数器（`byBenchmark`），以及加载与未加载运行之间的 `lift` 对比；
- Wilson 置信区间、最小样本门槛与评测器关联；
- 记录结果来自评测器还是人工报告。

添加这些内容需要评测器契约和关联步骤；在此之前，档案仍只是供进化循环使用的使用/决策日志，而不是评分系统。

## 使用档案

```
/endless-skill profiles                  # 所有技能表格
/endless-skill profiles research-math-solver
/endless-skill outcome success research-math-solver
/endless-skill outcome failure construction-and-search
```

`/endless-skill evolve` 使用使用日志加上静态库审计，在 `$DSH_HOME/storages/endless-math-physics/proposals/` 下写入一份提案。提案仅为证据；它绝不会修改技能。任何真实的技能修改都是需要人工评审的常规仓库变更。
