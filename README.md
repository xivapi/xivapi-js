# xivapi-js

[![npm version](https://badge.fury.io/js/%40xivapi%2Fjs.svg)](https://badge.fury.io/js/%40xivapi%2Fjs)
[![license](https://img.shields.io/github/license/xivapi/xivapi-js.svg)](LICENSE)

A JavaScript library for working with [XIVAPI v2](https://v2.xivapi.com/), providing a source of Final Fantasy XIV game data. It lets you fetch, search, and use FFXIV data easily in a promise-based manner. This package is `ESM`-only; requires Node.js 24+ (No longer supports CommonJS, see this guide on [how to migrate to ESM](https://deno.com/blog/convert-cjs-to-esm)).

If you need help or run into any issues, please [open an issue](https://github.com/xivapi/xivapi-js/issues) on GitHub or join the [Discord](https://discord.gg/MFFVHWC) for support.

## Installation

```sh
npm install @xivapi/js
```

This package supports importing via a CDN instead of using the above terminal command; use the following URL in non-Node.js environments: `https://cdn.jsdelivr.net/npm/@xivapi/js/+esm`.

## Example Usage

```ts
import { Client } from "@xivapi/js";

const xiv = new Client(); // use api defaults
const custom = new Client({ language: "jp" });

type Item = { Name: string }; // optional typings

// Fetch rows and related data that matches
const { data } = await xiv.search<Item>({
  query: 'Name~"gil"', sheets: "Item", fields: "Name"
});

console.log(data.results[0].fields.Name); // "Gil"
```

## Contributing

Thanks for your interest in contributing! We welcome contributions of all kinds, including bug fixes, new features, and documentation improvements.

This package targets ESM on Node.js 24+ and doesn't require `pnpm` to develop – although `pnpm` is recommended for its caching.

1. Fork the repository and create a new branch for your change.
2. Install dependencies (`pnpm install` or your preferred package manager).
3. Make your changes and run the `lint` (`biome check --write`) and `test` (`vitest --coverage`) scripts.
4. Run `build` (`tsdown`) if you want to verify the compiled output before opening a pull request.

## License

This project is licensed under the [MIT License](/LICENSE).
