---
title: "Your eval is a noisy render"
date: 2026-12-27
summary: "Running an LLM eval once is like rendering a scene with a handful of samples. What path tracing taught me about variance, error bars and swapping models."
draft: true
tags: [llm, evals, statistics, raytracing]
---

> Working draft. Lines in **[brackets]** are for you to write. Everything from "Notebook plan" down is preparation, to delete before publishing.

## The grainy image

**[Open with a low-sample render from your path tracer beside a converged one. Then: the last time one eval run changed a decision, or nearly did.]**

## The mapping, stated carefully

One run over n questions is not "one sample per pixel". The closer mapping:

| Rendering | Eval |
|---|---|
| Pixel | One question |
| Samples per pixel | Repeat runs of that question |
| Which pixels you rendered | Which questions you picked |
| A biased sampler | A biased judge |

<Diagram name="noise" />

With n questions and K runs each, the variance of the mean score splits in two:

```text
Var(score) = Var_question / n  +  Var_run / (n × K)
```

Raising K only shrinks the second term. **[Say what this changed about how you would spend an eval budget.]**

## Comparing two models

Score both on the same questions and work with the per-question difference. In the snippet below, the two separate intervals overlap while the paired difference excludes zero. **[Use your own notebook result as the figure.]**

## When the grader is a model

**[What your judge got wrong, with one real example from the public data.]**

## What I do now

**[Three or four rules you actually follow.]**

## Notebook plan

A free Colab or Kaggle GPU should be enough; the runtime has not been measured.

Models: [Qwen2.5-1.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct) and [SmolLM2-1.7B-Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-1.7B-Instruct), both Apache-2.0. Save every raw output to CSV.

1. **Convergence.** K = 10 at temperature 0.7. Plot the score spread against n and K, and find the floor that K cannot beat.
2. **Model swap.** Compare paired and unpaired intervals.
3. **A/A test.** Run a model against itself and count the false wins.
4. **Determinism.** Greedy decoding at batch sizes 1, 8 and 32; diff the outputs. Report it even if nothing changes.
5. **Judge.** Take 100 human-rated pairs, judge each 11 times in both answer orders, and report flip rate and agreement with humans.
6. **Variance reduction.** Score the option probabilities instead of sampling an answer.

### Data

| Call | Rows | Licence |
|---|---|---|
| `load_dataset("cais/mmlu", "high_school_physics", split="test")` | 151 | MIT |
| `load_dataset("openai/gsm8k", "main", split="test")` | 1319 | MIT |
| `load_dataset("allenai/ai2_arc", "ARC-Challenge", split="test")` | 1172 | CC BY-SA 4.0 |
| `load_dataset("lmsys/mt_bench_human_judgments", split="human")` | 3355 | CC BY 4.0 |

The last one has items with more than one human vote, so you can compare judge-to-human agreement with human-to-human agreement.

### Starter cell (simulated scores, no model needed)

```python
import numpy as np

rng = np.random.default_rng(0)
n, K = 200, 5
p = rng.beta(2, 1, n)
A = rng.binomial(1, p, (K, n)).T
B = rng.binomial(1, np.clip(p + 0.04, 0, 1), (K, n)).T

def boot_ci(x, reps=10_000):  # resample whole questions
    idx = rng.integers(0, len(x), (reps, len(x)))
    return np.percentile(x[idx].mean(1), [2.5, 97.5])

a, b = A.mean(1), B.mean(1)
d = b - a
for name, x in [("A", a), ("B", b), ("B-A", d)]:
    print(name, x.mean().round(3), boot_ci(x).round(3))

paired = d.std(ddof=1) / np.sqrt(n)
unpaired = np.sqrt(a.var(ddof=1) / n + b.var(ddof=1) / n)
print(round(paired, 3), round(unpaired, 3))
```

### Formulas

- Proportion: `SE = sqrt(p(1-p)/n)`
- Paired: `d_i = b_i - a_i`, `SE = sd(d)/sqrt(n)`
- Monte Carlo: `SE = σ/sqrt(N)`, so four times the samples halves the noise
- Sample size (80% power, 5% level): `n ≈ 7.85 × Var(d) / δ²`

## Sources

Gathered on 27 December 2026. Most papers were checked at abstract level only: read each one before quoting a number.

### Papers

- [Miller, Adding Error Bars to Evals](https://arxiv.org/abs/2411.00640): standard errors, clustered errors, paired differences, power analysis. Start here.
- [Bowyer et al., Don't Use the CLT in LLM Evaluations](https://arxiv.org/abs/2503.01747): normal-approximation intervals under-cover at small n. It disagrees with Miller there, which is a good thing to discuss.
- [Card et al., With Little Power Comes Great Responsibility](https://arxiv.org/abs/2010.06595): underpowered comparisons in NLP.
- [Atil et al., Non-Determinism of "Deterministic" LLM Settings](https://arxiv.org/abs/2408.04667): accuracy moves between runs even with fixed seeds.
- [Wang, Measuring all the noises of LLM Evals](https://arxiv.org/abs/2512.21326): separates prediction noise from question-sampling noise.
- [Heineman et al., Signal and Noise](https://arxiv.org/abs/2508.13144): some benchmarks separate models far better than others.
- [Haldar and Hockenmaier, Rating Roulette](https://aclanthology.org/2025.findings-emnlp.1361): LLM judges are inconsistent with themselves.
- [Yagubyan, The Coin Flip Judge?](https://arxiv.org/abs/2606.13685): pairwise verdicts flip between trials. Single author, limited model set.

### What has already been written

- [Thinking Machines, Defeating Nondeterminism in LLM Inference](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/)
- [Verne, an A/A test on GSM8K](https://blog.vernesystems.com/llm-regression-noise-aa-test): the closest to experiment 3.
- [Indeed, Bootstrap confidence intervals for LLM evaluation](https://engineering.indeedblog.com/blog/2026/07/bootstrap-confidence-intervals-for-llm-evaluation/)
- [Wolfe, Applying Statistics to LLM Evaluations](https://cameronrwolfe.substack.com/p/stats-llm-evals)
- [TensorZero, noisy evaluators are still useful](https://www.tensorzero.com/blog/even-very-noisy-llm-evaluators-are-useful-for-improving-ai-agents/)
- [Shirley, Ray Tracing: The Rest of Your Life](https://raytracing.github.io/books/RayTracingTheRestOfYourLife.html)

The phrase "Monte Carlo evaluation" is [already used](https://aclanthology.org/2025.findings-emnlp.500.pdf). A quick search found no one framing it through rendering, which does not prove nobody has.
