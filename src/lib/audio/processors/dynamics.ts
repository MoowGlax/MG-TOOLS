import type { AudioChainResult } from '../types';

/**
 * Generates a sigmoid distortion curve.
 * @param amount Distortion amount (0+)
 */
export function makeDistortionCurve(amount: number) {
    const k = typeof amount === 'number' ? amount : 50;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
        const x = (i * 2) / n_samples - 1;
        curve[i] = (3 + k) * x * 20 * deg / (Math.PI + k * Math.abs(x));
    }
    return curve;
}

export function createDistortion(ctx: AudioContext, amount: number): AudioChainResult {
    const input = ctx.createGain();
    const output = ctx.createGain();
    const shaper = ctx.createWaveShaper();
    
    shaper.curve = makeDistortionCurve(amount);
    shaper.oversample = '4x';
    
    input.connect(shaper);
    shaper.connect(output);
    
    return {
        input,
        output,
        nodes: [input, output, shaper]
    };
}

export function createCompressor(ctx: AudioContext, options: { threshold?: number, ratio?: number } = {}): AudioChainResult {
    const input = ctx.createGain();
    const output = ctx.createGain();
    const compressor = ctx.createDynamicsCompressor();
    
    compressor.threshold.value = options.threshold ?? -24;
    compressor.ratio.value = options.ratio ?? 12;
    compressor.knee.value = 30;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.25;
    
    input.connect(compressor);
    compressor.connect(output);
    
    return {
        input,
        output,
        nodes: [input, output, compressor]
    };
}
