import { Note } from '../../types/notes';

export const INITIAL_NOTES: Note[] = [
  {
    id: 'note-1',
    title: 'System Design Architecture Principles',
    content: 'Key concepts to review:\n• Event-driven architectures vs synchronous RPC\n• Database sharding strategies and consistent hashing algorithms\n• Cache invalidation patterns (Write-through vs Write-back)\n• Circuit breakers for fault tolerance.',
    createdAt: '2026-09-15T14:30:00.000Z',
    updatedAt: '2026-09-18T10:15:00.000Z',
    isPinned: true
  },
  {
    id: 'note-2',
    title: 'Weekend Hiking Gear & Essentials Checklist',
    content: 'Items to pack for the mountain trail:\n- 30L lightweight pack\n- Hydration reservoir (2.5L)\n- Trekking poles & trail runners\n- Trail mix, electrolyte tablets, energy chews\n- Compact first-aid kit & emergency whistle\n- Offline topographic maps downloaded.',
    createdAt: '2026-09-16T18:20:00.000Z',
    updatedAt: '2026-09-17T19:40:00.000Z'
  },
  {
    id: 'note-3',
    title: 'Reflections on Cal Newport\'s Slow Productivity',
    content: 'Three fundamental principles:\n1. Do fewer things: Work on a small number of meaningful things at a time.\n2. Work at a natural pace: Sustainable rhythms lead to high output over years, not burnout.\n3. Obsess over quality: Reject superficial busyness in favor of mastery.',
    createdAt: '2026-09-14T09:00:00.000Z',
    updatedAt: '2026-09-16T11:20:00.000Z'
  },
  {
    id: 'note-4',
    title: 'Favorite Pour-Over Coffee Brew Specs',
    content: 'V60 Recipe:\n• Ratio: 1:16 (18g coffee to 290g water @ 93°C)\n• Grind: Medium-fine\n• Bloom: 50g water for 45 seconds\n• Second pour: spiral up to 180g\n• Final pour: steady center pour up to 290g\n• Total brew time: 2:45 to 3:00 min.',
    createdAt: '2026-09-10T08:15:00.000Z',
    updatedAt: '2026-09-14T15:00:00.000Z'
  }
];
