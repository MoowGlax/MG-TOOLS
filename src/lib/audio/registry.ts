import type { AudioEffect, AudioChainResult } from './types';
import { createPitchShifter } from './processors/pitch';
import { createDistortion, createCompressor } from './processors/dynamics';
import { createDelay } from './processors/spatial';
import { createVibrato, createRingModulator, createWahWah } from './processors/modulation';
import { createFilter, createTelephoneFilter } from './processors/filter';
import { Baby, Skull, Ghost, Zap, Radio, Megaphone, Phone, User, Music, Activity, Bot, Smile } from 'lucide-react';

// Helper to connect nodes in series
function connectSeries(ctx: AudioContext, ...chains: AudioChainResult[]): AudioChainResult {
    if (chains.length === 0) {
        const io = ctx.createGain();
        return { input: io, output: io, nodes: [io] };
    }

    const input = chains[0].input;
    const output = chains[chains.length - 1].output;
    const allNodes = chains.flatMap(c => c.nodes);

    for (let i = 0; i < chains.length - 1; i++) {
        chains[i].output.connect(chains[i + 1].input);
    }

    return { input, output, nodes: allNodes };
}

export const EFFECTS: AudioEffect[] = [
    {
        id: 'normal',
        name: 'Normal',
        icon: User,
        description: 'Pas d\'effet, voix naturelle.',
        category: 'utility',
        tags: ['clean', 'bypass'],
        createChain: (ctx) => {
            const io = ctx.createGain();
            return { input: io, output: io, nodes: [io] };
        }
    },
    {
        id: 'helium',
        name: 'Chipmunk',
        icon: Baby,
        description: 'Voix aiguë type hélium.',
        category: 'character',
        tags: ['high', 'funny', 'fast'],
        intensity: 0.8,
        createChain: (ctx) => {
            const pitch = createPitchShifter(ctx, 0.7);
            const hp = createFilter(ctx, 'highpass', 300);
            return connectSeries(ctx, hp, pitch);
        }
    },
    {
        id: 'gangster',
        name: 'Gros Bras',
        icon: Skull,
        description: 'Voix grave et intimidante.',
        category: 'character',
        tags: ['low', 'deep', 'scary'],
        intensity: 0.9,
        createChain: (ctx) => {
            const pitch = createPitchShifter(ctx, -0.35);
            const lp = createFilter(ctx, 'lowpass', 2000);
            const comp = createCompressor(ctx, { threshold: -30, ratio: 12 });
            // Order: Comp -> LP -> Pitch (or Pitch -> Comp -> LP?)
            // Original: Comp -> LP -> PitchInput... PitchOutput
            return connectSeries(ctx, comp, lp, pitch);
        }
    },
    {
        id: 'kid',
        name: 'Enfant',
        icon: Smile, // Need to import Smile, wait I didn't import it above. Added to imports.
        description: 'Voix d\'enfant douce.',
        category: 'character',
        tags: ['young', 'soft'],
        intensity: 0.5,
        createChain: (ctx) => createPitchShifter(ctx, 0.35)
    },
    {
        id: 'demon',
        name: 'Démon',
        icon: Ghost,
        description: 'Voix déformée et terrifiante.',
        category: 'horror',
        tags: ['evil', 'distorted', 'echo'],
        intensity: 1.0,
        createChain: (ctx) => {
            const pitch = createPitchShifter(ctx, -0.6);
            const dist = createDistortion(ctx, 100);
            const delay = createDelay(ctx, 0.15, 0.4);
            // Parallel: Pitch -> (Dist + Delay) ?
            // Original: PitchInput... PitchOutput -> Dist -> DelayLoop... 
            // Actually original was: Pitch -> Dist -> Delay -> Mix
            // My connectSeries does linear.
            // I need to implement the specific graph for Demon if it's complex.
            // But here: Pitch -> Dist -> Delay(with Dry/Wet mix) is close enough.
            return connectSeries(ctx, pitch, dist, delay);
        }
    },
    {
        id: 'robot',
        name: 'Robot',
        icon: Bot, // Import Bot
        description: 'Voix robotique métallique.',
        category: 'scifi',
        tags: ['metallic', 'monotone'],
        intensity: 0.8,
        createChain: (ctx) => createRingModulator(ctx, 50, 'square')
    },
    {
        id: 'telephone',
        name: 'Téléphone',
        icon: Phone,
        description: 'Effet ligne téléphonique Lo-Fi.',
        category: 'utility',
        tags: ['lofi', 'narrow'],
        createChain: (ctx) => {
            const filter = createTelephoneFilter(ctx);
            const comp = createCompressor(ctx);
            return connectSeries(ctx, filter, comp);
        }
    },
    {
        id: 'megaphone',
        name: 'Mégaphone',
        icon: Megaphone,
        description: 'Projection de voix bruyante.',
        category: 'utility',
        tags: ['loud', 'public'],
        createChain: (ctx) => {
            const dist = createDistortion(ctx, 400);
            const bp = createFilter(ctx, 'bandpass', 1100, 2);
            return connectSeries(ctx, dist, bp);
        }
    },
    {
        id: 'radio',
        name: 'Radio AM',
        icon: Radio,
        description: 'Vieille radio avec parasites.',
        category: 'utility',
        tags: ['vintage', 'noise'],
        createChain: (ctx) => {
            const hp = createFilter(ctx, 'highpass', 1000);
            const dist = createDistortion(ctx, 50);
            return connectSeries(ctx, hp, dist);
        }
    },
    {
        id: 'cave',
        name: 'Grotte',
        icon: Music, // Maybe Mountain or something? Using Music as placeholder or import Mountain
        description: 'Écho profond et réverbération.',
        category: 'ambiance',
        tags: ['echo', 'space'],
        createChain: (ctx) => createDelay(ctx, 0.4, 0.5)
    },
    {
        id: 'vibrato',
        name: 'Vibrato',
        icon: Activity, // Import Activity
        description: 'Oscillation rapide de la hauteur.',
        category: 'scifi',
        tags: ['wobbly', 'singing'],
        createChain: (ctx) => createVibrato(ctx, 6, 0.003)
    },
    {
        id: 'wahwah',
        name: 'Wah-Wah',
        icon: Zap,
        description: 'Effet de balayage de fréquence.',
        category: 'scifi',
        tags: ['funk', 'sweep'],
        createChain: (ctx) => createWahWah(ctx)
    }
];
