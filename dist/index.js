import { ERngDrawKind } from './types.js';
export { ERngDrawKind } from './types.js';
const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;
/** sfc32 needs a short warm-up before its output is well distributed. */
const WARMUP_ROUNDS = 12;
/** Root for streams built outside the service — they have no session seed. */
const STANDALONE_SEED = 0x5eed1e;
/** FNV-1a — hashes JavaScript UTF-16 code units. */
export function rngHash(text) {
    let hash = FNV_OFFSET;
    for (let i = 0; i < text.length; i += 1) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, FNV_PRIME);
    }
    return hash >>> 0;
}
/** Spread one 32-bit seed across four decorrelated words. */
function seedWords(seed) {
    let x = seed >>> 0;
    const word = () => {
        // splitmix32 — cheap, and avoids the correlated low bits of a raw copy.
        x = (x + 0x9e3779b9) | 0;
        let z = x;
        z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
        z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
        return (z ^ (z >>> 15)) >>> 0;
    };
    return [word(), word(), word(), word()];
}
export class RngStream {
    constructor(name, seed, report, _changed = undefined) {
        this._changed = _changed;
        this._s0 = 0;
        this._s1 = 0;
        this._s2 = 0;
        this._s3 = 0;
        this._count = 0;
        this.name = name;
        this._seed = seed >>> 0;
        this._report = report;
        this.reseed(seed);
    }
    get count() {
        return this._count;
    }
    /** One sfc32 round — the only place raw state advances. */
    _raw() {
        const t = (((this._s0 + this._s1) | 0) + this._s3) | 0;
        this._s3 = (this._s3 + 1) | 0;
        this._s0 = this._s1 ^ (this._s1 >>> 9);
        this._s1 = (this._s2 + (this._s2 << 3)) | 0;
        this._s2 = (this._s2 << 21) | (this._s2 >>> 11);
        this._s2 = (this._s2 + t) | 0;
        return (t >>> 0) / 4294967296;
    }
    _draw(kind) {
        const value = this._raw();
        this._count += 1;
        this._report?.({ stream: this.name, count: this._count, value, kind });
        return value;
    }
    next() {
        return this._draw(ERngDrawKind.Next);
    }
    int(min, max) {
        const low = Math.ceil(Math.min(min, max));
        const high = Math.floor(Math.max(min, max));
        if (!Number.isFinite(low) || !Number.isFinite(high) || high < low)
            return low;
        return low + Math.floor(this._draw(ERngDrawKind.Int) * (high - low + 1));
    }
    float(min, max) {
        return min + this._draw(ERngDrawKind.Float) * (max - min);
    }
    chance(percent) {
        return this._draw(ERngDrawKind.Chance) * 100 < percent ? 1 : 0;
    }
    pick(items) {
        const index = Math.floor(this._draw(ERngDrawKind.Pick) * items.length);
        const item = items[index] ?? items[0];
        // An empty list is a caller error; the contract promises T, so the failure
        // is raised here with its cause instead of pushing `| undefined` onto every
        // call site or asserting the hole away.
        if (item === undefined)
            throw new RangeError('rng.pick: cannot pick from an empty list');
        return item;
    }
    weighted(weights) {
        let total = 0;
        for (const weight of weights)
            total += Math.max(0, weight);
        const roll = this._draw(ERngDrawKind.Weighted) * total;
        if (!(total > 0))
            return 0;
        let running = 0;
        for (let i = 0; i < weights.length; i += 1) {
            running += Math.max(0, weights[i] ?? 0);
            if (roll < running)
                return i;
        }
        return weights.length - 1;
    }
    shuffle(items) {
        const out = [...items];
        for (let i = out.length - 1; i > 0; i -= 1) {
            const j = Math.floor(this._draw(ERngDrawKind.Shuffle) * (i + 1));
            const a = out[i];
            const b = out[j];
            if (a !== undefined && b !== undefined) {
                out[i] = b;
                out[j] = a;
            }
        }
        return out;
    }
    gaussian() {
        // Sum of three uniforms — cheap, bounded, and shaped enough for jitter.
        const sum = this._draw(ERngDrawKind.Gaussian) + this._draw(ERngDrawKind.Gaussian) + this._draw(ERngDrawKind.Gaussian);
        return (sum / 1.5 - 1) * 1.0;
    }
    derive(label) {
        // THE SEEDING RULE: pass a seed that does NOT depend on the name, because
        // `reseed` folds `rngHash(name)` in itself. Anything name-derived here
        // XORs straight back out — the trap that made every sibling label share
        // one stream. The child's distinctness comes from its NAME.
        return new RngStream(`${this.name}:${label}`, this._seed, this._report);
    }
    snapshot() {
        return { name: this.name, s0: this._s0, s1: this._s1, s2: this._s2, s3: this._s3, count: this._count };
    }
    restore(snapshot) {
        const changed = this._s0 !== (snapshot.s0 | 0) || this._s1 !== (snapshot.s1 | 0) || this._s2 !== (snapshot.s2 | 0) || this._s3 !== (snapshot.s3 | 0) || this._count !== snapshot.count;
        this._s0 = snapshot.s0 | 0;
        this._s1 = snapshot.s1 | 0;
        this._s2 = snapshot.s2 | 0;
        this._s3 = snapshot.s3 | 0;
        this._count = snapshot.count;
        if (changed)
            this._changed?.();
    }
    reseed(seed) {
        const previous = [this._s0, this._s1, this._s2, this._s3, this._count];
        const [s0, s1, s2, s3] = seedWords(seed ^ rngHash(this.name));
        this._s0 = s0;
        this._s1 = s1;
        this._s2 = s2;
        this._s3 = s3;
        this._count = 0;
        for (let i = 0; i < WARMUP_ROUNDS; i += 1)
            this._raw();
        if (previous.some((word, index) => word !== [this._s0, this._s1, this._s2, this._s3, this._count][index]))
            this._changed?.();
    }
}
/** Create a named stream. Omit the seed to use the default root seed. */
export function rngStream(name, seed = 0) {
    // Seed 0 means "derive from the name alone" — and the derivation happens in
    // `reseed`, never here. See the seeding rule on `derive`.
    return new RngStream(name, seed !== 0 ? seed : STANDALONE_SEED);
}
/**
 * Hash-based value noise: an integer lattice hash with smoothstep interpolation.
 * Chosen over classic Perlin because there is no permutation table to keep in
 * sync — the same determinism guarantee with nothing to serialize.
 */
export class RngNoise {
    constructor(seed) {
        this._seed = seed >>> 0;
    }
    setSeed(seed) {
        this._seed = seed >>> 0;
    }
    _lattice(x, y) {
        let h = (this._seed ^ Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1)) >>> 0;
        h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
        h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
        return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
    }
    value1(x) {
        const i = Math.floor(x);
        const f = x - i;
        const t = f * f * (3 - 2 * f);
        return (this._lattice(i, 0) * (1 - t) + this._lattice(i + 1, 0) * t) * 2 - 1;
    }
    value2(x, y) {
        const ix = Math.floor(x);
        const iy = Math.floor(y);
        const fx = x - ix;
        const fy = y - iy;
        const tx = fx * fx * (3 - 2 * fx);
        const ty = fy * fy * (3 - 2 * fy);
        const top = this._lattice(ix, iy) * (1 - tx) + this._lattice(ix + 1, iy) * tx;
        const bottom = this._lattice(ix, iy + 1) * (1 - tx) + this._lattice(ix + 1, iy + 1) * tx;
        return (top * (1 - ty) + bottom * ty) * 2 - 1;
    }
}
