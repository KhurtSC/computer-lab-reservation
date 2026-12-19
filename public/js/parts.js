// The hardware parts a student can name when reporting a hardware problem.
// The browser (the report form, the staff filter, the lists) and the server
// (src/services/issueRules.js) both read this file, so they always agree.
// The value is what is saved; the label is what people see.

export const PART_GROUPS = [
  {
    label: 'Input devices',
    parts: [
      ['keyboard', 'Keyboard'],
      ['mouse', 'Mouse'],
      ['webcam', 'Webcam'],
      ['microphone', 'Microphone'],
      ['headset', 'Headset'],
      ['scanner', 'Scanner'],
      ['card-reader', 'ID/card reader'],
      ['drawing-tablet', 'Drawing tablet'],
    ],
  },
  {
    label: 'Output devices',
    parts: [
      ['monitor', 'Monitor'],
      ['speakers', 'Speakers'],
      ['headphones', 'Headphones'],
      ['printer', 'Printer'],
      ['projector', 'Projector'],
    ],
  },
  {
    // Students cannot open the case, so these are named by what they notice.
    label: 'System unit',
    parts: [
      ['system-unit', 'System unit (no power, noise, overheating)'],
      ['power-supply', 'Power supply'],
      ['storage', 'Storage (hard drive or SSD)'],
      ['memory', 'Memory (RAM)'],
      ['fans', 'Fans'],
    ],
  },
  {
    label: 'Ports and cables',
    parts: [
      ['usb-ports', 'USB ports'],
      ['audio-jack', 'Audio jack'],
      ['display-cable', 'Display cable'],
      ['power-cable', 'Power cable'],
      ['avr-ups', 'AVR/UPS'],
    ],
  },
  {
    label: 'Other',
    parts: [['other-hardware', 'Other hardware']],
  },
];

// 'keyboard' -> 'Keyboard'
const LABELS = new Map(PART_GROUPS.flatMap((group) => group.parts));

export const PARTS = [...LABELS.keys()];

// The label to show, or '' when there is no part (an issue that is not about hardware).
export function partLabel(part) {
  return LABELS.get(part) ?? '';
}
