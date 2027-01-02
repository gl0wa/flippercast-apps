# Workshop acceptance

The public site packages only the Workshop catalogue, its 16 verified JSON releases, the application page, QR, licence and pinned MIT renderer. It never executes a downloaded package. The QR encodes the HTTPS index. The official and Dice catalogues keep their own identities.

On a physical Chromecast Ultra, FlipperCast dev.6 with Momentum 011 and the official ESP32-S2 board, the following actions were sent as button events via the Flipper CLI. The TV ran its bundled copy. HDMI output was compared before and after each action. Captures and device details stay private. Each row is an interaction check, not exhaustive gameplay or a test of a TV remote.

| App | Flipper input from launch | Observed on TV |
| --- | --- | --- |
| Glow Grid | OK, Right twice, OK | Lamp online in two turns |
| Band Buddy | OK | 220 Ω ±5%, range 209–231 Ω |
| Dot Dash | Right | Letter B and dash-dot-dot-dot |
| Pocket Pixels | OK, Right, OK | Two edits and updated preview |
| Desk Pet | OK | Focus time counted down |
| Crate Shift | Right three times | First crate shipped |
| LED Lab | OK | 9 V supply, 820 Ω recommendation |
| Wave Ruler | Up | 7.100 MHz preset and wavelength |
| Screen Check | Right | Highlight detail chart |
| Turf Duel | OK | Player two's turn |
| UART Scope | OK | 0x55 serial frame |
| Sofa Scores | Up | First team scored one point |
| Byte Flip | OK | 0x40, ASCII @ |
| Soft Landing | Up | Off course, retry offered |
| Time Fold | OK | Street preset, 600 frames |
| Gate Garden | Up | AND input A toggled low |

## Repeat the automated checks

Follow the SDK build in the [README](../README.md) from a fresh checkout. With Node 24 and Chrome installed, run the commands below from the project root. Use fresh output directories. The build checks the pinned renderer digest. The browser harness serves the actual output from memory, decodes the QR, tests filters and keyboard input for every app, and checks touch-sized layout and controls. Run the [receiver suite](https://github.com/gl0wa/flippercast-receiver/tree/main/web/tv) for app-specific assertions.

```sh
sh pack.sh dist
REFERENCE_DIST=dist node --test verify.mjs
git clone https://github.com/gl0wa/flippercast-receiver .receiver
git -C .receiver checkout --detach "$(cat receiver.lock)"
npm ci --prefix .receiver/web/phone --ignore-scripts
node site/build.mjs
BROWSER_CHANNEL=chrome node --test site/test.mjs
```

For a fork, change the test origin and regenerate the QR PNG for your own index. Update repository identity and package metadata before publishing a different source.
