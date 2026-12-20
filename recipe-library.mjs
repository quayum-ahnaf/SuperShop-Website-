// Starter shopping estimates for four people. Review against the store's recipes before production.
// All quantities are raw ingredients in g, ml or pcs, as indicated by the catalog.
const curry = {
  "Red Onions": 180,
  Ginger: 20,
  Garlic: 25,
  "Soybean Oil": 50,
  Turmeric: 4,
  Cumin: 4,
  "Chilli Powder": 4,
  Salt: 8,
};
const veg = {
  "Red Onions": 80,
  "Soybean Oil": 30,
  Turmeric: 3,
  "Green Chilli": 8,
  Salt: 5,
};
const rows = [
  [
    "Plain Rice",
    "সাদা ভাত",
    "bhat shada bhat",
    "Rice & grains",
    { "Miniket Rice": 400 },
  ],
  [
    "Plain Pulao",
    "সাদা পোলাও",
    "polao pulao",
    "Rice & grains",
    {
      "Chinigura Rice": 400,
      "Red Onions": 100,
      Ghee: 50,
      Cinnamon: 3,
      Cardamom: 2,
      Salt: 6,
    },
  ],
  [
    "Bhuna Khichuri",
    "ভুনা খিচুড়ি",
    "bhuna khichuri khichdi",
    "Rice & grains",
    { "Miniket Rice": 300, "Moong Dal": 180, ...curry, Ghee: 20 },
  ],
  [
    "Vegetable Khichuri",
    "সবজি খিচুড়ি",
    "sobji khichuri",
    "Rice & grains",
    {
      "Miniket Rice": 250,
      "Red Lentils": 150,
      Carrot: 150,
      Potatoes: 200,
      "Frozen Peas": 80,
      ...veg,
    },
  ],
  [
    "Chicken Khichuri",
    "মুরগির খিচুড়ি",
    "murgir khichuri",
    "Rice & grains",
    { "Miniket Rice": 300, "Red Lentils": 150, "Whole Chicken": 700, ...curry },
  ],
  [
    "Egg Fried Rice",
    "ডিম ফ্রাইড রাইস",
    "dim fried rice",
    "Rice & grains",
    {
      "Miniket Rice": 350,
      Eggs: 4,
      Carrot: 150,
      "Frozen Peas": 80,
      "Soybean Oil": 40,
      "Soy Sauce": 20,
      Salt: 4,
    },
  ],
  [
    "Chicken Curry",
    "মুরগির ঝোল",
    "murgir jhol mangsho",
    "Meat & fish",
    { "Whole Chicken": 1000, Potatoes: 300, ...curry },
  ],
  [
    "Chicken Bhuna",
    "মুরগি ভুনা",
    "murgi bhuna chicken bhuna",
    "Meat & fish",
    {
      "Whole Chicken": 1000,
      ...curry,
      "Vine Tomatoes": 150,
      "Plain Yogurt": 100,
    },
  ],
  [
    "Chicken Roast",
    "চিকেন রোস্ট",
    "murgir roast",
    "Meat & fish",
    {
      "Whole Chicken": 1000,
      "Red Onions": 250,
      "Plain Yogurt": 150,
      Ginger: 25,
      Garlic: 25,
      Ghee: 40,
      "Soybean Oil": 40,
      Cinnamon: 3,
      Cardamom: 2,
      Sugar: 15,
      Salt: 8,
    },
  ],
  [
    "Chicken Korma",
    "চিকেন কোরমা",
    "murgir korma",
    "Meat & fish",
    {
      "Whole Chicken": 800,
      "Red Onions": 200,
      "Plain Yogurt": 200,
      Ginger: 20,
      Garlic: 20,
      Ghee: 40,
      Cinnamon: 3,
      Cardamom: 2,
      "Green Chilli": 10,
      Salt: 8,
    },
  ],
  [
    "Beef Bhuna",
    "গরুর মাংস ভুনা",
    "gorur mangsho bhuna",
    "Meat & fish",
    { Beef: 800, ...curry, Coriander: 5 },
  ],
  [
    "Beef Curry",
    "গরুর মাংসের ঝোল",
    "gorur mangsher jhol",
    "Meat & fish",
    { Beef: 800, Potatoes: 400, ...curry },
  ],
  [
    "Mutton Curry",
    "খাসির মাংস",
    "khashir mangsho mutton",
    "Meat & fish",
    { Mutton: 800, Potatoes: 300, ...curry, "Plain Yogurt": 100 },
  ],
  [
    "Rui Fish Curry",
    "রুই মাছের ঝোল",
    "rui macher jhol",
    "Meat & fish",
    {
      "Rui Fish": 800,
      Potatoes: 250,
      "Vine Tomatoes": 150,
      ...curry,
      "Mustard Oil": 30,
    },
  ],
  [
    "Fish Fry",
    "মাছ ভাজা",
    "mach bhaja",
    "Meat & fish",
    {
      Tilapia: 800,
      Turmeric: 5,
      "Chilli Powder": 4,
      Salt: 8,
      "Mustard Oil": 60,
    },
  ],
  [
    "Hilsa Fry",
    "ইলিশ ভাজা",
    "ilish bhaja hilsha",
    "Meat & fish",
    { Hilsa: 800, Turmeric: 4, Salt: 8, "Mustard Oil": 60, "Green Chilli": 10 },
  ],
  [
    "Prawn Bhuna",
    "চিংড়ি ভুনা",
    "chingri bhuna",
    "Meat & fish",
    { Prawns: 600, ...curry, "Vine Tomatoes": 200 },
  ],
  [
    "Egg Curry",
    "ডিমের ঝোল",
    "dimer jhol dim curry",
    "Dairy & eggs",
    { Eggs: 8, Potatoes: 250, ...curry },
  ],
  [
    "Egg Bhuna",
    "ডিম ভুনা",
    "dim bhuna",
    "Dairy & eggs",
    {
      Eggs: 8,
      "Red Onions": 200,
      "Vine Tomatoes": 150,
      ...veg,
      Garlic: 15,
      Cumin: 4,
    },
  ],
  [
    "Omelette",
    "ডিমের অমলেট",
    "dim omelet mamlet",
    "Dairy & eggs",
    {
      Eggs: 4,
      "Red Onions": 60,
      "Green Chilli": 8,
      "Soybean Oil": 20,
      Salt: 3,
    },
  ],
  [
    "Masoor Dal",
    "মসুর ডাল",
    "mosur dal daal",
    "Rice & grains",
    { "Red Lentils": 250, ...veg, Garlic: 15 },
  ],
  [
    "Moong Dal",
    "মুগ ডাল",
    "mug dal daal",
    "Rice & grains",
    { "Moong Dal": 250, ...veg, Ginger: 10, Cumin: 3 },
  ],
  [
    "Dal Bhorta",
    "ডাল ভর্তা",
    "dal vorta daal bhorta",
    "Rice & grains",
    {
      "Red Lentils": 200,
      "Red Onions": 70,
      "Green Chilli": 10,
      "Mustard Oil": 20,
      Garlic: 10,
      Salt: 4,
    },
  ],
  [
    "Tomato Bhorta",
    "টমেটো ভর্তা",
    "tomato vorta",
    "Fruit & vegetables",
    {
      "Vine Tomatoes": 500,
      "Red Onions": 60,
      "Green Chilli": 10,
      "Mustard Oil": 20,
      Salt: 4,
    },
  ],
  [
    "Egg Bhorta",
    "ডিম ভর্তা",
    "dim bhorta vorta",
    "Dairy & eggs",
    {
      Eggs: 4,
      "Red Onions": 60,
      "Green Chilli": 8,
      "Mustard Oil": 15,
      Salt: 3,
    },
  ],
  [
    "Aloo Bhaji",
    "আলু ভাজি",
    "alu bhaji",
    "Fruit & vegetables",
    { Potatoes: 600, ...veg },
  ],
  [
    "Mixed Vegetable Curry",
    "মিশ্র সবজি",
    "mixed sobji shobji",
    "Fruit & vegetables",
    { Potatoes: 250, Carrot: 200, "Frozen Peas": 100, Cabbage: 200, ...veg },
  ],
  [
    "Cabbage Bhaji",
    "বাঁধাকপি ভাজি",
    "badhakopi bhaji",
    "Fruit & vegetables",
    { Cabbage: 600, Potatoes: 200, ...veg, Cumin: 3 },
  ],
  [
    "Spinach Bhaji",
    "পালং শাক ভাজি",
    "palong shak bhaji",
    "Fruit & vegetables",
    { Spinach: 600, ...veg, Garlic: 20 },
  ],
  [
    "Okra Bhaji",
    "ঢেঁড়স ভাজি",
    "dherosh bhaji bhendi",
    "Fruit & vegetables",
    { Okra: 600, ...veg },
  ],
  [
    "Papaya Curry",
    "পেঁপের তরকারি",
    "pepe torkari",
    "Fruit & vegetables",
    { Papaya: 600, Potatoes: 200, ...veg, Garlic: 15 },
  ],
  [
    "Vegetable Pakora",
    "সবজি পাকোড়া",
    "sobji pakora bora",
    "Snacks & drinks",
    {
      "Atta Flour": 150,
      Carrot: 100,
      Cabbage: 150,
      "Red Onions": 100,
      "Green Chilli": 10,
      Salt: 5,
      "Soybean Oil": 150,
    },
  ],
  [
    "Potato Chop",
    "আলুর চপ",
    "alur chop",
    "Snacks & drinks",
    {
      Potatoes: 500,
      "Atta Flour": 100,
      Eggs: 1,
      "Red Onions": 60,
      "Green Chilli": 10,
      "Soybean Oil": 150,
      Salt: 5,
    },
  ],
  [
    "Suji Halwa",
    "সুজির হালুয়া",
    "suji halua",
    "Snacks & drinks",
    {
      Semolina: 200,
      Sugar: 150,
      Ghee: 70,
      "Whole Milk": 400,
      Cardamom: 2,
      Raisins: 30,
    },
  ],
  [
    "Suji Porridge",
    "দুধ সুজি",
    "dudh suji",
    "Dairy & eggs",
    { Semolina: 100, "Whole Milk": 700, Sugar: 60, Cardamom: 1 },
  ],
  [
    "Milk Tea",
    "দুধ চা",
    "dudh cha tea",
    "Snacks & drinks",
    { Tea: 12, "Whole Milk": 400, Sugar: 40 },
  ],
  [
    "Lemon Drink",
    "লেবুর শরবত",
    "lebur shorbot lemonade",
    "Snacks & drinks",
    { Lime: 150, Sugar: 100, Salt: 2 },
  ],
  [
    "Mango Lassi",
    "আমের লাচ্ছি",
    "amer lassi lacchi",
    "Snacks & drinks",
    { Mango: 500, "Plain Yogurt": 500, "Whole Milk": 200, Sugar: 60 },
  ],
  [
    "Cucumber Salad",
    "শসার সালাদ",
    "shoshar salad",
    "Fruit & vegetables",
    {
      Cucumber: 400,
      "Vine Tomatoes": 200,
      "Red Onions": 60,
      Lime: 60,
      Salt: 3,
    },
  ],
  [
    "Roti",
    "রুটি",
    "ruti chapati",
    "Rice & grains",
    { "Atta Flour": 400, Salt: 4 },
  ],
  [
    "Paratha",
    "পরোটা",
    "porota parota",
    "Rice & grains",
    { "Atta Flour": 400, "Soybean Oil": 60, Salt: 5 },
  ],
  [
    "French Toast",
    "ডিম পাউরুটি",
    "dim pauruti french toast",
    "Snacks & drinks",
    { Bread: 300, Eggs: 4, "Whole Milk": 150, "Soybean Oil": 30, Salt: 3 },
  ],
];
export const library = rows.map(
  ([name, bn, aliases, category, ingredients]) => ({
    name,
    bn,
    aliases: aliases.split(" "),
    search: aliases,
    category,
    serves: 4,
    ingredients,
  }),
);
export function installRecipes(db) {
  const result = { added: 0, existing: 0, skipped: [] };
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const r of library) {
      if (
        db
          .prepare("select id from recipes where name=? collate nocase")
          .get(r.name)
      ) {
        result.existing++;
        continue;
      }
      const mapped = [],
        missing = [];
      for (const [name, amount] of Object.entries(r.ingredients)) {
        const unit = ["Eggs"].includes(name)
          ? "pcs"
          : ["Soybean Oil", "Mustard Oil", "Whole Milk", "Soy Sauce"].includes(
                name,
              )
            ? "ml"
            : "g";
        const p = db
          .prepare(
            "select id from products where name=? collate nocase and unit=? and active=1 order by size desc,id limit 1",
          )
          .get(name, unit);
        if (p) mapped.push([p.id, amount]);
        else missing.push(name + " (" + unit + ")");
      }
      if (missing.length) {
        result.skipped.push({ name: r.name, missing });
        continue;
      }
      const id = db
        .prepare("insert into recipes(name,serves) values(?,?)")
        .run(r.name, r.serves).lastInsertRowid;
      for (const [pid, n] of mapped)
        db.prepare("insert into ingredients values(?,?,?)").run(id, pid, n);
      result.added++;
    }
    db.exec("COMMIT");
    return result;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
