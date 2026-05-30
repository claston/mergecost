# MergeCost Demo Script

## Goal

Show how MergeCost answers: how much did each PR cost in AI?

## Steps

1. Show landing headline: `AI cost per pull request.`
2. Explain the problem: teams know usage volume, but not cost per shipped PR.
3. Run branch-level demo:

```bash
npx mergecost scan --input ./samples/demo-sessions.json --since 30d
```

4. Generate PR cost demo JSON:

```bash
npx mergecost pr-cost --input ./samples/demo-sessions.json --repo demo/mergecost --since 30d --format json
```

5. Open dashboard:

```bash
npx mergecost dashboard
```

6. Load demo report.
7. Highlight:
- Total AI spend
- Cost per merged PR
- Unmerged AI spend
- Most expensive PR
- Attribution confidence

8. Ask: would this be useful with your real repos?
