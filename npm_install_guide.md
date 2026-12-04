# npm Install Guide

This project uses **npm workspaces**. The root `package.json` declares `client` and `server` as workspaces, so a single `npm install` from the root handles all three packages at once.

## First-time setup / fresh reinstall

Run this from the **project root**:

```bash
npm install
```

That's all. npm reads `package.json` from the root, `client/`, and `server/` simultaneously, resolves all dependencies, and produces one unified `package-lock.json` at the root.

If you need a completely clean reinstall (e.g. after a merge conflict in `package-lock.json`, or something is broken):

```bash
rm -rf node_modules package-lock.json
npm install
```

Do **not** delete `node_modules` or `package-lock.json` inside `client/` or `server/` - those are ignored by workspaces and don't need to be touched.

## How npm install resolves client and server automatically

When workspaces are configured, npm treats `client/` and `server/` as part of the same dependency graph. Running `npm install` from the root:

1. Reads all three `package.json` files (root, client, server)
2. Hoists shared dependencies up to `root/node_modules` where possible (e.g. if both client and server use the same version of a package, it's installed once)
3. Anything that can't be hoisted (e.g. version conflicts) gets installed inside the relevant workspace's own `node_modules`
4. Symlinks `client` and `server` into `root/node_modules` so npm can reference them by name

The result is one `root/node_modules` folder and one `root/package-lock.json` that covers everything.

## Installing new packages

**Root-level only (build tools, shared dev tooling):**
```bash
npm install <package>
```

**Into client specifically:**
```bash
npm install <package> -w client
```

**Into server specifically:**
```bash
npm install <package> -w server
```

**As a dev dependency:**
```bash
npm install <package> -w client --save-dev
```

Always install packages into the workspace that actually uses them. Never install React packages (react, react-dom, react-router-dom, etc.) at the root - doing so can result in duplicate copies of React being loaded, which causes runtime hook errors. THIS IS AN ISSUE WE HAD AND SPENT AN HOUR DEBUGGING! 
