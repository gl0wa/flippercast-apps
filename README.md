# FlipperCast reference apps

Four hardware reference apps and [16 Workshop activities](#workshop) use declarative [SDK v1](https://github.com/gl0wa/flippercast-sdk) packages for [FlipperCast](https://github.com/gl0wa/flippercast). Import a file from [packages](packages/) into a compatible host or use the [official catalog](https://github.com/gl0wa/flippercast-catalog). Inspect the requested permission before approval. Both local and hybrid use identical bytes.

| Package | Host capability | What to check on a receiver |
| --- | --- | --- |
| [Signal Viewer](packages/signal.fcp.json) | `signal.wifi` | Passive 2.4 GHz samples, channel occupancy, RSSI trends, time and stale state. This is sampled activity, not calibrated spectrum analysis. |
| [Sub-GHz Monitor](packages/subghz.fcp.json) | `signal.subghz` | Receive-only RSSI history within permitted hardware and regional bands. Wi-Fi can work separately. |
| [SD MP3 Player](packages/player.fcp.json) | `player.sd` | SD browser, local queue, artwork, play/pause, previous, next and seek. Check card removal and reconnect with authorised local test files. |
| [Controller Hub](packages/controller.fcp.json) | `controller.input` | Two player slots, confirmation, timeout, cancel, forget, reconnect and live button/axis feedback. TV navigation stays separate. |

The JSON selects a built-in view. The [receiver](https://github.com/gl0wa/flippercast-receiver) renders it and the core owns drivers and consent. Hosts should disable unavailable capabilities, limit radio history to anonymous aggregates in memory, collect no payloads, and stream approved SD media locally. Never send file names, measurements or input off LAN. The packages contain no media, code, telemetry, executable dependencies or network requests. Hybrid Cast relies on Google's proprietary services. Local snapshots need no external host.

## Workshop

[Play all 16 apps](https://gl0wa.github.io/flippercast-apps/) · [Add the catalogue](https://gl0wa.github.io/flippercast-apps/workshop/catalog.json) · [QR image](https://gl0wa.github.io/flippercast-apps/catalog-qr.png) · [Test record](site/TESTS.md)

Open an app on the website with your keyboard or the on-screen buttons. Closing a preview resets its state. The browser uses the same pinned renderer as the TV. No TV, account or board is needed for this preview. GitHub Pages serves the files and may log requests.

On Cast, open **Discover** and press OK on **All sources** until **FlipperCast Workshop** appears. The TV already includes the same releases. No download is needed during a session. In a compatible phone companion choose **Catalogues → + Add**, paste the JSON link or import the QR image, allow web import and review the publisher before approving.

[Workshop](workshop/) is a self-contained snapshot for trying the remote and screen without hardware permissions. Keep [catalog.json](workshop/catalog.json) and its 16 sibling packages together. Open [Glow Grid](workshop/relay.fcp.json) in the SDK simulator, then press **OK**, **Right**, **Right**, **OK** to light the first lamp.

| Category | Activities |
| --- | --- |
| Games | Glow Grid, Crate Shift, Turf Duel, Soft Landing |
| Tools | Band Buddy, Desk Pet, LED Lab, Sofa Scores, Byte Flip |
| Education | Dot Dash, Wave Ruler, UART Scope, Gate Garden |
| Media | Pocket Pixels, Screen Check, Time Fold |

These are gl0wa’s original MIT-licensed Workshop 1.0.0 releases. The independent index `io.github.gl0wa.workshop` embeds the release descriptors and identifies this repository as their source. Each package selects a built-in activity by ID. The host supplies the renderer and keeps progress only for the current session. Both modes require SDK and runtime `^1.1.0`. The JSON envelope stays at `1.0.0`. Review the source before trusting a snapshot. Checksums only establish consistency.

## Reproduce the CI checks

Run from the repository root with Node 24, Git, a POSIX shell and `sha256sum`. The SDK commit in `sdk.lock` supplies its own npm lockfile. With a built checkout the tests run offline.

```sh
git clone https://github.com/gl0wa/flippercast-sdk .sdk
git -C .sdk checkout --detach "$(cat sdk.lock)"
(cd .sdk && npm ci --ignore-scripts && npm run build)
node .sdk/bin/flippercast.js verify workshop/catalog.json
node --test verify.mjs
```

The tests build two temporary artifacts and remove them on exit. To keep the artifact that [CI](https://github.com/gl0wa/flippercast-apps/actions) uploads, use a fresh output directory and compare it with a second build.

```sh
sh pack.sh dist
REFERENCE_DIST=dist node --test verify.mjs
(cd dist && sha256sum -c SHA256SUMS)
```

The artifact includes the four individual releases and a separate `workshop/` snapshot. The tests pin the Workshop index and v1.0.0 package digests and check the SDK schema, dispatch, both modes, permission denial and incompatible hosts. They verify the exact artifact contents, including release descriptors, SHA-256 sums, the app and SDK commits and the MIT license. Failure cases use copies or in-memory changes so the upload stays intact.

These tests establish package compatibility only. Hardware, TV keys, live sampling, playback throughput and real controller pairing need separate physical tests.

## Adapt a view

Fork, change the ID to your own namespace, author, source, name, artwork and description. Keep the exact permissions for your chosen SDK view. Update the expectations in `verify.mjs`, bump the version for every byte change, test and submit a [catalog PR](https://github.com/gl0wa/flippercast-catalog/blob/main/CONTRIBUTING.md) or publish independently. Never include captures, device configuration or personal media.

[MIT](LICENSE) © gl0wa. SDK build dependencies retain their own licenses.
