// All longer texts.
export const INTRO = [
  'It began on the coast. The lights went out, one town after the other, and where they had been there was only the Dusk.',
  'It is a storm that does not end. It eats the land, and it always comes from behind.',
  'But it is slower than a train. So you took the last one that was still running, and you have not stopped since.',
];
export const LETTERS = {   // read when you leave a station, by world and leg
  hills: ['A note on the signal box: "Haven at Millgate still has walls. If you read this, keep the fire high. Tilda"', 'An old map on a wall. Somebody drew the line all the way to the sea and wrote: THE LIGHT IS STILL ON.', '"They took our handcars first, then our coal. The one with the skull flag gives the orders. Tilda"', 'Scratched into a bench: "The Dusk stops at iron walls. Nobody knows why. Maybe it is afraid of being shut in."', '"He is waiting before Millgate. He throws bombs. My brother hit one back with a shovel. It worked. Tilda"'],
  canyon: ['"You made it past the skull flag! Then you can make it here too. The bridges are rotten: go slowly. Tilda"', 'A torn newspaper: IRONHEAD STOLEN FROM ARMY YARD. TRAIN WITH TWO GUNS AT LARGE.', '"I counted eleven trains in spring. Yours is the only smoke I see now. Tilda"', 'Painted on a rock: "It is not a storm. Storms do not follow you."', '"Ironhead drives on the back track before Copper Wall. Its guns are slow. Its bombs are yours, if you are quick. Tilda"'],
};
export const HAVEN = {
  hills: { who: 'Tilda', rig: 'woman', lines: ['You are real! I saw your smoke for two days and did not dare to believe it.', 'The gate holds the Dusk back. You can rest, change the order of your wagons and build. It will wait outside. It always waits.', 'Beyond here is the Red Canyon. My brother drove down that line and never wrote again. If you find him, tell him the kettle is on.'] },
  canyon: { who: 'Old Bram', rig: 'keeper', lines: ['Bram, that is me. Tilda sent you? Then the kettle is still on. Good.', 'Ironhead was my train once. I am not sorry that it is scrap now.', 'The line north is snowed in. My people are digging, day and night. Until it is free you can run the side lines and make your train stronger. You will need it up there.'] },
};
export const TIPS = {
  start: ['Go right to the firebox and hold {use} to shovel coal.', 'Fire makes speed. Speed keeps you ahead of the Dusk.'],
  hooks: 'Sacks of coal hang over the track! Climb onto a roof (up at a ladder) and jump when they come.',
  raid: 'Raiders! They wreck your wagons. Hit them with {hit}.', tunnel: 'Tunnel! Get off the roof!', bridge: 'Bridge ahead. Slow down to 9 with {brake}!', bridge0: 'Bridge ahead. Enjoy the view.',
  block: 'Roadblock! Slow down with {brake}, or shoot it with the cannon.', station: 'Station! The train never stops. Get off (down at a platform between wagons), grab what you can, and get back on before the last wagon is gone.',
  fire: 'is on fire! Go there and hold {use}.', hot: 'The boiler is too hot! Vent steam with {brake}.', low: 'The fire is low. Shovel coal!', dusk: 'The Dusk is close! Get the fire up!', bomb: 'Hit the bombs back with {hit} before they go off!', haven: 'A Haven. The train can rest here. Get off and look around. Pull the whistle in the cab when you want to leave.', full: 'You cannot carry more of this. A storage wagon helps.',
};
