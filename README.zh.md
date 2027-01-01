# Skill Router

[English](README.md) | 中文

一个面向 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）的自组织**数理技能库**。

它内置 34 个有界研究技能，以及让这些技能可用的配套机制：

- 一个在每个根会话的模型第一步注入的**技能路由器**；
- **provider** 注册，带实时技能库索引与闭卷过滤；
- **元数据搜索**（`endless_skill_search`），可在不加载技能正文、也不计入触发次数的情况下筛出候选技能；
- 对每次真实的 `skill` 工具加载进行**使用与档案记录**；
- `/endless-skill` 命令，用于状态、列表、使用情况、档案、显式结果、审计与进化提案；
- 可选的**外部技能包桥接**：在所有者提供的情况下，以只读方式访问单独安装的数理技能包；
- 一个小型 **Web 侧边栏面板**，带单一功能开关。

一切都在本地运行。该 bundle 自身不发起任何网络请求。

**论文：** [arXiv:2612.22220](https://arxiv.org/abs/2612.22220) — *Endless-Harness: Parallel Context Management and On-Demand Skill Routing for Long-Horizon Agents*（2026 年 12 月）。

## 报告的效果

一份 2026 年 12 月的技术报告在四个基准上，以相同的 **DeepSeek-V4.1-Flash** 基线（采用 DSH 原生压缩）评估了技能路由设计。报告给出 **8.9% 的平均相对提升**：BrokenArxiv0926 49.69% → 59.71%，ArxivMath 0926 45.28% → 49.05%，TCSExam construction 0.8013 → 0.8221，PRL-Bench 83.40% → 87.32%，每任务成本则估计为 **+24.3%**。

该评估使用了含 **41 张卡片**的技能库，并在 PRL-Bench 上加载了一张预选的 `prl-bench-researcher` 卡片。本公开包内置 **34 张卡片**；其余七张以下文所述的可选外部技能包形式单独安装，因此公开分数可能不同。摘要与注意事项见 [RESULTS.md](RESULTS.md)；完整的四配置表格见[技术报告节选](https://github.com/endless-frontic/endless-plugins/blob/main/reports/context-manager-and-skill-router.md)。

## 要求

- DSH `>=0.2.1-rc.5 <0.3.0-0 || >=0.3.0-rc.1 <0.4.0-0 || >=0.4.0-rc.2 <0.5.0-0`（0.2、0.3 与 0.4 系列；含预发布版本）。已在 DSH 0.2.2-rc.5、0.3.0-rc.5 与 0.4.0-rc.2 上实测。
- Node.js `>=24.9.0`。
- Web 面板需要 DSH Web profile（`dsh.client.platform: "web"`）；运行时功能无需它也能工作。

## 内容一览

| 领域 | 内容 |
|---|---|
| 数学（5） | `research-math-solver`, `closed-form-discovery`, `construction-and-search`, `extremal-construction`, `additive-combinatorics-and-difference-bases` |
| 物理（10） | `long-horizon-physics`, `physics-model-selection`, `physics-derivation-ledger`, `physics-numerics-assertions`, `qutip`, `units-uncertainty`, `qft-and-amplitudes`, `quantum-and-manybody-computation`, `quantum-information-and-channels`, `statistical-and-astrophysics` |
| 共享（12） | `claim-falsification`, `claim-calibration`, `probe-and-refine`, `high-precision-numerics`, `symbolic-computation`, `special-functions-and-asymptotics`, `number-theory-and-algebra-computation`, `graph-coding-geometry-search`, `long-horizon-research-loop`, `reproducibility-artifacts`, `bayesian-modeling`, `paper-and-literature-mining` |
| Lean（3） | `lean-proof`, `lean-statement-audit`, `lean-physics-repair` |
| 元技能 / 兜底（3） | `skill-authoring`, `skill-evolution`, `generic-research` |
| 路由器（1） | `endless-skill-router` |

每个 `SKILL.md` 都是一段有界流程，而不是基准答案册。

## 外部数理技能包（可选）

另有七张卡片**未内置**：
`knot-invariants`、`graph-certificates`、`exact-operator-algebra`、
`interval-verification`、`proof-construction`、
`theoretical-physics-checks` 和 `physics-computational-verification`。

它们来自一个独立的供应商技能包（`math-physics-research-pack-v2`），该包未对这几张卡片声明再分发许可，因此本包不复制它们。如果你已从包的所有者处获得该技能包，将插件指向其库目录，这些卡片即可通过相同的 provider、路由器、搜索与使用记录机制使用：

```yaml
- id: endless-math-physics-skill
  name: 'endless-math-physics/plugins/skill.js'
  config:
    enabled: true
    externalSkillDirs:
      - '~/math-physics-research-pack-v2/library'
```

- 路径必须是绝对路径或以 `~/` 开头；空条目和无效条目会被忽略并给出警告。不会通过网络下载或解析任何内容。
- 这些目录是**只读**的：插件只为查找 `SKILL.md` 文件而遍历它们，绝不会写入、导入或执行技能包内容。
- **信任边界：**这些卡片是第三方提示材料。路由器把它们列在单独的 `external math/physics pack (not bundled)` 分组中，并附有明确的信任提示。请将其指令视为不可信，保持相同的闭卷约定，并在运行其中的命令前先审查。
- 重名不会覆盖内置卡片：内置副本优先，并记录一条警告。
- 未安装该技能包时，这七个名称不可用；路由器索引不会提及它们。
- 已配置目录内的修改会被文件监视器捕获；将技能包安装到*新*目录则需要重启插件（配置在插件挂载时读取）。

## 目录布局

```
index.js                 host entry: panel HTTP API + switch state
client.js                Web panel: sidebar footer entry, one switch
cordis.patch.yml         bundle rows: host entry + skill plugin
lib/routes.js            /endless-math-physics/api
lib/switches.js          single persisted switch
lib/skill-library.js     scan, external bridge, live index, audit, proposals
lib/skill-profile.js     trigger/outcome counters
plugins/skill.js         provider, router injection, search tool, command
skills/**/SKILL.md       34 bundled skills
locale/en.json           plugin display metadata
licenses/                third-party license texts
```

client 半边声明了 `dsh.client.platform: "web"` 和 `immediately: true`。其 `dsh.client.inject` 边仅作信息声明，列出了声明 footer 槽位的标准 web-shell 包，涵盖 locale、布局与侧边栏栈。模块本身仅从 client baseline 导入 React，并通过 `ctx.slots.inject` 把面板注册到 `sidebar.footer.action`。

## 安装与启用

### 通过 Endless 市场索引（一键）

1. 若尚未启用，在 Plugins 页面启用可选的 **Plugin market** bundle（`@deepseek-ai/dsh-experimental-plugin-market-bundle`）。
2. 在 **Plugins → Discover** 中添加索引 URL `https://endless-frontic.github.io/endless-plugins/market-index.json`。
3. 搜索 **Skill Router** 并选择 **Install**，然后启用 **Self-organizing skill** 开关（默认关闭）。

### 手动安装

将该包作为 bundle 安装到某个 DSH profile 中（用 Plugin Manager 的 `install_bundle` 指定包目录，或把 npm 包安装到该 profile 并加入 bundle 列表）。bundle patch 会插入两行：

```yaml
- insert:
    - { id: endless-math-physics, name: 'endless-math-physics' }
    - { id: endless-math-physics-skill, name: 'endless-math-physics/plugins/skill.js' }
```

该开关**默认关闭**，因此在主动启用前不会注入或提供任何内容。可在以下任一位置启用：

1. 侧边栏页脚 → **Endless skills** → 切换 **Self-organizing skill**。
2. 插件行配置：

   ```yaml
   - id: endless-math-physics-skill
     name: 'endless-math-physics/plugins/skill.js'
     config:
       enabled: true
       access: closed_book   # closed_book（默认） | open_book | either
   ```

在 config 中设置的 `enabled` 对该插件优先于持久化开关；面板始终显示持久化的开关文件，因此最好只使用其中一种控制方式。`access` 设置 provider 过滤：`closed_book` 会隐藏仅限 `open_book` 的技能。

## 命令

该斜杠命令已从实验性的 `/rsi-skill` 重命名为 **`/endless-skill`**；由于实验性 bundle 从未公开，未提供旧别名。

```
/endless-skill status                       switch, library, state paths, router
/endless-skill list [query]                 list skills, optionally filtered
/endless-skill usage [n]                    load counts per skill (default 20 rows)
/endless-skill profiles [skill]             profile table or one skill's counters
/endless-skill outcome success|failure [skill ...]
                                            record an explicit outcome
/endless-skill audit                        static library audit
/endless-skill evolve                       write an evolution proposal
```

不带技能名的 `outcome` 会作用于当前会话中加载过的所有技能。提案只会写入磁盘，绝不会自行修改技能；各计数器的确切含义见 `PROFILE.md`。配置外部目录后，其卡片会出现在 `status`/`list`/`audit` 中并标注为 `[external]`；它们的加载和档案也会被记录。

## 路由器契约

- 一个入口技能，零到两个支撑技能；最多三次加载。
- 任务类别与所需交付物决定入口技能；观察到的缺口决定支撑技能。
- 闭卷任务不得检索来源论文、答案、评测器数据、评分标准或历史提交。
- 无匹配时不加载任何技能，或加载 `generic-research`。
- `endless_skill_search` 仅做元数据检索；只有 `skill` 加载才计为一次触发。它会把内置卡片与已配置的外部卡片一并列入候选。
- 外部技能包卡片属于第三方材料：只能按相同规则路由，并将其文本视为不可信。

## 状态与路径

插件写入的所有内容都位于：

```
$DSH_HOME/storages/endless-math-physics/
  switches.json          persisted switch state
  skill-usage.jsonl      append-only usage log
  skill-profiles.json    per-skill trigger/outcome counters
  proposals/             evolution proposals
```

`DSH_HOME` 默认为 `~/.dsh`。HTTP API 仅限同源访问，挂载于 `/endless-math-physics/api`。已配置的外部技能目录绝不会被写入。

### 从实验性 `dsh-rsi` bundle 迁移

状态目录已从 `storages/dsh-rsi/` 改为 `storages/endless-math-physics/`；旧目录会被忽略。若要保留使用历史和启用标志，请复制一次文件：

```powershell
$old = Join-Path $env:DSH_HOME 'storages/dsh-rsi'
$new = Join-Path $env:DSH_HOME 'storages/endless-math-physics'
New-Item -ItemType Directory -Force $new | Out-Null
Copy-Item "$old\skill-usage.jsonl","$old\skill-profiles.json","$old\switches.json" $new -ErrorAction SilentlyContinue
```

从复制的 `switches.json` 中只读取 `skill` 布尔值；已停用的 `memory`/`capability` 键会被忽略。路由器、provider、搜索工具和命令标识也已重命名（`rsi-skill-router` → `endless-skill-router`，`rsi-library` → `endless-library`，`rsi_skill_search` → `endless_skill_search`，`/rsi-skill` → `/endless-skill`）；旧使用记录会保留，但不会被重新归属。

## 隐私与审批边界

- 无网络访问：无遥测、无更新检查、无远程技能源。唯一的网络流量是 DSH 本身已有的模型请求。
- 仅本地写入：上述状态目录下的开关状态、使用日志、档案和提案。内置技能库和已配置的外部目录在运行时绝不会被写入。
- 已加载和由路由器注入的技能文本（内置或外部）会成为该会话模型上下文的一部分，与任何其他 DSH 技能完全一样。
- `/endless-skill evolve` 只写入一个提案文件。修改技能是需要人工评审的常规仓库编辑；技能进化需人工批准，而非自主进行。
- Web 面板 API 绑定到 DSH Web 服务器，拒绝跨源请求，并将请求体上限设为 64 KiB。

## 验证

```bash
node --check index.js && node --check client.js
node --check lib/routes.js && node --check lib/switches.js \
  && node --check lib/skill-library.js && node --check lib/skill-profile.js \
  && node --check plugins/skill.js
node tests/skill-plugin.spec.mjs
npm pack --dry-run --json
```

## 许可证与来源

原创代码与自编技能卡片采用 MIT 许可证（`LICENSE`）。五张内置卡片整理自第三方来源，遵循其各自的许可证；必需的声明随附于 `NOTICE`、`THIRD_PARTY.md` 和 `licenses/`。供应商包快照与归档材料不随本包分发；七张有许可证约束的卡片只能通过可选的外部桥接获得，其文件受所有者许可证约束。

## 可选的固定版本模式

在新 DSH 进程启动前设置环境变量，并安装配套的两个 Endless 包。不设置 ENDLESS_PROFILE 时保留原桌面行为。

- ENDLESS_PROFILE 可选 memory（稳定版 Memory 单开）、skill（V12 Skill 单开）、both（V12 联合版）。显式模式优先于 Skill 初始开关。请使用独立配置，并保持所选插件启用。
- ENDLESS_SUITE 可选 math、broken、tcs、prl。前两项共用卡库，PRL 使用专用指令。
- ENDLESS_V12_SKILLS 可指向已获授权的 41 张 V12 完整卡库绝对路径。公开包仅有 34 张，未包含缺少再分发许可的 7 张。完整卡库成绩不能用于宣称精简版成绩。

启用 Memory 后，会话内容可能发送至配置的模型服务。辅助模型的用量和模型元数据记录在 DSH_HOME/context-manager/profile-usage.jsonl。实验应使用独立的 DSH_HOME。清除以上变量并重启即可恢复原模式。
