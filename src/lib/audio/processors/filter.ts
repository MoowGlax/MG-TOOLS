import type { AudioChainResult } from '../types';

export function createFilter(ctx: AudioContext, type: BiquadFilterType, frequency: number, Q: number = 1): AudioChainResult {
    const input = ctx.createGain();
    const output = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = Q;
    
    input.connect(filter);
    filter.connect(output);
    
    return {
        input, output, nodes: [input, output, filter]
    };
}

export function createTelephoneFilter(ctx: AudioContext): AudioChainResult {
    const input = ctx.createGain();
    const output = ctx.createGain();
    
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2000;
    
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 500;
    
    input.connect(lp);
    lp.connect(hp);
    hp.connect(output);
    
    return {
        input, output, nodes: [input, output, lp, hp]
    };
}
