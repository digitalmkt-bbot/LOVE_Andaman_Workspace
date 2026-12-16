export interface WorkAction {
  type: string;
  id: string;
  x: string;
  primary: boolean;
  label: string;
}

interface WorkStage {
  stage: string;
  bg: string;
  fg: string;
}

interface WorkRow extends WorkStage {
  key: string;
  no: string;
  title: string;
  sub: string;
  owner: string;
  silent: string;
  engine: string;
  chips: string;
  cost: string;
}

export interface WorkDetail extends WorkStage {
  key: string;
  id: string;
  kind: string;
  no: string;
  titleHtml: string;
  tools: string;
  project: string;
  owner: string;
  noOwner: boolean;
  meta: string;
  park: boolean;
  done: boolean;
  timeline: { label: string; state: string; when: string; detail: string }[];
  next: string;
  buttons: WorkAction[];
  showNote: boolean;
  photos: string;
  links: string;
}

interface WorkGroup {
  key: string;
  label: string;
  sub: string;
  cost: string;
  link?: { kind: string; id: string; label: string } | { view: string; label: string };
  rows: WorkRow[];
}

export interface WorkBoard {
  requestedItem: string;
  stage: number;
  filter: string;
  oil: boolean;
  oilChip: string;
  oilHtml: string;
  can: boolean;
  tabs: { view: string; label: string }[];
  detail: WorkDetail | null;
  groups: WorkGroup[];
  fleet: number;
  down: number;
  withWork: number;
  open: number;
  silent: number;
  noOwner: number;
  money: string;
  stages: { label: string; description: string; count: number }[];
  boats: { id: string; name: string; state: string; status: string; meta: string; sub: string; avatar: string; count: number }[];
  current: { id: string; isBoat: boolean; meta: string; blockers: string[] } | null;
  openOnBoat: number;
  totals: string;
}

export interface FleetWorkBridge {
  read(): WorkBoard;
  styles(): string;
  t(key: string): string;
  tp(key: string, ...values: (string | number)[]): string;
  boat(id: string): void;
  pick(boat: string, key: string): void;
  stage(index: number): void;
  filter(key: string): void;
  go(kind: string, id: string): void;
  nav(view: string): void;
  add(): void;
  action(type: string, id: string, argument: string): unknown;
}
