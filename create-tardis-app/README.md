# create-tardis-app

Create a Tardis TS app.

```sh
npx create-tardis-app my-app
```

The initializer downloads `@devansharora18/tardis-ts@alpha` and forwards the
options to `tardis-ts create`.

```sh
npx create-tardis-app my-app --template form --platform both --yes
npx create-tardis-app my-app --template sheet --styling tailwind --yes
```

Templates: `counter`, `form`, `sheet`.

The generated app contains `AGENTS.md` and `CLAUDE.md`. Read the full guide in
`docs/llms-full.txt` inside the installed Tardis TS package.

Requires Node.js 22 or newer.
