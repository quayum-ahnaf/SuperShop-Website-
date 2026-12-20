import { categories } from "./public/math.js";
export function seed(run, user, act) {
  for (const role of ["customer", "picker", "cashier", "admin"])
    user(role + "@demo.local", role, "Smart1234!", role);
  for (const name of ["Bengal Foods", "Dhaka Fresh", "Delta Wholesale"])
    run(
      "insert into suppliers(name,terms,address) values(?,'Net 30','Dhaka')",
      name,
    );
  const rows = [
    "Vine Tomatoes|0|1000|g|100|Farm Fresh|20",
    "Sagor Bananas|0|12|pcs|120|Narsingdi|10",
    "Basmati Rice|1|1000|g|320|Royal Harvest|40",
    "Whole Chicken|2|1000|g|270|Kazi Farms|20",
    "Whole Milk|3|1000|ml|110|Fresh Dairy|10",
    "Red Onions|0|500|g|45|Local",
    "Plain Yogurt|3|500|g|125|Aarong",
    "Soybean Oil|4|1000|ml|185|Fresh",
    "Ginger|0|100|g|32|Local",
    "Garlic|0|100|g|28|Local",
    "Biryani Masala|5|40|g|65|Radhuni",
    "Red Lentils|1|500|g|85|Teer",
    "Atta Flour|1|1000|g|75|Fresh",
    "Dates|6|500|g|450|Sahara",
    "Chickpeas|1|500|g|90|Teer",
    "Orange Juice|6|1000|ml|160|Pran",
    "Eggs|3|12|pcs|150|Kazi Farms",
    "Sugar|4|1000|g|135|Fresh",
    "Beef|2|1000|g|800|Bengal",
    "Potatoes|0|1000|g|55|Local",
    "Bath Soap|8|1|pack|65|Keya",
    "Detergent|11|500|g|120|Wheel",
    "Tissues|9|1|pack|80|Bashundhara",
    "Biscuits|6|200|g|60|Olympic",
    "Basmati Rice|1|500|g|150|Chashi",
    "Whole Milk|3|500|ml|55|Milk Vita",
  ];
  const extra = [
    "Green Chilli,Carrot,Cabbage,Spinach,Okra,Mango,Guava,Orange,Apple,Cucumber,Lime,Papaya,Jackfruit,Pineapple",
    "Miniket Rice,Nazirshail Rice,Chinigura Rice,Moong Dal,Oats,Semolina",
    "Rui Fish,Hilsa,Tilapia,Prawns,Mutton,Chicken Breast",
    "Butter,Cheese,Ghee,Paneer",
    "Mustard Oil,Salt,Vinegar,Tomato Sauce,Soy Sauce",
    "Turmeric,Cumin,Coriander,Cinnamon,Cardamom,Black Pepper,Chilli Powder",
    "Chanachur,Peanuts,Tea,Coffee,Chips,Chocolate,Raisins,Crackers",
    "Paratha,Samosa,Nuggets,Spring Rolls,Frozen Peas,Frozen Fries",
    "Shampoo,Toothpaste,Hair Oil,Toothbrush,Handwash",
    "Foil,Batteries,Paper Cups,Kitchen Roll,Trash Bags",
    "Diapers,Baby Wipes,Baby Lotion,Baby Soap,Baby Shampoo",
    "Dish Soap,Floor Cleaner,Sponges,Bleach,Glass Cleaner",
  ];
  extra.forEach((group, c) =>
    group
      .split(",")
      .forEach((name, i) =>
        rows.push(
          [
            name,
            c,
            c >= 8 ? 1 : c === 5 ? 100 : 500,
            c >= 8 ? "pack" : ["Mustard Oil","Soy Sauce"].includes(name) ? "ml" : "g",
            (c === 2 ? 300 : 50) + i * 25,
            ["Fresh", "Bengal", "Pran"][i % 3],
          ].join("|"),
        ),
      ),
  );
  rows.push("Bread|6|400|g|70|Local");
  rows.forEach((r, i) => {
    const [name, c, size, unit, price, brand, d = 0] = r.split("|"),
      stock = i % 17 === 16 ? 4 : 200;
    run(
      "insert into products(name,category,size,unit,price,brand,discount,sku,barcode,cost,stock,minimum,aisle,shelf,supplier,active) values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)",
      name,
      categories[c],
      size,
      unit,
      price,
      brand,
      d,
      "SB" + (1001 + i),
      String(894100000000 + i),
      Math.floor(+price * 0.68),
      stock,
      10,
      +c + 1,
      "B" + ((i % 8) + 1),
      (i % 3) + 1,
    );
    run("update products set tax=0 where id=?", i + 1);
    run(
      "insert into ledger(pid,kind,qty,at) values(?,'Opening',?,?)",
      i + 1,
      stock,
      Date.now() - 31 * 86400000,
    );
  });
  for (const [name, items] of Object.entries({
    "Chicken Biryani": {
      3: 600,
      4: 1000,
      6: 300,
      7: 200,
      8: 125,
      9: 30,
      10: 30,
      11: 40,
    },
    "Beef Tehari": { 3: 500, 19: 600, 6: 200, 8: 80, 11: 30, 10: 20 },
    Khichuri: { 3: 350, 12: 200, 20: 300, 8: 40, 6: 100 },
    "Aloo Bhorta": { 20: 500, 6: 60, 27: 10, 8: 15 },
    Pancakes: { 13: 250, 17: 2, 5: 300, 18: 30, 8: 20 },
    Chola: { 15: 250, 6: 100, 1: 100, 27: 10 },
    Payesh: { 3: 80, 5: 1000, 18: 120 },
    "Banana Smoothie": { 2: 4, 5: 600, 7: 200 },
  })) {
    const id = run(
      "insert into recipes(name,serves) values(?,4)",
      name,
    ).lastInsertRowid;
    for (const [pid, n] of Object.entries(items))
      run("insert into ingredients values(?,?,?)", id, pid, n);
  }
  run(
    "insert into campaigns values(1,'Welcome offer','BAZAR10','Percent',10,'','','500','2024-01-01','2035-12-31',500,1)",
  );
  run(
    "insert into lots(pid,batch,expiry,remaining,at) select id,'Opening',expiry,stock,? from products",
    Date.now() - 31 * 86400000,
  );
  for (let i = 25; i >= 0; i--) {
    const at = Date.now() - i * 85000000,
      call = (id, action, b = {}) =>
        act(
          { id, role: ["", "customer", "picker", "cashier"][id] },
          action,
          { ...b, oid: i === 25 ? undefined : 26 - i },
          at,
        );
    const oid = call(1, "order", {
      items: [
        { pid: (i % 12) + 1, qty: 2 },
        { pid: 13 + (i % 3), qty: 1 },
      ],
      preference: "Ask",
    });
    if (!i) break;
    act({ id: 2, role: "picker" }, "claim", { oid }, at);
    act({ id: 2, role: "picker" }, "start", { oid }, at);
    for (let j = 0; j < 2; j++)
      act(
        { id: 2, role: "picker" },
        "collect",
        {
          oid,
          line: oid * 2 - 1 + j,
          barcode: String(894100000000 + (j ? 12 + (i % 3) : i % 12)),
        },
        at,
      );
    callPaid(oid, at);
  }
  function callPaid(oid, at) {
    act({ id: 2, role: "picker" }, "ready", { oid }, at);
    act(
      { id: 3, role: "cashier" },
      "pay",
      { oid, method: ["Cash", "Card", "bKash"][oid % 3], cash: 5000 },
      at,
    );
  }
}


