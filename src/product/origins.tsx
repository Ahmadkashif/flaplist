/** Countries often found on tags, for the "Made in" fields. */
const list = "China,Vietnam,Bangladesh,India,Indonesia,Pakistan,Cambodia,Mexico,United States,Honduras,Guatemala,El Salvador,Nicaragua,Dominican Republic,Haiti,Colombia,Peru,Brazil,Canada,Philippines,Thailand,Malaysia,Taiwan,South Korea,Japan,Sri Lanka,Turkey,Italy,Spain,Portugal,France,Germany,Netherlands,Switzerland,United Kingdom,Ecuador".split(",");
export const Origins = () => <datalist id="origins">{list.map((c) => <option key={c} value={c} />)}</datalist>;
