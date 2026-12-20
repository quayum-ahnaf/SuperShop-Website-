import { db } from "./domain.ts";
import { installRecipes } from "./recipe-library.mjs";
console.log(JSON.stringify(installRecipes(db), null, 2));
db.close();
