export type Lang = "en" | "es" | "tl";
export type Say = Record<Lang, string>;
/** What a thing is, as far as the rules care. */
export type Tag =
  | "clothing" | "food" | "meat" | "pork" | "fish" | "dairy" | "whey" | "chocolate" | "sweets" | "produce" | "bakery" | "seeds" | "plant" | "citrus" | "coffee" | "coffee-instant" | "coffee-ground"
  | "cocoa" | "sugar" | "honey" | "cornmeal" | "condensed-milk" | "oil" | "liquid" | "glass" | "powder" | "alcohol" | "flammable" | "aerosol" | "matches" | "lighter"
  | "tobacco" | "vape" | "medicine" | "supplement" | "cosmetic" | "jewelry" | "gold-silver" | "cash" | "weapon" | "toy-weapon" | "knife" | "lottery" | "gambling"
  | "electronic" | "phone" | "lithium" | "loose-lithium" | "paint" | "baby-bottle" | "book" | "whistle" | "animal" | "perishable" | "bleach"
  | "fragile" | "melts" | "used" | "boxed";
export type AskId = "who" | "fiber" | "upper" | "outside" | "pot" | "cup" | "bottle" | "coffee" | "battery" | "state" | "meat" | "bed" | "metal" | "chocolate" | "pasta" | "shaver" | "sheet";
export type Answers = Partial<Record<AskId, string>>;
export type Choice = { id: string; say: Say; /** English words put into the description. */ put: string; /** Words that give the answer without asking. */ words: string[]; tags?: Tag[] };
export type Ask = { id: AskId; say: Say; choices: Choice[] };
export type Good = {
  id: string;
  /** Description template. {who}, {fiber} and so on are replaced by the answers. */
  en: string;
  name: Say;
  words: string[];
  ask?: AskId[];
  /** One code, or codes by answers joined with a comma, "*" for any. First match wins. */
  code: string | [string, string][];
  /** Usual weight of one, in grams. A starting point the clerk changes. */
  grams: number;
  tags?: Tag[];
};
