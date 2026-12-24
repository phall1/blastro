# Blastro

A web framework written in [Blood](https://github.com/anomalyco/blood). Pages are typed functions. Interactive parts are WebAssembly. There is no Node, no `node_modules` and no JavaScript framework.

The Blood Institute, a site that opens up one small Blood program, is in [`site/`](site). We are redesigning it, so [blood.institute](https://blood.institute) shows only a heart for now.

> Early and experimental. Blood is pre-alpha, and so is this. Static sites only, for now.

## A page

```html
---
let notes = blastro.Site.entries("notes")
---
<Layout title="My site">
  <Counter client:visible n={3}/>
  {#for note in notes}
    <a href={"/notes/${note.slug}/"}>{note.field("title")}</a>
  {/for}
</Layout>
```

A missing prop, a misspelt method or an unclosed tag fails the build, at the line you wrote:

```text
[check] rejected missing_struct_field: title at src/pages/404.blastro:1
src/pages/index.blastro:7:3: `<ul>` is never closed
```

So does an internal link that goes nowhere.

## An island

```html
---
state { n: i64 = 0 }

@derive(std.Json)
enum Msg { Less, More }

fn on(mut s: State, msg: Msg) {
    match msg {
        .Less => s.n -= 1
        .More => s.n += 1
    }
}
---
<button on:click={.Less}>-</button> {s.n} <button on:click={.More}>+</button>
```

The same file draws the HTML at build time and runs in the browser. A step is a pure function: state and message in, next state and HTML out. That's why every island can rewind: `document.querySelector("b-island").rewind()`.

Load one with `client:load`, `client:idle` or `client:visible`. All the islands on a site share one WebAssembly file. A page without islands ships no script from Blastro.

## Start

You need Linux or macOS, [Blood](https://github.com/anomalyco/blood#get-started) 0.0.22, Clang and `wasm-ld`. Clang 21 works. Clang 18 is too old for islands.

```sh
git clone https://github.com/phall1/blastro && cd blastro
blood build blastro.cli.main -o build/blastro
./build/blastro new my-site
./build/blastro dev my-site
```

| Command | What it does |
|---|---|
| `blastro dev DIR` | serves the site and reloads when a file changes |
| `blastro build DIR` | writes `DIR/dist`, ready for any static host |
| `blastro check DIR` | builds and checks links without touching `dist` |
| `blastro routes DIR` | lists pages, components and islands as JSON |

## Files

| Path | Becomes |
|---|---|
| `src/pages/about.blastro` | `/about/` |
| `src/pages/notes/[notes].blastro` | one page per file in `content/notes/`, passed as `entry` |
| `src/components/*.blastro` | components, with `props { .. }` and `<slot/>` |
| `src/islands/*.blastro` | islands |
| `src/programs/NAME.blood` | your own Blood program, compiled to `/_b/NAME.wasm` |
| `src/**/*.blood` | other Blood of yours, in `namespace site` (`islands` under `src/islands/`) |
| `src/styles/*.css` | global styles; a `<style>` in a component only affects that component |
| `content/NAME/*.md` | a collection: flat `key: value` front matter, then Markdown |
| `public/` | copied as is |

A program is `namespace NAME`, exports functions called `NAME_*`, and may ask the page for functions called `page_*`. A page loads it with a script of its own. `blastro.Site.source("NAME", "beat")` gives a page the highlighted source of `fn beat`, without lines that end in `// hide`, and the build fails if there is no such function.

In markup: `{value}` is escaped, `{@html value}` isn't, `?name={bool}` adds or drops an attribute, and `{#if}`, `{:else}`, `{#for}` and `{#let}` do what they say. In an island, `on:EVENT={.Msg}` sends a message, `on:every-1000={.Tick}` sends one each second, and `blastro.VALUE` stands for an input's text.

## Not here yet

Server rendering, forms and sessions, image resizing, RSS and sitemaps, typed front matter, editor support, and npm packages. Every build renders every page.

## How it fits together

- [`packages/compiler`](packages/compiler): `.blastro` text to Blood source, with a line map. Pure.
- [`packages/runtime`](packages/runtime): escaped HTML and the island protocol. Pure, and small because browsers download it.
- [`packages/site`](packages/site): Markdown, highlighting and writing pages.
- [`packages/cli`](packages/cli): the command, the dev server, and the one JavaScript file that puts an island's HTML on the page.

```sh
blood test packages/compiler packages/runtime packages/site
```

MIT licensed.
