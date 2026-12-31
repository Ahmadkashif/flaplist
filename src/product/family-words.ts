import type { Say } from "../engine/types.ts";

/** What the family reads. Spanish and Tagalog were written for this product and still need a native speaker's check. */
export const family = {
  skip: { en: "Skip to content", es: "Ir al contenido", tl: "Pumunta sa nilalaman" },
  lang: { en: "Language", es: "Idioma", tl: "Wika" },
  title: { en: "Your box to", es: "Su caja para", tl: "Ang kahon mo papuntang" },
  lead: { en: "Write down everything in the box, one thing at a time. Your list goes to", es: "Escriba todo lo que va en la caja, una cosa a la vez. Su lista llega a", tl: "Isulat ang lahat ng laman ng kahon, isa-isa. Mapupunta ang listahan mo sa" },
  shut: { en: "This list is finished. To change something, ask", es: "Esta lista ya está terminada. Para cambiar algo, pregunte en", tl: "Tapos na ang listahang ito. Kung may babaguhin, magtanong sa" },
  tip1: { en: "Say the thing itself: \"cotton T-shirt\", not \"clothes\".", es: "Diga la cosa misma: \"camiseta de algodón\", no \"ropa\".", tl: "Sabihin ang mismong gamit: \"T-shirt na koton\", hindi \"damit\"." },
  tip2: { en: "Say how many, and what one is worth: \"3 T-shirts $8\".", es: "Diga cuántas y cuánto vale una: \"3 camisetas $8\".", tl: "Sabihin kung ilan at magkano ang isa: \"3 T-shirt $8\"." },
  tip3: { en: "Put gifts inside gifts on the list too.", es: "Anote también lo que va dentro de otra cosa.", tl: "Isama rin sa listahan ang nakalagay sa loob ng ibang gamit." },
  what: { en: "What is in the box?", es: "¿Qué hay en la caja?", tl: "Ano ang laman ng kahon?" },
  hint: { en: "One thing on each line. Any order.", es: "Una cosa en cada línea, en cualquier orden.", tl: "Isang gamit sa bawat linya. Kahit anong ayos." },
  add: { en: "Add to my list", es: "Añadir a mi lista", tl: "Idagdag sa listahan" },
  total: { en: "Total value", es: "Valor total", tl: "Kabuuang halaga" },
  left: { en: "things still have a question. You can send the list anyway and finish at the store.", es: "cosas todavía tienen una pregunta. Puede enviar la lista y terminar en la tienda.", tl: "gamit ang may tanong pa. Puwede mong ipadala ang listahan at tapusin sa tindahan." },
  true: { en: "This is everything in the box, and the values are true.", es: "Esto es todo lo que hay en la caja, y los valores son verdaderos.", tl: "Ito ang lahat ng laman ng kahon, at totoo ang mga halaga." },
  done: { en: "Send my list to the store", es: "Enviar mi lista a la tienda", tl: "Ipadala ang listahan sa tindahan" },
  thanks: { en: "The store has your list. You can still change it until they close it.", es: "La tienda ya tiene su lista. Puede cambiarla hasta que la cierren.", tl: "Nasa tindahan na ang listahan mo. Puwede mo pa itong baguhin hanggang isara nila." },
  out: { en: "Taken out", es: "Lo que sacó", tl: "Mga inalis" }, back: { en: "Put it back", es: "Devolver", tl: "Ibalik" },
  foot: { en: "This page shows only your list. The store checks it against the rules, and customs decides.", es: "Esta página muestra solo su lista. La tienda la revisa con las reglas y la aduana decide.", tl: "Listahan mo lang ang nasa pahinang ito. Sinusuri ito ng tindahan ayon sa mga patakaran, at customs ang nagpapasya." },
} satisfies Record<string, Say>;
