---
title: "Onboarding agent: verified sub-agents and one path to a human"
date: 2026-12-27
summary: "A practice build of a multi-agent seller onboarding flow on LangGraph and Amazon Bedrock AgentCore, where code verifies each sub-agent and only the orchestrator asks a person."
draft: true
tags: [agents, langgraph, agentcore, human-in-the-loop]
---

> Working draft of a fictional scenario: a small electronics marketplace and made-up sellers. The code is in the `onboarding-agent-draft` folder and runs offline with a scripted model. It has not been deployed. Delete the working notes before publishing.

## The idea

Onboarding a new seller is several different jobs: check the business, import their products, set their terms, open the shop. Most of it is routine, and a few cases need a person. **[Why you wanted to build this.]**

## How it works

<Diagram name="system" />

Each sub-agent owns a pack: a skill, its own tools and a verifier.

<Diagram name="pack" />

## Tradeoffs

### Code decides whether a step passed

A sub-agent's "done" is not evidence. Each verifier reads the saved data. The price is writing the rules twice in places: once as guidance in the skill, once as code.

### Only the orchestrator asks a person

Sub-agents return `needs_human` and finish. LangGraph re-runs the interrupted node from the top on resume, so pausing deep inside a sub-agent means thinking about what runs twice. Escalating at the top keeps that to one read-only tool. The cost: a sub-agent cannot ask a question halfway and carry on with its own context.

### An approval covers the reasons shown, nothing else

It is stored against those exact reasons. If the data changes enough to change them, the person is asked again. A real system should tie it to the underlying data as well.

### Multi-agent, although the steps run in order

The split buys separate tools and verifiers. It does not buy speed, and research suggests multi-agent setups can do worse on sequential work. **[Compare against one agent with all the tools, and report what you find.]**

## What I got out of it

**[Your takeaways after running it with a real model.]**

## Working notes

### Next steps

1. Run it with Claude on Bedrock and record where the offline script flattered it.
2. Write more sellers, with gold answers: clean, doubtful and hostile.
3. Score pass^k, the share of sellers handled correctly in every one of k runs.
4. Deploy it as a fourth stage of the lab.
5. Replace the made-up data with the public sets below.

Change before a deployment: review state must outlive a redeploy, and the server must check who is approving.

### Data

| Step | Source | Licence |
|---|---|---|
| Business | [GLEIF LEI API](https://api.gleif.org/docs) | [CC0](https://www.gleif.org/en/meta/lei-data-terms-of-use) |
| Screening | [UK Sanctions List](https://www.gov.uk/government/publications/the-uk-sanctions-list) | Open Government Licence v3 |
| Screening | [OFAC SDN list](https://ofac.treasury.gov/sanctions-list-service) | free download, no licence stated |
| Column mapping | [Valentine](https://zenodo.org/records/5084605) and [its library](https://github.com/delftdata/valentine) | CC BY 4.0, Apache-2.0 |
| Listings | [Amazon Berkeley Objects](https://amazon-berkeley-objects.s3.amazonaws.com/index.html) | CC BY 4.0 |
| Go-live recall check | [CPSC recalls API](https://www.cpsc.gov/Recalls/CPSC-Recalls-Application-Program-Interface-API-Information) | no terms stated |
| Agent evaluation | [tau2-bench](https://github.com/sierra-research/tau2-bench), retail domain | MIT |

Avoid for this: [OpenSanctions](https://www.opensanctions.org/licensing/) is non-commercial without a paid licence, and the [Open Icecat licence](https://iceclog.com/open-content-license-opl/) bars machine learning use. I found no public seller onboarding dataset, so write the sellers and gold labels yourself.

### AgentCore pieces to add

- [Runtime](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agents-tools-runtime.html): sessions have [idle and lifetime limits](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-lifecycle-settings.html), so a long review needs state stored outside them.
- [Gateway](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/gateway.html): expose the tools over MCP.
- [Memory](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/memory.html), with a [LangGraph checkpointer](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/memory-integrate-lang.html). Test interrupt and resume with it, which is unverified.
- [Policy](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy.html): rules enforced on Gateway calls. [Temporal policies](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy-temporal.html) can require an approval before an action, within a 24 hour window. A good post on its own.
- [Identity](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/identity.html), [Evaluations](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/evaluations.html) and [Observability](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/observability.html)

### LangGraph behaviour to know

- [Interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts): the node restarts from the top on resume.
- [Subgraphs](https://docs.langchain.com/oss/python/langgraph/use-subgraphs) and [sub-agents as tools](https://docs.langchain.com/oss/python/langchain/multi-agent/subagents)

### Reading

- [Anthropic's multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system): large gains on research, at a large token cost.
- Cognition, [Don't Build Multi-Agents](https://cognition.com/blog/dont-build-multi-agents) and the [follow-up](https://cognition.com/blog/multi-agents-working)
- [Single agents against multi-agent on multi-hop reasoning](https://arxiv.org/abs/2604.02460)
- [Scaling agent systems](https://arxiv.org/abs/2512.08296): gains on decomposable tasks, losses on sequential ones.
- [Why multi-agent systems fail](https://arxiv.org/abs/2503.13657)
- [Act or escalate?](https://arxiv.org/abs/2604.08588) and [Oversight has a capacity](https://arxiv.org/abs/2606.08919), on when to ask a person

Papers were checked at abstract level only.
