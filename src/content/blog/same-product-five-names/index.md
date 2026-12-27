---
title: "Same product, five names"
date: 2026-12-27
summary: "Matching a messy inventory against public medical device recalls, and finding out where keyword search, vector search and an LLM judge each fail."
draft: true
tags: [entity-resolution, search, llm, evals]
---

> Working draft. Lines in **[brackets]** are for you to write. Everything from "Practice plan" down is preparation, to delete before publishing. Use only public and synthetic data: this is close to work you do for your employer, so leave out internal numbers and designs, and check what they allow.

## The problem

**[One inventory row and the recall notice it should match, written five different ways.]**

<Diagram name="matching" />

## Four ways to match

**[Your results for BM25, vectors, hybrid, and hybrid with a judge, broken down by kind of noise. The breakdown is the point: one overall score hides it.]**

## The lot numbers nobody embeds

Recall notices keep lots and serials as free text. In the newest 1,000 device enforcement reports of 2026, checked on 27 December, `code_info` had a median of 197 characters, a 95th percentile of about 18,000 and a maximum of 32,600. **[Show what your embedding model silently cut off.]**

## Judging the judge

**[Where it agreed with your labels, where it did not, and how often it should have said "none".]**

## What I would ship

**[Your recommendation, and what you would still send to a person.]**

## This has been tried

Say so early, and say what you add. [RecallTrace](https://github.com/hxlvvm/RecallTrace) is the closest: ID lookup, BM25 with fuzzy matching, LLM extraction of lot scope and a synthetic inventory. Also see [recall-match](https://github.com/rbbtz/recall-match), [Reclaro](https://github.com/lakshmi-bhuvana/reclaro) and [RecallRadar](https://github.com/princejsps12-ux/recallradar).

From a limited search, these looked under-covered:

- The four-way comparison, split by kind of noise.
- What long code lists do to embeddings.
- Honest scoring: missed recalls and abstentions, not only F1.

## Practice plan

1. **Pull notices** with the cell below.
2. **Make an inventory.** Sample products from AccessGUDID, then add noise: typos, aliases, a dropped model number, a mangled catalogue number. Keep the true answer and the kind of noise.
3. **Split by `event_id`.** 78% of those 1,000 rows share one with another row, so a random split leaks.
4. **Retrieve.** [bm25s](https://github.com/xhluca/bm25s) and a sentence-transformers model, then fusion. Report recall at 1, 5 and 20.
5. **Judge** the top candidates, with "none of these" allowed.
6. **Score** missed recalls, false alarms and abstentions for each kind of noise.

Do not let one model both write the noise and judge the matches.

### Starter cell

```python
import requests, pandas as pd

def pull(endpoint, **params):
    r = requests.get(f"https://api.fda.gov/device/{endpoint}.json", params=params, timeout=30)
    r.raise_for_status()
    return pd.DataFrame(r.json()["results"])

enf = pull("enforcement", search="report_date:[20260101 TO 20261231]",
           sort="report_date:desc", limit=1000)
nums = " ".join(f'"{n}"' for n in enf.recall_number.head(20))
rec = pull("recall", search=f"product_res_number:({nums})", limit=100)
matched = enf.merge(rec, left_on="recall_number", right_on="product_res_number",
                    suffixes=("", "_recall"))
print(enf.shape, len(matched))

length = enf.code_info.fillna("").str.len()
print(length.median(), length.quantile(0.95), length.max())
```

The useful text fields are `product_description`, `code_info`, `recalling_firm` and `reason_for_recall`. There is no separate lot or model field. Dates are `YYYYMMDD` in enforcement and `YYYY-MM-DD` in recall.

### Data

| Source | What it gives | Terms |
|---|---|---|
| [openFDA enforcement](https://open.fda.gov/apis/device/enforcement/) and [recall](https://open.fda.gov/apis/device/recall/searchable-fields/) | The notices | [CC0](https://open.fda.gov/license/), except GMDN terms |
| [AccessGUDID downloads](https://accessgudid.nlm.nih.gov/download) | Device names and model numbers for the inventory | [Attribution requested](https://accessgudid.nlm.nih.gov/terms) |
| [EntityMatching](https://huggingface.co/datasets/lighteval/EntityMatching) (`Abt_Buy`, `Amazon_Google`) | A warm-up with labels | No licence stated |
| [WDC Products](https://webdatacommons.org/largescaleproductcorpus/wdc-products/) | Hard cases and unseen products | No licence stated |

openFDA allows [240 requests a minute and 1,000 a day without a key](https://open.fda.gov/apis/authentication/), and [`search_after` pages past 25,000](https://open.fda.gov/apis/paging/).

## Sources

Gathered on 27 December 2026. Papers were checked at abstract level only.

### Papers

- [Entity Matching using Large Language Models](https://arxiv.org/abs/2310.11244): zero and few-shot models can rival fine-tuned ones.
- [Match, Compare, or Select?](https://arxiv.org/abs/2405.16884): choosing among candidates beats separate yes or no questions. It shapes the judge step.
- [Pre-trained Embeddings for Entity Resolution](https://arxiv.org/abs/2304.12329): a comparison across many datasets.
- [An Analysis of Fusion Functions for Hybrid Retrieval](https://arxiv.org/abs/2210.11934): a tuned weighted sum can beat rank fusion. A good thing to test.
- [Reciprocal Rank Fusion](https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf): the original.
- [Judging LLM-as-a-Judge](https://arxiv.org/abs/2306.05685): position and verbosity biases.
- [Large language models can accurately predict searcher preferences](https://arxiv.org/abs/2309.10621): model relevance labels, and how prompt wording moves them.

### Articles and docs

- [Splink](https://moj-analytical-services.github.io/splink/index.html): a probabilistic baseline. Split the text into fields first.
- [Qdrant on hybrid search](https://qdrant.tech/documentation/search-tuning/hybrid-search/)
- [Sentence Transformers, retrieve and re-rank](https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html)
- [Hamel Husain on building an LLM judge](https://hamel.dev/blog/posts/llm-judge/)
- [Eugene Yan on LLM evaluators](https://eugeneyan.com/writing/llm-evaluators/)
