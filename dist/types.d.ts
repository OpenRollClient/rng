/** What produced a draw — audit only. An enum, since contracts take no string unions. */
export declare enum ERngDrawKind {
    Next = 0,
    Int = 1,
    Float = 2,
    Chance = 3,
    Pick = 4,
    Weighted = 5,
    Shuffle = 6,
    Gaussian = 7
}
/** Generator state, small enough to ship in a join snapshot without thought. */
export interface IRngSnapshot {
    name: string;
    s0: number;
    s1: number;
    s2: number;
    s3: number;
    count: number;
}
export interface IRngDrawEvent {
    stream: string;
    /** Draw index within the stream — the audit trail's ordering key. */
    count: number;
    value: number;
    kind: ERngDrawKind;
}
/** A named, independently-advancing, serializable generator. */
export interface IRngStream {
    /** Stable name — also the derivation salt. */
    readonly name: string;
    /** Draws taken since seeding; part of the snapshot and the audit trail. */
    readonly count: number;
    /** Uniform [0, 1). */
    next(): number;
    /** Uniform integer in [min, max], inclusive both ends. */
    int(min: number, max: number): number;
    /** Uniform float in [min, max). */
    float(min: number, max: number): number;
    /** 1 when a `percent` (0..100) chance succeeds, else 0. No booleans in contracts. */
    chance(percent: number): number;
    /** Uniform element. Callers must not pass an empty list. */
    pick<T>(items: readonly T[]): T;
    /** Index chosen against relative weights. */
    weighted(weights: readonly number[]): number;
    /** Fisher–Yates into a new array; the input is not mutated. */
    shuffle<T>(items: readonly T[]): T[];
    /** Gaussian-ish value for natural jitter, mean 0, roughly [-1, 1]. */
    gaussian(): number;
    /** Deterministic child stream. Same parent + label ⇒ same child, always. */
    derive(label: string): IRngStream;
    /** Capture / restore — late join, replay, save. */
    snapshot(): IRngSnapshot;
    restore(snapshot: IRngSnapshot): void;
    /** Re-seed and reset the draw count. */
    reseed(seed: number): void;
}
export interface IRngNoise {
    /** 1D value noise in [-1, 1] — shake envelopes, flicker. */
    value1(x: number): number;
    /** 2D value noise in [-1, 1] — scatter, terrain jitter. */
    value2(x: number, y: number): number;
}
