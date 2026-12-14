# 报告结果 — Skill Router

[English](RESULTS.md) | 中文

摘自 2026 年 12 月 *Endless Frontier* 技术报告 “Parallel Context Management and On-Demand Skill Routing for Long-Horizon Agents”，仅涵盖技能路由器配置。所有配置均以最大推理强度运行 DeepSeek-V4.1-Flash；DSH 是采用原生压缩的标准 harness。

| 基准 | DSH 基线 | + Skill Router | 变化 |
|---|---:|---:|---:|
| BrokenArxiv0926（159 分中的占比） | 49.69% | **59.71%** | +10.02 pp |
| ArxivMath 0926（准确率） | 45.28% | 49.05% | +3.77 pp |
| TCSExam construction（验证器平均奖励） | 0.8013 | 0.8221 | +0.0208 |
| PRL-Bench（平均评分标准得分） | 83.40% | **87.32%** | +3.92 pp |

对四个基准等权计算，报告给出相对 DSH 的 **8.9% 平均相对提升**。同一节选还报告每任务成本估计上升 **24.3%**。

## 评估范围

- Ours-Skill 采用按需路由，但在 PRL-Bench 上预加载一张预选的 `prl-bench-researcher` 卡片，因此 PRL 结果并非纯粹由路由器选择产生。报告 Table 1 将这张专用卡片归在 Physics 分类下。
- 报告的 Table 1 按分类列出 **42 张卡片**，其中包含专用的 `prl-bench-researcher` 卡片。评估所用的通用库包含 **41 张卡片**（含路由器）。本公开包内置 **34 张卡片**；另有七张卡片可作为可选外部技能包单独安装，并由同一路由器（`endless-skill-router`）选择。专用 PRL 卡片不在公开包内。因此公开分数可能不同。
- 这些是来自固定 harness 和任务专用判定器/验证器的报告数字，并非官方排行榜。

## 复现 / 更多

- [完整技术报告（PDF）](https://github.com/endless-frontic/endless-plugins/blob/main/technical-report/endless-context-manager-skill-router-2026-12.pdf)
- [完整报告节选](https://github.com/endless-frontic/endless-plugins/blob/main/reports/context-manager-and-skill-router.md)
- [基准冻结来源](https://github.com/endless-frontic/endless-plugins/blob/main/reports/standalone-20261211.md)
- [在 DSH 中安装与启用](https://github.com/endless-frontic/endless-plugins/blob/main/reports/installing-in-dsh.md)
