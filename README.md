# @openrollclient/rng

`npm install @openrollclient/rng`

Deterministic named streams and continuous value noise for replays, procedural generation, and repeatable tests. The package has no runtime dependencies and works in Node.js, Bun, and browsers with ESM.

```ts
import { RngNoise, rngStream } from '@openrollclient/rng'

const loot = rngStream('dungeon:loot', 42)
const coins = loot.int(1, 20)
const decoration = loot.derive('decoration')

const saved = loot.snapshot()
const resumed = rngStream(saved.name, 42)
resumed.restore(saved)

const noise = new RngNoise(42)
const height = noise.value2(2.5, 7.25)
```

The seed and stream name together determine the sequence. Child streams are independent of the parent's draw count. Seeds are reduced to unsigned 32-bit values. `rngStream(name)` and `rngStream(name, 0)` use the default root seed. Use `new RngStream(name, 0)` when zero itself is the intended root seed.

Snapshots contain the name, four state words, and the draw count. They can be serialized as JSON. Construct a new stream with the saved name and original root seed before restoring when you also want to derive the same child streams. Restoring resumes the current stream and leaves its child seed unchanged.

`rngHash` is FNV-1a over JavaScript UTF-16 code units. The portable [sequence fixture](fixtures/sequence-v1.json) captures generator output and snapshot continuation for cross-runtime implementations. The generator is intended for reproducible sequences and simulations. Use platform cryptography for security-sensitive randomness.

## Release archive

[Download the built npm archive](https://github.com/OpenRollClient/rng/releases/tag/v0.1.0). Install the downloaded file with `npm install ./openrollclient-rng-0.1.0.tgz`.
