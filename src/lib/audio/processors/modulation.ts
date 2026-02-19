import type { AudioChainResult } from '../types';

export function createVibrato(ctx: AudioContext, rate: number = 6, depth: number = 0.003): AudioChainResult {
    const input = ctx.createGain();
    const output = ctx.createGain();
    const delay = ctx.createDelay();
    delay.delayTime.value = 0.01; // Base delay
    
    const osc = ctx.createOscillator();
    osc.frequency.value = rate;
    
    const oscGain = ctx.createGain();
    oscGain.gain.value = depth;
    
    osc.connect(oscGain);
    oscGain.connect(delay.delayTime);
    osc.start();
    
    input.connect(delay);
    delay.connect(output);
    
    return {
        input, output, nodes: [input, output, delay, osc, oscGain]
    };
}

export function createRingModulator(ctx: AudioContext, frequency: number = 50, type: OscillatorType = 'square'): AudioChainResult {
     const input = ctx.createGain();
     const output = ctx.createGain(); // This acts as the VCA
     output.gain.value = 0; // Center around 0 for multiplication
     
     const carrier = ctx.createOscillator();
     carrier.type = type;
     carrier.frequency.value = frequency;
     carrier.start();
     
     // Modulate the gain of the input signal
     carrier.connect(output.gain);
     input.connect(output);
     
     return {
         input, output, nodes: [input, output, carrier]
     };
}

export function createWahWah(ctx: AudioContext, rate: number = 1.5): AudioChainResult {
    const input = ctx.createGain();
    const output = ctx.createGain();
    
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 6;
    filter.frequency.value = 1200; // Center
    
    const lfo = ctx.createOscillator();
    lfo.type = 'triangle';
    lfo.frequency.value = rate;
    
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 800; // Sweep range
    
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    
    input.connect(filter);
    filter.connect(output);
    
    return {
        input, output, nodes: [input, output, filter, lfo, lfoGain]
    };
}
