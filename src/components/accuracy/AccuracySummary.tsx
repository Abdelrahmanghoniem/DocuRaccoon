import { OVERALL_RIGHT, PLANTED_TOTAL, WARNINGS } from "@/accuracy/results";
import { Meter } from "@/vendor/boardui/meter";
import { PopNumber } from "./PopNumber";

const percent = (part: number, all: number) => `${Math.floor((100 * part) / all)}%`;

const FIGURES = [
  {
    number: `${OVERALL_RIGHT}%`,
    share: OVERALL_RIGHT / 100,
    title: "right overall",
    text: `Out of 100 answers, ${OVERALL_RIGHT} were right. Nearly all the others were “can’t tell”, where it admits that it isn’t sure.`,
  },
  {
    number: percent(WARNINGS.real, WARNINGS.different),
    share: WARNINGS.real / WARNINGS.different,
    title: "of its warnings are real mistakes",
    text: "The others are false alarms. So when it warns you, look at the two sides it shows before you change anything.",
  },
  {
    number: percent(PLANTED_TOTAL.found, PLANTED_TOTAL.all),
    share: PLANTED_TOTAL.found / PLANTED_TOTAL.all,
    title: "of hidden mistakes get found",
    text: "We hid mistakes on purpose. When it didn’t find one, it said “can’t tell”.",
  },
];

/** The overall score, and beside it the two numbers that keep it honest. Most docs are right, so the score alone would flatter. */
export function AccuracySummary() {
  return (
    <div className="figures">
      {FIGURES.map(({ number, share, title, text }) => (
        <div key={title} className="figure">
          <strong>
            <PopNumber>{number}</PopNumber>
          </strong>
          <Meter aria-label={`${number} ${title}`} value={share} maxValue={1} valueLabel={number} showValueLabel={false} variant="dashes" size="lg" className="share" />
          <span>{title}</span>
          <p>{text}</p>
        </div>
      ))}
    </div>
  );
}
