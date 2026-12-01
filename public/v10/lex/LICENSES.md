# Lexicon data licences

The shards in `lat/` and `grc/` are derived data distributed with the browser chat UI. These notes record the upstream sources and obligations (facts only; not legal advice).

| Source | Used for | Licence (as recorded) | Obligation |
|---|---|---|---|
| Whitaker's Words (William Whitaker's dictionary and inflection data, via the `whitakers-words` Python port 0.7.0) | Latin lemmas, English senses, paradigm-generated forms, frequency codes | Original `LICENCE.txt` permits "any and all use of program and data"; the Python port (`whitakers-words`) is MIT-licensed (copyright Archimedes Digital 2014-2017, Benoit Lagae 2018-2021). | Keep notice; courtesy credit. |
| LSJ English glosses (Perseus Digital Library, `PerseusDL/lexica`, `grc.lsj.perseus-eng*.xml`) | Greek English senses (first translation fragments only) | Creative Commons Attribution-ShareAlike 4.0 International (**CC BY-SA 4.0**), per the Perseus `lsj/README.md`. The Greek gloss shards (`grc/l_*.json`, `grc/ov.json`, `grc/e_*.json`) remain **CC BY-SA 4.0** adaptations regardless of the model weights licence. | Credit Perseus Digital Library and LSJ, link `https://creativecommons.org/licenses/by-sa/4.0/`, and publish those shards under CC BY-SA 4.0. |
| Morpheus (`perseids-tools/morpheus` cruncher) | Greek form to lemma/morphology analysis (`grc/f_*.json`) | The Morpheus repository `LICENSE` is **MPL-2.0**; the licence of the `stemlib` data itself is **unconfirmed** (neither the source tree nor the upstream page states a separate licence for `stemlib`). Shards hold analysis output only (`form`, `lemma`, `tag`), not Morpheus code or raw `stemlib` files. | Keep notice; do not state a confirmed licence for the `f_*.json` analysis shards until confirmed. |
| Corpus frequency counts | Form selection / ordering | Counts only from an internal snapshot corpus; no text leaves the corpus. | None stated. |
| Hand-curated overrides & round-1 gloss fixes | `ov.json` and rebuilt lexicon shards | Round-1 gloss fixes (1,063 proposed in review with Claude Haiku; 611 accepted after analyser validation) were applied to the rebuilt shards. | Disclose model-assisted round-1 review edits; no separate licence notice covers those edits. |

Draft UI attribution line:
"Greek glosses adapted from the Liddell-Scott-Jones lexicon, Perseus Digital Library (CC BY-SA 4.0); Greek form analyses via Morpheus (repository MPL-2.0; stemlib data licence unconfirmed); Latin lexicon from Whitaker's Words."
