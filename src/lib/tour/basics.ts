/**
 * General viewing checklist (R4.6, R5.8). Advice for any NYC flat: no claims about a specific
 * building, no numbers, no legal statements. Shown under its own "general" label.
 */
export const BASICS_HEADING = "No ghosts on record. Still check these basics.";

export const BASICS_LABEL = "General checks for any flat. These are not based on this building's records.";

export const BASICS: readonly { area: string; check: string }[] = [
  { area: "Taps & hot water", check: "Run the hot tap in the kitchen and bathroom and see how long it takes to get hot. Check the water pressure." },
  { area: "Ceilings & sinks", check: "Look at the ceilings, under the sinks and around the windows for stains, bubbling paint or a musty smell." },
  { area: "Kitchen cabinets", check: "Open the cabinets and look along the baseboards for droppings, dead insects or traps." },
  { area: "Detectors", check: "Press the test button on the smoke and carbon monoxide detectors." },
  { area: "Outlets & stove", check: "Look for loose or scorched outlets, and check that the stove burners light." },
  { area: "Windows", check: "Check that the windows open, close and lock." },
  { area: "Ask the broker", check: "Who do I call for repairs, and how fast do they usually come? Is heat included, and who controls it?" },
];
