---
title: "Preparing an automaton to replace me"
date: 2026-12-27
summary: "I taught my team to use coding agents, then tried to write down enough of my own judgement for an agent to do my work without me prompting it."
draft: true
tags: [ai, agents, claude-code, teams]
---

> Working draft. Lines in **[brackets]** are for you to write. Everything from "Practice plan" down is preparation, to delete before publishing. Do not use employer or client code, review comments or identifiable details without permission.

## It started with a team

**[What the team did before, what you standardised, and what you deliberately left alone.]**

| Stage | What is shared | Who drives |
|---|---|---|
| 1. Everyone prompts their own way | Nothing | You, every turn |
| 2. A context file | Conventions and commands | You |
| 3. A skill pack | Procedures | You, less often |
| 4. Gates | Tests, hooks, permissions | You review results |
| 5. The automaton | All of the above | A ticket |

**[Where each stage broke down for you or your team.]**

## Writing myself down

**[Which of your opinions were easy to write, and which you only discovered when the agent violated them.]**

<Diagram name="pack" />

## Where it has to stop

**[The requests it should refuse or send back. How you tested that it asks.]**

## Did it work

**[Your results on the private task set, including the failures.]**

## What is left for me

**[Your honest answer to the title.]**

## Practice plan

Use a personal repository you own, such as this site or `agentcore-lab`.

1. **Build a task set.** Take 20 to 30 merged changes. Reset to the parent commit, rewrite each request without solution hints, keep its tests hidden, and hold a few back while tuning.
2. **Baseline.** Run the agent with no pack. Grade tests, lint, and "would I merge it".
3. **Add one layer at a time:** opinions, then skills, then gates.
4. **Ablate.** Remove one written opinion at a time. Keep those that change outcomes; delete those that only cost tokens.
5. **Trap it.** Add underspecified and impossible tasks, and score whether it asks instead of guessing.

[`claude plugin eval`](https://code.claude.com/docs/en/plugin-evals) scores cases with and without a plugin, so it fits steps 2 to 4.

### Building blocks

- [Skills](https://code.claude.com/docs/en/skills), [subagents](https://code.claude.com/docs/en/sub-agents) and [plugins](https://code.claude.com/docs/en/plugins)
- [Hooks](https://code.claude.com/docs/en/hooks-guide), [permission modes](https://code.claude.com/docs/en/permission-modes) and [sandboxing](https://code.claude.com/docs/en/sandboxing). Use a container or VM for unattended runs.
- [Headless runs](https://code.claude.com/docs/en/headless) and [scheduled tasks](https://code.claude.com/docs/en/routines). Check what `--bare` skips before relying on it: it leaves out skills, hooks and CLAUDE.md.
- [Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview)

### Task sets to borrow from

- [SWE-rebench](https://huggingface.co/datasets/nebius/SWE-rebench): Python issue and pull request pairs, CC BY 4.0.
- [SWE-bench-Live](https://github.com/microsoft/SWE-bench-Live): fresh tasks, and tooling to build more.
- [Harbor](https://github.com/harbor-framework/harbor): run an agent on your own benchmark.
- [MergeReady-Bench](https://arxiv.org/abs/2612.02506): asks whether a solved task is also mergeable. Only the abstract was checked.

## Sources

Gathered on 27 December 2026 through summaries. Read each before quoting a number.

### Studies

- [METR's 2025 trial](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/): experienced developers were slower with AI while believing they were faster. Small sample, early tools.
- [METR's 2026 update](https://metr.org/blog/2026-02-24-uplift-update/): weak evidence, with intervals that include zero.
- [Evaluating AGENTS.md](https://arxiv.org/abs/2602.11988): no general success gain from context files, and higher cost.
- [SkillsBench](https://arxiv.org/abs/2602.12670): curated skills helped; an [earlier version](https://arxiv.org/html/2602.12670v1) found self-generated ones did not. A reason to write your own judgement yourself.
- [Many SWE-bench-passing changes would not be merged](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/)
- [A study of 802 developers](https://arxiv.org/abs/2607.01904): more pull requests, and more review load. One company, not randomised.

### Practice from others

- Anthropic on [harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents), [harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps) and [auto mode](https://www.anthropic.com/engineering/claude-code-auto-mode)
- [Spotify on feedback loops](https://engineering.atspotify.com/2025/12/feedback-loops-background-coding-agents-part-3) and [Stripe on Minions](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2)
- [Writing a good CLAUDE.md](https://www.humanlayer.dev/blog/writing-a-good-claude-md) and [context engineering for coding agents](https://martinfowler.com/articles/exploring-gen-ai/context-engineering-coding-agents.html)
- [Vercel's evals of AGENTS.md against skills](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals)
- [Expo's month with Claude Code](https://expo.dev/blog/what-our-web-team-learned-using-claude-code-for-a-month)

### The sceptics

- [Zechner, Thoughts on slowing down](https://mariozechner.at/posts/2026-03-25-thoughts-on-slowing-the-fuck-down/): errors compound without a human bottleneck.
- [Ronacher, The Coming Loop](https://lucumr.pocoo.org/2026/6/23/the-coming-loop/): unattended loops produce defensive, complex code.
- [Osmani, Software factories](https://addyosmani.com/blog/software-factories/): comprehension debt.

### Angles that seem open

- Which of your written opinions change outcomes, measured by removing them.
- Whether the agent knows when to stop.
- What happens when an opinion goes stale. Two preprints ([one](https://arxiv.org/abs/2610.30571), [two](https://arxiv.org/abs/2611.27112), abstracts only) suggest agents follow stale files, and that rules in files are advice while gates are enforcement.
