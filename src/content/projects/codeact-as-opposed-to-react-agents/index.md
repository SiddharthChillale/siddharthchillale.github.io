---
title: "CORA - exercise in CodeAct"
date: "2026-12-10T17:56:00.000Z"
summary: "\"What if I build something to replace Amazon Q?\""
draft: false
links:
  - kind: repo
    url: "https://github.com/SiddharthChillale/cloud-operations-reasoning-agent"
cover:
  image: "./images/CORA_HERO.png"
  alt: "Do it in one go"
  caption: "Agent executes code instead of calling tools"
---

## The idea

"What if I build something to replace Amazon Q?"

"(scoffs) you think you can build better than Amazon?"

"Bet."

This is a conversation I had had with my colleague and friend. For an internal hackathon, where we had to come up with ideas for an AI-based product, I decided that I will build an agent that aims to be more efficient and more capable than what Amazon had deployed on their AWS console - Amazon Q. At the time when it was released, Amazon Q really failed me, as a developer, in figuring out what were the exact issues in my aws infrastructure. Common problems like figuring the networking, checking cloudwatch logs, or checking security group rules would fail in Amazon Q and that too after spending a ton of time running in loops.

I had recently read about Code-Action as an alternative Agent Pattern as opposed to ReAct (Reason-Action), so I decided to give it a try by building an agent that would write executable python code to figure out issues in my AWS infra. I named it **CORA** (Cloud Operations Reasoning Agent).

When I ask why an AWS resource is unreachable, the answer rarely comes from one API call. I need to inspect the resource, follow identifiers it returns, and check related configuration. With a ReAct loop built around JSON tool calls, the model chooses a tool, sends arguments, reads the result, then chooses another tool. That works, but the model has to re-enter the loop for every hop, which meant that every tool call are two LLM calls. one for requesting a tool-call and the other is to inspect the results of the tool call. Now imagine scaling this for every tool call. Tool calling is therefore adding latency, increasing token-usage exponentially, potentially polluting the context window if any of the tool call fails.

CodeAct, described in the February 2024 paper [“Executable Code Actions Elicit Better LLM Agents”](https://arxiv.org/abs/2402.01030), offers a different action format: let the model write executable Python. A single action can call several APIs, hold intermediate values, loop through results, and branch on what comes back. For AWS investigation, that feels closer to the task: the agent can express the lookup as a small program rather than a sequence of disconnected tool selections.

The practical appeal is fewer trips through the model. If three independent checks can run in one code action, we avoid spending separate turns asking the model to format each call and interpret each result before moving on. That can reduce token use, especially the repeated prompt and tool descriptions around each call. I have not benchmarked the savings in this repository, so I treat it as a design advantage to measure, not a number to claim.

## How it works

### Code is the action

CORA uses smolagent’s `CodeAgent` with an AWS-focused prompt. The model can write Python that uses the python library for aws - `boto3`, inspect live observations, and decide which calls to make next. The prompt asks it to batch independent checks and keep dependent lookups separate when a later call needs an identifier returned by an earlier one.

![tool calling vs executable code](./images/code_vs_text_json_compare.png)

Modal is important here because it gives generated code a place to run outside the API process. The code-execution happens in a sandboxed environment remotely with the dependencies and AWS credentials it needs. The agent proposes code - chaining different calls, handling exceptions in the code; the sandbox executes it and returns the output sanitised as per the code details. That boundary is what makes “let the model write a program” a workable architecture choice rather than an invitation to run model-generated Python inside the web server.

It also gives us a useful way to think about identity. AWS credentials belong to the sandbox environment, supplied through a Modal secret, rather than being attached to the agent as a durable identity. The agent is the planner that requests an action; the code running in the sandbox is where AWS access is actually available. This is not a full security solution by itself—the secret’s IAM permissions still define what the code can do—but it keeps credentials and execution capability at a deliberate boundary.

### Chained tools in a single action

Here is the shape of an action in pseudocode. The point is that the model can express control flow and reuse results inside one execution:

```python
import boto3
aws = boto.session()
instance = aws.describe_instance(instance_id)
security_groups = aws.describe_security_groups(instance.security_group_ids)

for group in security_groups:
    report(group.id, group.ingress_rules)

if instance.subnet_id exists:
    subnet = aws.describe_subnet(instance.subnet_id)
    route_table = aws.find_route_table(subnet)
    report(route_table.routes)
```

A conventional tool-calling agent can make the same calls, but usually crosses the model boundary between them. CodeAct lets the agent compose calls in one action, pass real return values forward, and use ordinary Python control flow. That is where the potential token savings come from: fewer repeated action-selection turns and less repeated tool-call framing. There is still a model turn when the next decision truly requires reasoning over a new observation.

The other half of this design is where the code runs. CORA sends the generated action to the Modal executor, which has boto3 installed and receives aws credentials from its configured secret. The result comes back as an observation for the agent. The agent itself does not need to carry AWS credentials as part of its identity; access is present only in the execution environment for the action.

Smolagent guide on code executing agents: [https://huggingface.co/docs/smolagents/en/tutorials/secure_code_execution](https://huggingface.co/docs/smolagents/en/tutorials/secure_code_execution)

## Tradeoffs

### One way of acting, at the cost of other tools

Code-Act may be good, but connecting other tools for the same agent becomes an issue that would need more engineering. For example, what if I also need to visualise the network diagram, then the sandbox needs tools to draw digram, the agent needs to know how to write code to create diagrams and images through code. What if I want it to also look at my Wispr Flow transcripts and then update my ADO about any significant issues?

All this would need a lot of engineering to make it work through code.

### Fewer model turns, in exchange for generated code

For this project, CodeAct is a compact fit: AWS troubleshooting already involves composing API calls around returned data, and Modal provides a separate runtime for executing those compositions. The trade is straightforward: fewer model-mediated tool hops and a more natural way to chain calls, in exchange for treating generated code, sandbox permissions, and credential scope as core parts of the agent design.

## What I got out of it

Of course, I have not continued using CORA in my day to day, because any coding agent with a properly worded skill can reproduce the codeact locally. Which is how I use it nowadays. I have claude to batch aws cli in a bash script to investigate an issue given the context of my repository which also holds my infrastructure-as-code.

There is another solution that is getting popular and is something I want to try out sometime - CodeMode.
