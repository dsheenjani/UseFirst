import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { addCalendarDays, getToday } from '../src/utils/today.js';
import Ingredient from '../src/models/Ingredient.js';
import PantryItem from '../src/models/PantryItem.js';
import Recipe from '../src/models/Recipe.js';
import ShoppingItem from '../src/models/ShoppingItem.js';
import User from '../src/models/User.js';
import WasteLog from '../src/models/WasteLog.js';
import { seedReferenceData } from '../src/services/referenceSeed.service.js';
import {
  demoPantry,
  demoRecipe,
  demoShopping,
  demoUsers,
  demoWaste,
  guestPantry,
} from '../data/demo-data.js';

async function seedUser(user, ingredientByName, demoCookId) {
  const { _id: userId } = user;
  const pantryRows = user.email === 'demo@usefirst.test' ? demoPantry : guestPantry;
  const today = getToday();

  await PantryItem.insertMany(pantryRows.map(([name, quantity, location, boughtDaysAgo, expiresIn]) => {
    const purchasedOn = addCalendarDays(today, -boughtDaysAgo);
    return {
      user: userId,
      ingredient: ingredientByName.get(name)._id,
      quantity,
      location,
      purchasedOn,
      expiresOn: addCalendarDays(today, expiresIn),
    };
  }));

  if (user.email !== 'demo@usefirst.test') return;

  const recipeIngredients = demoRecipe.ingredients.map(([name, quantity]) => ({
    ingredient: ingredientByName.get(name)._id,
    quantity,
  }));
  const [recipe] = await Recipe.create([{
    ...demoRecipe,
    owner: demoCookId,
    ingredients: recipeIngredients,
  }]);

  await ShoppingItem.insertMany(demoShopping.map(([name, quantity, isBought]) => ({
    user: userId,
    ingredient: ingredientByName.get(name)._id,
    quantity,
    isBought,
  })));

  await WasteLog.insertMany(demoWaste.map(([name, quantity, reason, daysAgo]) => {
    const ingredient = ingredientByName.get(name);
    return {
      user: userId,
      ingredient: ingredient._id,
      ingredientName: ingredient.name,
      category: ingredient.category,
      quantity,
      baseUnit: ingredient.baseUnit,
      reason,
      loggedAt: new Date(`${addCalendarDays(today, -daysAgo)}T12:00:00.000Z`),
    };
  }));

  return recipe;
}

async function seedDemo() {
  await connectDatabase();
  await seedReferenceData();

  const previousUsers = await User.find({
    email: { $in: demoUsers.map(({ email }) => email) },
  }).select('_id').lean();
  const previousIds = previousUsers.map(({ _id }) => _id);

  if (previousIds.length) {
    await Promise.all([
      PantryItem.deleteMany({ user: { $in: previousIds } }),
      ShoppingItem.deleteMany({ user: { $in: previousIds } }),
      WasteLog.deleteMany({ user: { $in: previousIds } }),
      Recipe.deleteMany({ owner: { $in: previousIds } }),
    ]);
    await User.deleteMany({ _id: { $in: previousIds } });
  }

  const ingredients = await Ingredient.find().select('_id name category baseUnit').lean();
  const ingredientByName = new Map(ingredients.map((ingredient) => [ingredient.name, ingredient]));
  const createdUsers = [];

  for (const demoUser of demoUsers) {
    const passwordHash = await bcrypt.hash(demoUser.password, 10);
    const user = await User.create({
      name: demoUser.name,
      email: demoUser.email,
      passwordHash,
    });
    createdUsers.push(user);
  }

  const demoCook = createdUsers.find(({ email }) => email === 'demo@usefirst.test');
  for (const user of createdUsers) {
    await seedUser(user, ingredientByName, demoCook._id);
  }

  process.stdout.write('Demo data seeded for demo@usefirst.test and guest@usefirst.test.\n');
}

try {
  await seedDemo();
} catch (error) {
  process.stderr.write(`Unable to seed demo data: ${error.message}\n`);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) await disconnectDatabase();
}
