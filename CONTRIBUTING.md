# Contributing

## Branch discipline

`main` is the version we could show at the museum tomorrow. Nobody commits to it directly.

1. Update your local main:
   ```bash
   git checkout main && git pull
   ```
2. Branch off it. Name the branch after what it does:
   ```bash
   git checkout -b feature/math-content
   ```
   | Prefix | For |
   | --- | --- |
   | `feature/` | new things (`feature/math-content`, `feature/nature-gallery`) |
   | `fix/` | bugs (`fix/sam-mobile-tap`) |
   | `design/` | visual and palette work (`design/ucla-shades`) |
   | `docs/` | README, roadmap, notes |
3. Commit small and often. Push your branch:
   ```bash
   git push -u origin feature/math-content
   ```
4. Open a pull request into `main`, fill in the template, and ask one teammate to review.
5. Merge once it's approved and the **Build** check is green. Delete the branch after.

## Keeping your branch current

When `main` moves while you're working, bring it into your branch. Don't force-push over other people's work:

```bash
git fetch origin
git merge origin/main
```

If you hit conflicts, an AI assistant (Claude Code, Codex) is good at resolving them file by
file. Ask it to *explain* each conflict and keep both sides' intent. Never resolve a conflict
with `--force` or by deleting someone else's changes.

## Who owns what

- **Lens and UI** (Winxon): `src/pages/index.astro`, `src/components/*`
- **Math and education** (Chenchen): `src/pages/learn.astro`, plus any new `src/components/learn/*`

Touching someone else's area is fine. Mention it in the PR so they can review.

## Before you open a PR

- `npm run build` passes locally
- You checked the page in a browser, including at phone width
- New colours come from the tokens in `src/styles/global.css`, not hard-coded hex
