import type { IRngDrawEvent, IRngNoise, IRngSnapshot, IRngStream } from './types.js';
export { ERngDrawKind } from './types.js';
export type { IRngDrawEvent, IRngNoise, IRngSnapshot, IRngStream } from './types.js';
/** FNV-1a — hashes JavaScript UTF-16 code units. */
export declare function rngHash(text: string): number;
export declare class RngStream implements IRngStream {
    private readonly _changed;
    readonly name: string;
    private _s0;
    private _s1;
    private _s2;
    private _s3;
    private _count;
    private readonly _seed;
    private readonly _report;
    constructor(name: string, seed: number, report?: (event: IRngDrawEvent) => void, _changed?: (() => void) | undefined);
    get count(): number;
    /** One sfc32 round — the only place raw state advances. */
    private _raw;
    private _draw;
    next(): number;
    int(min: number, max: number): number;
    float(min: number, max: number): number;
    chance(percent: number): number;
    pick<T>(items: readonly T[]): T;
    weighted(weights: readonly number[]): number;
    shuffle<T>(items: readonly T[]): T[];
    gaussian(): number;
    derive(label: string): IRngStream;
    snapshot(): IRngSnapshot;
    restore(snapshot: IRngSnapshot): void;
    reseed(seed: number): void;
}
/** Create a named stream. Omit the seed to use the default root seed. */
export declare function rngStream(name: string, seed?: number): IRngStream;
/**
 * Hash-based value noise: an integer lattice hash with smoothstep interpolation.
 * Chosen over classic Perlin because there is no permutation table to keep in
 * sync — the same determinism guarantee with nothing to serialize.
 */
export declare class RngNoise implements IRngNoise {
    private _seed;
    constructor(seed: number);
    setSeed(seed: number): void;
    private _lattice;
    value1(x: number): number;
    value2(x: number, y: number): number;
}
