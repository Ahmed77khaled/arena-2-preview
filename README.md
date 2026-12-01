# X-IDS — Preview Deployment

This repository hosts the **separate live preview** of the X-IDS animated cybersecurity presentation. It is intentionally independent of the approved production site.

## Open the presentation

| Version | Live link | Source |
| --- | --- | --- |
| **Main / approved** | [Open X-IDS](https://ahmed77khaled.github.io/arena-2/) | [`arena-2` · `main`](https://github.com/Ahmed77khaled/arena-2/tree/main) |
| **Preview / experimental** | [Open X-IDS Preview](https://ahmed77khaled.github.io/arena-2-preview/) | [`arena-2` · `chatgpt/phase-08-decision-tree-polish`](https://github.com/Ahmed77khaled/arena-2/tree/chatgpt/phase-08-decision-tree-polish) |

## How it works

The [Deploy X-IDS Preview](https://github.com/Ahmed77khaled/arena-2-preview/actions) GitHub Actions workflow checks out the **review branch from the original repository**, runs `npm ci` and `npm run build`, and publishes the build **only to this repository's GitHub Pages**.

To refresh the preview after a change to the review branch:

1. Open [Actions](https://github.com/Ahmed77khaled/arena-2-preview/actions).
2. Select **Deploy X-IDS Preview**.
3. Choose **Run workflow**, then wait until the deployment succeeds.
4. Refresh the [preview website](https://ahmed77khaled.github.io/arena-2-preview/).

**No merge into `main` is needed.** This repository does not change the main presentation or its deployment.

## Code review

[Compare the review branch against `main`](https://github.com/Ahmed77khaled/arena-2/compare/main...chatgpt/phase-08-decision-tree-polish).

### تذكير سريع

- **الموقع الأساسي**: النسخة المعتمدة للبرزنتيشن.
- **المعاينة**: لتجربة تغييرات ChatGPT قبل عمل Merge.
- بعد كل تعديل على برانش المراجعة، شغّل **Deploy X-IDS Preview** من تبويب Actions لتحديث رابط المعاينة.

### Latest requested preview build

Source branch commit: [`f1f39b6`](https://github.com/Ahmed77khaled/arena-2/commit/f1f39b6d1e2c91b7469dcc6d209a0e4b7573c746) — Phase 09 / Slide 13 Random Forest: five animated trees, illustrative majority voting and the XGBoost transition question. Review-branch only; approved main unchanged.
