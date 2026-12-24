import { Container, Graphics, Text } from "pixi.js";
import { eachMachine, isPitched, opposite, printerCells, type PrinterMachine, type World } from "../core";
import { cellCenter, type Layout } from "./layout";
import { COLORS, tokenColor } from "./palette";
import { directionOffset, drawChevron, shapePath } from "./shapes";

interface SlotTexts {
  readonly rank: Text;
  readonly count: Text;
}

/**
 * Imprimeurs : une bande de 8 emplacements numérotés, avec l'entrée et la sortie des Mesures à chaque bout.
 * Chaque emplacement montre la prochaine Note à imprimer et la hauteur de sa pile.
 * Redessinés quand le monde change ou à chaque tick (`tick`), pour suivre les piles.
 */
export class PrinterView {
  readonly view = new Container();
  private readonly g = new Graphics();
  private readonly pool: SlotTexts[] = [];
  private used = 0;
  private dirty = true;
  private renderedVersion = -1;

  constructor(
    private readonly world: World,
    private readonly layout: Layout,
  ) {
    this.view.addChild(this.g);
  }

  /** Un tick vient de passer : les piles ont pu changer. */
  tick(): void {
    this.dirty = true;
  }

  update(): void {
    if (!this.dirty && this.renderedVersion === this.world.version) return;
    this.dirty = false;
    this.renderedVersion = this.world.version;
    this.g.clear();
    this.used = 0;
    for (const machine of eachMachine(this.world)) if (machine.kind === "printer") this.draw(machine);
    for (const { rank, count } of this.pool.slice(this.used)) rank.visible = count.visible = false;
  }

  private draw(printer: PrinterMachine): void {
    const { cell } = this.layout;
    const { g } = this;
    const cells = printerCells(printer.x, printer.y, printer.dir).map(({ x, y }) => cellCenter(this.layout, x, y));
    const [back, front] = [cells[0], cells[cells.length - 1]];
    if (!back || !front) return;
    const half = cell * 0.44;
    const left = Math.min(back.x, front.x) - half;
    const top = Math.min(back.y, front.y) - half;
    g.roundRect(left, top, Math.abs(front.x - back.x) + 2 * half, Math.abs(front.y - back.y) + 2 * half, cell * 0.16);
    g.fill(COLORS.printer).stroke({ width: 3, color: COLORS.printerAccent });

    cells.forEach((c, i) => {
      const stock = printer.stocks[i] ?? [];
      const next = stock[0];
      // Un temps sur deux cases est plus clair : on repère les temps (1, 3, 5, 7) d'un coup d'œil.
      const box = cell * 0.36;
      g.roundRect(c.x - box, c.y - box, box * 2, box * 2, cell * 0.08).fill({ color: COLORS.printerSlot, alpha: i % 2 === 0 ? 1 : 0.45 });
      if (next) {
        const color = tokenColor(next.shape, next.degree, isPitched(next.shape));
        shapePath(g, next.shape, c.x, c.y + cell * 0.04, cell * 0.18).fill(color);
      }
      const { rank, count } = this.texts(this.used++);
      rank.text = String(i + 1);
      rank.position.set(c.x - cell * 0.31, c.y - cell * 0.34);
      count.text = stock.length > 1 ? String(stock.length) : "";
      count.position.set(c.x + cell * 0.33, c.y + cell * 0.36);
      rank.visible = count.visible = true;
    });

    const { dx, dy } = directionOffset(printer.dir);
    const behind = directionOffset(opposite(printer.dir));
    drawChevron(g, back.x + behind.dx * cell * 0.4, back.y + behind.dy * cell * 0.4, cell * 0.1, printer.dir, COLORS.bar);
    drawChevron(g, front.x + dx * cell * 0.42, front.y + dy * cell * 0.42, cell * 0.1, printer.dir, COLORS.bar);
  }

  private texts(i: number): SlotTexts {
    let texts = this.pool[i];
    if (!texts) {
      const create = (fontSize: number, fill: number, anchor: number): Text => {
        const text = new Text({ text: "", style: { fontSize, fill, fontFamily: "system-ui", fontWeight: "700" } });
        text.anchor.set(anchor);
        text.resolution = 3;
        this.view.addChild(text);
        return text;
      };
      texts = { rank: create(10, COLORS.printerAccent, 0), count: create(11, COLORS.text, 1) };
      this.pool[i] = texts;
    }
    return texts;
  }
}
