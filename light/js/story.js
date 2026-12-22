// Every text of the story, and when it appears.
import { PLACES } from './map.js';
const at = (k, dx = 0, dz = 0) => { const p = PLACES[k], c = Math.cos(p.r), s = Math.sin(p.r); return { x: p.x + dx * c + dz * s, z: p.z - dx * s + dz * c }; };

export const INTRO = [
  'The letter said: lighthouse keeper wanted. Food, a bed, and quiet.',
  'The boat brought you here at dawn. The boatman did not want to come ashore. He did not even stop the engine.',
  'The old keeper, Elias, was supposed to meet you at the jetty. Nobody was there. Only the fog.',
];
// things to read. y: height above the ground, paper: a sheet of paper lies there
export const FINDS = [
  { id: 'note', name: 'Note from Elias', x: 2.75, z: 2.6, y: .9, home: true, label: 'Read the note', text: ['Keep it burning.', 'Whatever you hear, whatever they tell you. Keep it burning.', 'E.'], after: 'There is no date on it.' },
  { id: 'clock', name: 'The clock in the lighthouse', x: 4.35, z: 1.75, y: 2, home: true, label: 'Look at the clock', text: ['Ten past four. It is not ticking.'], after: 'You wind it up. It still does not tick.' },
  { id: 'hooks', name: 'An empty hook', x: -3.75, z: 2.9, y: 1.7, home: true, label: 'Look at the coat hooks', text: ['Three hooks. One old raincoat.', 'Under the empty hook in the middle somebody has painted: KEEPER.'], after: 'Wherever Elias went, he took his coat.' },
  { id: 'boat', name: 'The rowing boat', ...at('rowboat'), y: .7, label: 'Look into the boat', text: ['Four suitcases, packed in a hurry. Winter clothes. A photo of a family in front of a fishing hut. A teddy bear, sitting up straight, as if it is waiting.', 'The oars are ready. The boat never left.'], after: 'Who packs everything and then stays?' },
  { id: 'drawing', name: 'A child\'s drawing', ...at('seat', 1.5, 0), y: 1.35, label: 'Look at the drawing', text: ['A lighthouse, and beside it a man who is almost as tall as the tower. His coat has two rows of buttons.', 'Under it, in careful letters: MY PAPA MAKES THE LIGHT.'], after: 'It has been nailed to the post for a long time, but the colours are still bright.' },
  { id: 'log', name: 'Page from a ship\'s log', x: -161, z: 27.5, y: .1, paper: true, label: 'Read the wet page', text: ['Fog since noon. Never seen it so thick. It came up from the land, not from the sea.', 'We steer for the lighthouse. The light is very bright tonight. It looks as if the fog is coming out of it.', 'That cannot be right.'], after: 'The rest of the page is washed away.' },
  { id: 'net', name: 'Name on a net', ...at('jetty', -4.5, -11.5), y: 1.2, label: 'Look at the nets', text: ['The nets are mended and hung up to dry. They are dry. They have been dry for a long time.', 'A wooden tag says: PETTER HOLM. BEST EARS ON THE COAST.'], after: 'Somebody was proud of him.' },
  { id: 'hut', name: 'Dinner in the fishing hut', ...at('hut', .9, -.5), y: .9, label: 'Look at the table', need: 'pry', text: ['Three plates. Fish, potatoes, a pot in the middle. Nobody has touched it. It does not smell. It is not even dry.', 'The chairs are pushed back, as if everybody stood up at the same moment.'], after: 'The clock on the wall says ten past four.' },
  { id: 'shed', name: 'Tin box in the shed', ...at('shed', -.7, -1.05), y: 1.25, need: 'pry', label: 'Open the tin box', text: ['Receipts for copper wire. Glass tubes. Forty barrels of oil. All of it delivered to the lighthouse, all of it signed by Elias.', 'On the back of the last one: "She says it will be loud. I will build it anyway. It must not see the village."'], after: 'It?' },
  { id: 'dress', name: 'Stones on the beach', x: 184, z: 34, y: .1, label: 'Look at the stones', text: ['White stones, laid out in rows of seven. Somebody has counted days here.', 'You count them too. Forty.'], after: 'The last row is not finished.' },
];
export const CALLS = [
  { when: (S) => S.up.radio, lines: [['Mara', 'Hello? Is somebody there? Please. Is somebody there?'], ['Noa', 'Yes! Yes, I can hear you! Who are you?'], ['Mara', 'If you can hear me: my name is Mara. I am in the other lighthouse, across the water. I cannot get out.'], ['Noa', 'Are you hurt? Where is everybody?'], ['Mara', 'Keep the light burning. That is the most important thing. Keep the light burning.'], ['Noa', 'I will. Mara? I will.']] },
  { when: (S) => S.trips >= S.callTrip + 1, lines: [['Mara', 'There are some who cannot see. They only hear. When one comes close, stand still. Do not run. It will walk right past you.'], ['Noa', 'Some who? Mara, what are they?'], ['Mara', 'I used to be so afraid of them. Stand still, and it will walk right past you.']] },
  { when: (S) => S.trips >= S.callTrip + 2, lines: [['Mara', 'I scratch the days into the wall. Today is day forty.'], ['Noa', 'Forty days? What do you eat? How did you get there?'], ['Mara', 'Sometimes I see your light from here. Then I am not so alone.'], ['Noa', 'Hold on. I am coming to get you.']] },
  { when: (S) => S.up.beam, lines: [['Mara', 'Now you can see the shore again. Is it not beautiful?'], ['Noa', 'It is. How do you know that I can see it?'], ['Mara', 'The road to the village starts in the north-east. It is under water at this time of year. Wear boots.'], ['Noa', 'At this time of year? Mara, which month do you think it is?'], ['', 'The radio clicks twice and goes quiet.']] },
  { when: (S) => S.up.beam && S.trips >= S.callTrip + 1, lines: [['Mara', 'I scratch the days into the wall. Today is day forty.'], ['Noa', 'You told me that before.'], ['Mara', 'Sometimes I see your light from here. Then I am not so alone.'], ['Noa', 'Mara? Can you hear me?'], ['', 'Click. Click.']] },
];
// what you read when the lantern went out and you wake up at home
export const WAKE = [
  'You wake up in your bed. You do not remember walking home.\nYour boots stand beside the door, side by side. You never do that.',
  'Your bed again. The blanket is tucked in.\nThere are wet footprints on the floor. They are very large, and they lead out.',
  'You remember cold hands, and being lifted up. Careful, like something that could break.\nThen your bed.',
  'You wake up at home. Your lantern stands on the table.\nSomebody has cleaned the glass.',
];
export const END1 = ['The fog opens for a moment, and there it is. Roofs. A church tower. Not one window with a light.', 'He stands in the middle of the road. He is taller than the doors.', 'He does not come closer. He lifts one hand, slowly, the way you do when you want to say: stop. Or: hello.', 'Then the fog closes again.'];

export function goal(S) {
  if (!S.lamp) return 'Light the lamp on the table';
  if (S.end1) return 'End of part 1. The shore is still yours to explore';
  if (!S.trips && !S.out) return 'Go outside and look for scrap and oil';
  if (!S.up.tank && !S.up.burner) return 'Bring home scrap and oil to improve the lantern';
  if (!S.up.work) return 'Repair the workshop';
  if (!S.up.radio) return 'Repair the radio';
  if (!S.heard[0]) return 'Listen to the radio';
  if (!S.up.beam) return 'Light the great lamp to clear the Shore';
  if (!S.up.boots) return 'Make boots for the flooded road';
  return 'Follow the flooded road in the north-east';
}
