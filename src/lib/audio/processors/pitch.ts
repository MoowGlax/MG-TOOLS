import type { AudioChainResult } from '../types';

/**
 * Creates a Jungle-style pitch shifter effect.
 * Uses dual delay lines with crossfading to shift pitch without changing duration.
 * 
 * @param ctx AudioContext
 * @param pitchOffset Pitch shift amount (-1 to 1, where -1 is one octave down, 1 is one octave up)
 */
export function createPitchShifter(ctx: AudioContext, pitchOffset: number): AudioChainResult {
    const input = ctx.createGain();
    const output = ctx.createGain();
    
    // Config
    const bufferTime = 0.100;
    const delayTime = 0.100;

    // Create Nodes
    const mod1 = ctx.createOscillator();
    const mod2 = ctx.createOscillator();
    const mod1Gain = ctx.createGain();
    const mod2Gain = ctx.createGain();
    const delay1 = ctx.createDelay(bufferTime);
    const delay2 = ctx.createDelay(bufferTime);
    const fade1 = ctx.createGain();
    const fade2 = ctx.createGain();
    const mix = ctx.createGain();
    
    // Set Delay Times
    delay1.delayTime.value = bufferTime / 2;
    delay2.delayTime.value = bufferTime / 2;
    
    // Sawtooth waves for delay modulation (linear ramp)
    mod1.type = 'sawtooth';
    mod2.type = 'sawtooth';
    
    // Calculate modulation depth based on pitch offset
    // This is an approximation for real-time pitch shifting
    mod1Gain.gain.value = delayTime * Math.abs(pitchOffset);
    mod2Gain.gain.value = delayTime * Math.abs(pitchOffset);
    
    // Frequency determines the grain size / window
    mod1.frequency.value = 1 / bufferTime;
    mod2.frequency.value = 1 / bufferTime;
    
    // Connections
    input.connect(delay1);
    input.connect(delay2);
    
    delay1.connect(fade1);
    delay2.connect(fade2);
    
    fade1.connect(mix);
    fade2.connect(mix);
    
    mix.connect(output);
    
    // Modulator Connections
    mod1.connect(mod1Gain);
    mod2.connect(mod2Gain);
    
    mod1Gain.connect(delay1.delayTime);
    mod2Gain.connect(delay2.delayTime);
    
    // Start Modulators
    mod1.start();
    mod2.start();
    
    // Static fade values for now (simplified crossfade)
    fade1.gain.value = 1;
    fade2.gain.value = 1;
    
    return {
        input,
        output,
        nodes: [input, output, mod1, mod2, mod1Gain, mod2Gain, delay1, delay2, fade1, fade2, mix]
    };
}
