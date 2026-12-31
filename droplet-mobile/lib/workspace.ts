export type DropletWorkspace = "personal" | "professional";

let chosenThisSession: DropletWorkspace | null = null;

export function getChosenWorkspace(): DropletWorkspace | null {
  return chosenThisSession;
}

export function setChosenWorkspace(ws: DropletWorkspace | null): void {
  chosenThisSession = ws;
}
