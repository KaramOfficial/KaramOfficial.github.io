# TinyASR, as it is used here

Listening on the phone itself, for Follow me and the Search mic (SPEC 3.8). Nothing here is loaded until TinyASR is chosen in Settings.

| File | What it is | From |
|---|---|---|
| `pa.tzf.gz` | the speech model, Punjabi among six languages (`models/gu-bn-pa-si-or-as.tzf.gz`) | TinyASR |
| `tinyasr-relaxed.wasm`, `tinyasr.wasm` | the engine, for newer browsers and for the rest (`web/`) | TinyASR |
| `vad.onnx.gz` | Silero VAD, which tells a voice from silence (`models/silero_vad.onnx.gz`) | TinyASR's copy |

TinyASR, by Telegram and its contributors: https://github.com/dkaraush/tinyasr, commit c2e03f2 of 29 December 2026, under the
Apache License 2.0 ([LICENSE](LICENSE)). The files are as given out there, unchanged but for their names. By its README the models were trained
mainly on YODAS v3 (ESPnet, CC BY 3.0).

Silero VAD, by the Silero Team: https://github.com/snakers4/silero-vad, under the MIT licence ([LICENSE-silero-vad](LICENSE-silero-vad)).

A newer model: put the files here, and in `js/tinyworker.js` change `TAG` and the sizes in `FILES`; every phone then fetches it anew.
