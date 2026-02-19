import type { LucideIcon } from 'lucide-react';

export type EffectCategory = 'ambiance' | 'character' | 'horror' | 'scifi' | 'utility';

export interface EffectMetadata {
    id: string;
    name: string;
    icon: LucideIcon;
    description: string;
    category: EffectCategory;
    tags: string[];
    usage?: string; // Usage context
    intensity?: number; // 0-1 scale of transformation
}

export interface AudioChainResult {
    input: AudioNode;
    output: AudioNode;
    nodes: AudioNode[]; // List of all nodes created (for proper disconnection/cleanup)
}

/**
 * Function that builds the audio graph for an effect.
 * @param ctx The AudioContext
 * @param options Optional parameters for the effect
 */
export type EffectFactory = (ctx: AudioContext, options?: any) => AudioChainResult;

export interface AudioEffect extends EffectMetadata {
    createChain: EffectFactory;
    options?: any; // Default options
}
