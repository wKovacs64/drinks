# Changelog

## [5.3.2](https://github.com/wKovacs64/drinks/compare/v5.3.1...v5.3.2) (2026-12-26)


### Bug Fixes

* **admin:** report server errors while saving or deleting a Drink ([#520](https://github.com/wKovacs64/drinks/issues/520)) ([2019cb7](https://github.com/wKovacs64/drinks/commit/2019cb749ee3acbd930085f4027318b5019973d1))
* limit purge and image deletion to 5 seconds ([#514](https://github.com/wKovacs64/drinks/issues/514)) ([dfa3794](https://github.com/wKovacs64/drinks/commit/dfa37948b9f822319f5f2f5deec90f78da214915))
* **search:** keep the scroll position when returning to results ([#522](https://github.com/wKovacs64/drinks/issues/522)) ([58d8d7e](https://github.com/wKovacs64/drinks/commit/58d8d7e059136dbce236e837ea51fd8d16e316bb))


### Performance Improvements

* **admin:** cap saved crops at 2048 px ([#513](https://github.com/wKovacs64/drinks/issues/513)) ([d971dae](https://github.com/wKovacs64/drinks/commit/d971dae24247312be3224482365f0cb0e7f33b89))
* bound the Drinks looked up per show_drinks request ([#505](https://github.com/wKovacs64/drinks/issues/505)) ([93aff18](https://github.com/wKovacs64/drinks/commit/93aff18624313a9546f53641e1d58edfbc428a27))
* compress at the origin and vary on Accept-Encoding ([#510](https://github.com/wKovacs64/drinks/issues/510)) ([be9fe4b](https://github.com/wKovacs64/drinks/commit/be9fe4bfa3c3f4812a1113105a8133a0ca33068f))
* keep blur placeholders cached for the process lifetime ([#502](https://github.com/wKovacs64/drinks/issues/502)) ([a131cec](https://github.com/wKovacs64/drinks/commit/a131ceca8ee926ac4d4a21467f51b9887fe04db8))
* limit placeholder fetches to three seconds ([#515](https://github.com/wKovacs64/drinks/issues/515)) ([c4e6989](https://github.com/wKovacs64/drinks/commit/c4e6989bdc47ee7abf8069febf3830aa8253a779))
* load only what MCP tools return ([#518](https://github.com/wKovacs64/drinks/issues/518)) ([ea60a86](https://github.com/wKovacs64/drinks/commit/ea60a86b3175f56a44d05b03cbdeb6ce4c12c9d2))
* request AVIF drink photos at quality 60 ([#511](https://github.com/wKovacs64/drinks/issues/511)) ([d75f8e9](https://github.com/wKovacs64/drinks/commit/d75f8e9a439d1e6661f7f2941e7efbf24383dacb))
* run old-image cleanup and cache purge concurrently ([#503](https://github.com/wKovacs64/drinks/issues/503)) ([3d1c484](https://github.com/wKovacs64/drinks/commit/3d1c4849427eeffbfe6ebcae06b2830c18af37b5))
* stop emitting blur data on picture sources ([#506](https://github.com/wKovacs64/drinks/issues/506)) ([42dbccd](https://github.com/wKovacs64/drinks/commit/42dbccd9b4ade18f07db21aa57b7cc062ced1057))
* tree-shake Zod out of the MCP card script ([#507](https://github.com/wKovacs64/drinks/issues/507)) ([c352ae6](https://github.com/wKovacs64/drinks/commit/c352ae646962e261d30979caf560cbb9d6d82797))

## [5.3.1](https://github.com/wKovacs64/drinks/compare/v5.3.0...v5.3.1) (2026-11-21)


### Bug Fixes

* give each page one h1 and share one not-found page ([#475](https://github.com/wKovacs64/drinks/issues/475)) ([c3a4987](https://github.com/wKovacs64/drinks/commit/c3a4987677660f5a81cd42484d6cfb87433da532))
* scope drink save tracking to its rmx:navigation ([#472](https://github.com/wKovacs64/drinks/issues/472)) ([b4c6d01](https://github.com/wKovacs64/drinks/commit/b4c6d0126b0949c20e51d717e77d2908e48df997))

## [5.3.0](https://github.com/wKovacs64/drinks/compare/v5.2.1...v5.3.0) (2026-11-15)


### Features

* style text selection cream on maroon ([#463](https://github.com/wKovacs64/drinks/issues/463)) ([5e7a441](https://github.com/wKovacs64/drinks/commit/5e7a441153e9c4d6bf97b6c691aa1b0c69a13512))


### Bug Fixes

* **drinks:** sanitize rendered notes HTML to an allowlist ([#461](https://github.com/wKovacs64/drinks/issues/461)) ([1983d09](https://github.com/wKovacs64/drinks/commit/1983d094e42832cc4b2887f087fa30416d9d4dc7)), closes [#460](https://github.com/wKovacs64/drinks/issues/460)

## [5.2.1](https://github.com/wKovacs64/drinks/compare/v5.2.0...v5.2.1) (2026-11-12)


### Bug Fixes

* **cache:** purge Tag pages by the Tag slug they emit ([#454](https://github.com/wKovacs64/drinks/issues/454)) ([9c52e92](https://github.com/wKovacs64/drinks/commit/9c52e92bb635e1e6cbe939879c309d8ee7342d4c))

## [5.2.0](https://github.com/wKovacs64/drinks/compare/v5.1.0...v5.2.0) (2026-11-08)


### Features

* **admin:** save Drink editor through Remix form navigation ([#448](https://github.com/wKovacs64/drinks/issues/448)) ([2f536ec](https://github.com/wKovacs64/drinks/commit/2f536eccaace3bb79a5abe47c292db0e824d2104))
* nonce-based CSP via Remix 3.2.0 csp middleware ([#439](https://github.com/wKovacs64/drinks/issues/439)) ([e1b2d13](https://github.com/wKovacs64/drinks/commit/e1b2d13ee733d859d22e9b2fdf508442fdeaeef7))
* send Strict-Transport-Security header ([#441](https://github.com/wKovacs64/drinks/issues/441)) ([7d3a723](https://github.com/wKovacs64/drinks/commit/7d3a7230cec61af13d80c2de30cad75b6637d0f3))


### Bug Fixes

* **auth:** use document navigation for login-failed Try again ([#452](https://github.com/wKovacs64/drinks/issues/452)) ([9cecbb5](https://github.com/wKovacs64/drinks/commit/9cecbb52f36eebec8db2ff730955a22873d2b090))
* carry the post-login Return-to URL as a query param ([841d351](https://github.com/wKovacs64/drinks/commit/841d3513d0b35d05b63ad6d0a289421eeecff14b))
* format admin timestamps only in the browser ([#444](https://github.com/wKovacs64/drinks/issues/444)) ([4531f20](https://github.com/wKovacs64/drinks/commit/4531f20e20318dc1f77e704a265e42794fc4fa1e))
* reject non-integer input in Drink draft number fields ([1c52488](https://github.com/wKovacs64/drinks/commit/1c52488a2094a9d03aeaee7128d20945faef30fb))
* render unmatched URLs through the router's defaultHandler ([880d6f4](https://github.com/wKovacs64/drinks/commit/880d6f48b742a65db26d1978b20d3b3208afee7c))


### Performance Improvements

* defer /search client-entry hints, keep Remix head preloads on admin ([#449](https://github.com/wKovacs64/drinks/issues/449)) ([7c07734](https://github.com/wKovacs64/drinks/commit/7c07734156db9db3199f6049ead36794e0966b17)), closes [#416](https://github.com/wKovacs64/drinks/issues/416)
* reuse ImageKit preconnect, markdown renderer, parallel MCP reads ([c452113](https://github.com/wKovacs64/drinks/commit/c45211335566f8efe727d9b586b4ca03e14ae946))
* stop registering the retired service worker ([f62de3d](https://github.com/wKovacs64/drinks/commit/f62de3d5a73438b55f50a004f063b12f2533139a))
* validate environment variables once at module load ([ca6a48e](https://github.com/wKovacs64/drinks/commit/ca6a48e12c1aa8273080c4d86e81675bbbfc08da))

## [5.1.0](https://github.com/wKovacs64/drinks/compare/v5.0.0...v5.1.0) (2026-10-24)


### Features

* add public drinks MCP integration ([#397](https://github.com/wKovacs64/drinks/issues/397)) ([eb16df6](https://github.com/wKovacs64/drinks/commit/eb16df6ea8821824057bf65060c5c75a67d89159))


### Bug Fixes

* discourage duplicate narration below Drink cards ([275139c](https://github.com/wKovacs64/drinks/commit/275139cd4d2355dc9172e41c384b52d142275a5f))
* ground MCP recipe explanations ([6522688](https://github.com/wKovacs64/drinks/commit/6522688b8b62472e63571199143fb8da04ffa145))
* ground MCP recipe explanations in drinks.fyi content ([#400](https://github.com/wKovacs64/drinks/issues/400)) ([6522688](https://github.com/wKovacs64/drinks/commit/6522688b8b62472e63571199143fb8da04ffa145))
* prefer exact Drink titles in MCP searches ([4da3f79](https://github.com/wKovacs64/drinks/commit/4da3f790374b2b5fa1fa28133a432f9b3bfbf05d))
* render Drink cards for MCP searches ([#402](https://github.com/wKovacs64/drinks/issues/402)) ([2891bb4](https://github.com/wKovacs64/drinks/commit/2891bb476c2211b6c5d931f283d1f4b5f32b8dff))
* stack MCP cards on narrow screens ([ddee530](https://github.com/wKovacs64/drinks/commit/ddee530f5abc17d30e586f698b978df9c506e6a3))
* stack MCP Drink cards on phones ([#401](https://github.com/wKovacs64/drinks/issues/401)) ([ddee530](https://github.com/wKovacs64/drinks/commit/ddee530f5abc17d30e586f698b978df9c506e6a3))


### Performance Improvements

* adopt Remix 3.1 native prefetching and asset caching ([#408](https://github.com/wKovacs64/drinks/issues/408)) ([6838f0e](https://github.com/wKovacs64/drinks/commit/6838f0e4f25bc8ffe0dc47efff683cb523ac4c6d))

## [5.0.0](https://github.com/wKovacs64/drinks/compare/v4.2.5...v5.0.0) (2026-10-08)


### ⚠ BREAKING CHANGES

* rewrite in Remix v3 ([#386](https://github.com/wKovacs64/drinks/issues/386))

### Performance Improvements

* parallelize Remix tests and assert expected error logs ([7f1e0ff](https://github.com/wKovacs64/drinks/commit/7f1e0ff71911a786198fb8c15945fae7d5ce5099))
* reduce browser startup blocking and consolidate tests ([#389](https://github.com/wKovacs64/drinks/issues/389)) ([d97c57a](https://github.com/wKovacs64/drinks/commit/d97c57a206a15dec18b1312ec0b9d850fbb0cee6))
* reduce public gallery startup blocking ([#391](https://github.com/wKovacs64/drinks/issues/391)) ([b10d1ad](https://github.com/wKovacs64/drinks/commit/b10d1ad766142a56aa045d457bfe2eccb6cc9596))
* speed up Remix tests and clean up expected error output ([#393](https://github.com/wKovacs64/drinks/issues/393)) ([7f1e0ff](https://github.com/wKovacs64/drinks/commit/7f1e0ff71911a786198fb8c15945fae7d5ce5099))


### Code Refactoring

* rewrite in Remix v3 ([#386](https://github.com/wKovacs64/drinks/issues/386)) ([14bcb0f](https://github.com/wKovacs64/drinks/commit/14bcb0f8cdd575c791f03d449819925caec5531c))

## [4.2.5](https://github.com/wKovacs64/drinks/compare/v4.2.4...v4.2.5) (2026-08-26)


### Bug Fixes

* allow production action origin ([#377](https://github.com/wKovacs64/drinks/issues/377)) ([3545154](https://github.com/wKovacs64/drinks/commit/354515490e4a7b279a8dd9380fc0017826430411))

## [4.2.4](https://github.com/wKovacs64/drinks/compare/v4.2.3...v4.2.4) (2026-08-26)


### Bug Fixes

* log action origin mismatches ([#375](https://github.com/wKovacs64/drinks/issues/375)) ([633cbaa](https://github.com/wKovacs64/drinks/commit/633cbaad8d67db554deadec7c44d675cb55f2aed))

## [4.2.3](https://github.com/wKovacs64/drinks/compare/v4.2.2...v4.2.3) (2026-08-26)


### Bug Fixes

* restore production form submissions ([0b65a32](https://github.com/wKovacs64/drinks/commit/0b65a32a2f746897545431655fdd8fe0f17cc093))

## [4.2.2](https://github.com/wKovacs64/drinks/compare/v4.2.1...v4.2.2) (2026-07-27)


### Bug Fixes

* restore Fly deployment with better-sqlite3 v13 ([4282fe0](https://github.com/wKovacs64/drinks/commit/4282fe0388a69fc0e73a823b90c6c914ceec0bf1))

## [4.2.1](https://github.com/wKovacs64/drinks/compare/v4.2.0...v4.2.1) (2026-05-16)


### Bug Fixes

* disable pnpm's verifyDepsBeforeRun in Docker runtime layer ([#343](https://github.com/wKovacs64/drinks/issues/343)) ([fcb0c86](https://github.com/wKovacs64/drinks/commit/fcb0c86115893be8b103225f7a4ce32537f768ff))

## [4.2.0](https://github.com/wKovacs64/drinks/compare/v4.1.0...v4.2.0) (2026-03-31)


### Features

* allow admins to view unpublished drink detail pages ([#281](https://github.com/wKovacs64/drinks/issues/281)) ([94e8cf8](https://github.com/wKovacs64/drinks/commit/94e8cf8553b992df5c360ea891a70ef3921101ec))
* link drink titles in admin list to their public page ([#279](https://github.com/wKovacs64/drinks/issues/279)) ([35a9f96](https://github.com/wKovacs64/drinks/commit/35a9f96420b50b2db8e153d619f2a56a4546970f))


### Bug Fixes

* increase default height of notes textarea ([#280](https://github.com/wKovacs64/drinks/issues/280)) ([f8e1b12](https://github.com/wKovacs64/drinks/commit/f8e1b1297a168b2c3e0ef63c6e63bf87f9bf1131))
* prevent focus ring clipping in admin drink list ([#283](https://github.com/wKovacs64/drinks/issues/283)) ([4cab420](https://github.com/wKovacs64/drinks/commit/4cab4209f22b6ab5ffbd885f016264f5dd954a5b))

## [4.1.0](https://github.com/wKovacs64/drinks/compare/v4.0.0...v4.1.0) (2026-02-22)


### Features

* add surrogate key caching to search results ([#266](https://github.com/wKovacs64/drinks/issues/266)) ([786249a](https://github.com/wKovacs64/drinks/commit/786249a3fdc9a271526685e7f09720939ca3b23e))
* **admin:** show createdAt/updatedAt ([#260](https://github.com/wKovacs64/drinks/issues/260)) ([d03f446](https://github.com/wKovacs64/drinks/commit/d03f446d66de68e4268749634bac286b921514da))
* publish status ([#261](https://github.com/wKovacs64/drinks/issues/261)) ([2f59ece](https://github.com/wKovacs64/drinks/commit/2f59eceb87ff90f610c1dc59b21b11d762eca2f7))


### Bug Fixes

* return 404 for unpublished drinks ([#264](https://github.com/wKovacs64/drinks/issues/264)) ([97c9fe1](https://github.com/wKovacs64/drinks/commit/97c9fe1a5accd5ec78899c461540d79c7b200a39))
* run drizzle migrations automatically on deploy ([#262](https://github.com/wKovacs64/drinks/issues/262)) ([d2bf519](https://github.com/wKovacs64/drinks/commit/d2bf519e3a710440bbf89be710bca4103ef33b26))
* targeted surrogate purges + reduce 404 TTL ([#265](https://github.com/wKovacs64/drinks/issues/265)) ([e301c85](https://github.com/wKovacs64/drinks/commit/e301c85b3cddc6cb84218f1f482c96ec8a211cee))

## [4.0.0](https://github.com/wKovacs64/drinks/compare/v3.7.1...v4.0.0) (2026-02-16)


### ⚠ BREAKING CHANGES

* migrate from Contentful to our own local mini-CMS ([#254](https://github.com/wKovacs64/drinks/issues/254))

### Features

* migrate from Contentful to our own local mini-CMS ([#254](https://github.com/wKovacs64/drinks/issues/254)) ([656f4ee](https://github.com/wKovacs64/drinks/commit/656f4ee979e9d2ac8f7c6158575c35bbaf2d3d6d))

## [3.7.1](https://github.com/wKovacs64/drinks/compare/v3.7.0...v3.7.1) (2026-01-18)


### Bug Fixes

* **deploy:** run app as a non-root user ([#185](https://github.com/wKovacs64/drinks/issues/185)) ([d860a49](https://github.com/wKovacs64/drinks/commit/d860a49df3a1701937934470a125f8e4499bb642))
