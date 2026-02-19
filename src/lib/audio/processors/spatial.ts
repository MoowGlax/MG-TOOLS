import type { AudioChainResult } from '../types';

export function createDelay(ctx: AudioContext, time: number = 0.4, feedbackAmount: number = 0.4): AudioChainResult {
    const input = ctx.createGain();
    const output = ctx.createGain();
    
    const delay = ctx.createDelay();
    delay.delayTime.value = time;
    
    const feedback = ctx.createGain();
    feedback.gain.value = feedbackAmount;
    
    // Parallel routing
    input.connect(output); // Dry signal
    
    input.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    
    delay.connect(output); // Wet signal
    
    return {
        input, output, nodes: [input, output, delay, feedback]
    };
}

// TODO: Add Convolution Reverb if we had impulse responses
