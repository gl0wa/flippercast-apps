# FlipperCast reference apps

Four declarative [SDK v1](https://github.com/gl0wa/flippercast-sdk) packages for [FlipperCast](https://github.com/gl0wa/flippercast). Import a file from [packages](packages/) into a compatible host or use the [official catalog](https://github.com/gl0wa/flippercast-catalog). Inspect the requested permission before approval. Both local and hybrid use identical bytes.

| Package | Host capability | What to check on a receiver |
| --- | --- | --- |
| [Signal Viewer](packages/signal.fcp.json) | `signal.wifi` | Passive 2.4 GHz samples, channel occupancy, RSSI trends, time and stale state. This is sampled activity, not calibrated spectrum analysis. |
| [Sub-GHz Monitor](packages/subghz.fcp.json) | `signal.subghz` | Receive-only RSSI history within permitted hardware and regional bands. Wi-Fi can work separately. |
| [SD MP3 Player](packages/player.fcp.json) | `player.sd` | SD browser, local queue, artwork, play/pause, previous, next and seek. Check card removal and reconnect with authorised local test files. |
| [Controller Hub](packages/controller.fcp.json) | `controller.input` | Two player slots, confirmation, timeout, cancel, forget, reconnect and live button/axis feedback. TV navigation stays separate. |

The JSON selects a built-in view. The [receiver](https://github.com/gl0wa/flippercast-receiver) renders it and the core owns drivers and consent. Hosts should disable unavailable capabilities, limit radio history to anonymous aggregates in memory, collect no payloads, and stream approved SD media locally. Never send file names, measurements or input off LAN. The packages contain no media, code, telemetry, executable dependencies or network requests. Hybrid Cast relies on Google's proprietary services. Local snapshots need no external host.

## Reproduce the CI checks

Use Node 24 and Git. The SDK commit in `sdk.lock` supplies its own npm lockfile. With a built checkout the tests run offline.

```sh
git clone https://github.com/gl0wa/flippercast-sdk .sdk
git -C .sdk checkout --detach "$(cat sdk.lock)"
(cd .sdk && npm ci && npm run build)
node --test verify.mjs
mkdir -p dist
node .sdk/bin/flippercast.js pack packages/player.fcp.json dist/player
```

[CI](https://github.com/gl0wa/flippercast-apps/actions) checks exact file membership, the SDK schema, dispatch, both modes, permission denial, incompatible runtimes, corruption and mismatched manifests. Each artifact includes packages, release descriptors, SHA-256 sums, the app and SDK commits and the MIT license. These tests establish package compatibility only. Hardware, TV keys, live sampling, playback throughput and real controller pairing need separate physical tests.

## Adapt a view

Fork, change the ID to your own namespace, author, source, name, artwork and description. Keep the exact permissions for your chosen SDK view. Update the expectations in `verify.mjs`, bump the version for every byte change, test and submit a [catalog PR](https://github.com/gl0wa/flippercast-catalog/blob/main/CONTRIBUTING.md) or publish independently. Never include captures, device configuration or personal media.

[MIT](LICENSE) © gl0wa. SDK build dependencies retain their own licenses.
