# Contributing

Thanks for your interest in improving the Telegram Website Generator!

## Getting started

1. Fork and clone the repo.
2. `npm install`
3. `cp .env.example .env` — the defaults run everything on offline **mock**
   providers, so you can develop without any API keys. Add
   `TELEGRAM_BOT_TOKEN` if you want to talk to a real bot.
4. `npm run start:dev`

See the [README](README.md) for the full setup and the
[architecture doc](docs/ARCHITECTURE.md) for how the pipeline fits together.

## Before you open a PR

Run the checks locally — they must pass:

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint --fix
npm test            # unit tests
npm run build       # compile to dist/
```

## Guidelines

- **Never commit secrets.** `.env` is gitignored; keep real credentials out of
  code, tests, and commit messages. Add new config as placeholders in
  `.env.example`.
- Keep changes focused and match the surrounding code style (Prettier +
  ESLint are configured).
- New provider integrations should follow the existing provider-agnostic
  pattern and fall back cleanly to the mock provider.
- Add or update tests (`*.spec.ts`) for behavioural changes.

## Reporting bugs and requesting features

Open an issue describing the problem or proposal, with steps to reproduce
where relevant.

## License

By contributing, you agree that your contributions will be licensed under the
[MIT License](LICENSE).
