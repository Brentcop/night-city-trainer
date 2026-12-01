// The runner's form for a Chooms sealed event: each team opens 18 packs and the deck builder splits them into three decks
// (src/lib/teamSealed.ts). Loaded only when the format is picked: the packs, the builder and its weights come with it.
import { prepareChoomsSealed } from '../../../lib/teamSealed';
import { teamProblems } from '../../../lib/teamRecord';
import { TeamFields, type TeamFormProps } from './TeamFields';

export default function SealedTeamsForm({ onStart, onShare, ...p }: TeamFormProps) {
  return (
    <TeamFields
      {...p}
      problems={teamProblems(p.value)}
      seedNote="The seed also decides what is in every pack. A deck builder splits each team’s packs into three decks; a captain sees a rival’s Legends, not the deck."
      onGo={() => onStart(prepareChoomsSealed(p.value, { bot: p.choices.bot, seed: p.choices.seed.seed }))}
      onLink={() => onShare(p.value, null)}
    />
  );
}
