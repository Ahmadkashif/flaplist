// npm run eval: the 40 boxes worked by hand, through the checker.
import { runBoxes } from "./boxes.run.ts";
const r = runBoxes();
console.log(`${r.whole} of ${r.boxes} boxes and ${r.right} of ${r.lines} lines get the answer worked out by hand.`);
if (r.wrong.length) { console.log(r.wrong.join("\n")); process.exitCode = 1; }
