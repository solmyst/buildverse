// Everything on this address side by side, so nothing stays hidden behind an arrow or a menu.
export type FloorTab = [name: string, result?: string];
export const internshipTabs: FloorTab[] = [
  ["Motor insurance", "Team sales: 5 to 60 policies a day"],
  ["Test drives", "50 to 100+ bookings a day"],
  ["Phonebook", "4,000+ daily users"],
  ["First internship", "From research to a built feature"],
];
export default function FloorTabs({ label, tabs, floor, onFloor }: { label: string; tabs: FloorTab[]; floor: number; onFloor: (floor: number) => void }) {
  return (
    <nav className="floor-tabs" aria-label={label}>
      {tabs.map(([name, result], i) => (
        <button type="button" key={name} aria-current={i === floor ? "page" : undefined} onClick={() => i !== floor && onFloor(i)}>
          {name}{result && <span>{result}</span>}
        </button>
      ))}
    </nav>
  );
}
