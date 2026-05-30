# Privacy Checklist

Before running MergeCost in a real repository:

- [ ] Add `.mergecost/` to `.gitignore`
- [ ] Use a GitHub token with read-only permissions
- [ ] Do not use `--include-raw` unless debugging locally
- [ ] Inspect generated sessions file before sharing
- [ ] Confirm sessions file does not contain prompts or code
- [ ] Use local dashboard for review
- [ ] Do not commit generated reports unless intended
