export const demoUsers = [
  {
    name: 'Demo Cook',
    email: 'demo@usefirst.test',
    password: 'Demo12345',
  },
  {
    name: 'Guest',
    email: 'guest@usefirst.test',
    password: 'Guest12345',
  },
];

export const demoPantry = [
  ['Tomato', 500, 'fridge', 3, 2],
  ['Onion', 1000, 'pantry', 10, 20],
  ['Potato', 800, 'pantry', 8, 18],
  ['Garlic', 100, 'pantry', 12, 30],
  ['Ginger', 60, 'fridge', 5, 9],
  ['Green Chilli', 50, 'fridge', 6, 3],
  ['Spinach', 250, 'fridge', 2, 1],
  ['Paneer', 250, 'fridge', 3, 2],
  ['Milk', 500, 'fridge', 2, 1],
  ['Milk', 1000, 'fridge', 0, 4],
  ['Curd', 400, 'fridge', 2, 3],
  ['Egg', 6, 'fridge', 4, 12],
  ['Butter', 100, 'fridge', 15, 40],
  ['Cream', 200, 'fridge', 4, 0],
  ['Basmati Rice', 2000, 'pantry', 30, 300],
  ['Pasta', 500, 'pantry', 20, 250],
  ['Poha', 300, 'pantry', 25, 120],
  ['Toor Dal', 500, 'pantry', 30, 300],
  ['Chickpeas', 400, 'pantry', 30, 200],
  ['Turmeric Powder', 100, 'pantry', 40, 300],
  ['Red Chilli Powder', 100, 'pantry', 40, 300],
  ['Coriander Powder', 100, 'pantry', 40, 300],
  ['Cumin Seeds', 50, 'pantry', 40, 300],
  ['Garam Masala', 50, 'pantry', 40, 300],
  ['Cooking Oil', 1000, 'pantry', 15, 300],
  ['Salt', 1000, 'pantry', 60, 600],
  ['Capsicum', 150, 'fridge', 9, -2],
  ['Bread', 6, 'pantry', 6, -1],
  ['Lemon', 3, 'fridge', 4, 10],
  ['Coriander Leaves', 40, 'fridge', 3, 2],
  ['Banana', 4, 'pantry', 2, 2],
  ['Peanuts', 150, 'pantry', 30, 150],
  ['Mustard Seeds', 50, 'pantry', 40, 300],
  ['Oats', 500, 'pantry', 20, 160],
  ['Sugar', 1000, 'pantry', 30, 300],
  ['Tea Leaves', 250, 'pantry', 30, 300],
];

export const guestPantry = [
  ['Basmati Rice', 1000, 'pantry'],
  ['Onion', 500, 'pantry'],
  ['Egg', 4, 'fridge'],
];

export const demoRecipe = {
  title: 'Hostel Veg Noodles',
  description: 'A quick, colourful noodle stir-fry for a busy evening.',
  servings: 2,
  cookTimeMinutes: 15,
  tags: ['quick', 'vegetarian'],
  ingredients: [
    ['Noodles', 150],
    ['Carrot', 60],
    ['Capsicum', 60],
    ['Green Peas', 40],
    ['Soy Sauce', 15],
    ['Garlic', 8],
    ['Cooking Oil', 15],
    ['Salt', 2],
  ],
  steps: [
    'Boil the noodles until just tender, then drain them.',
    'Stir-fry the garlic, carrot, capsicum and peas in oil.',
    'Add the noodles, soy sauce and salt, then toss until hot.',
    'Serve immediately while the vegetables are still crisp.',
  ],
};

export const demoShopping = [
  ['Chicken', 500, false],
  ['Lemon', 2, false],
  ['Capsicum', 200, true],
];

export const demoWaste = [
  ['Spinach', 200, 'expired', 5],
  ['Bread', 4, 'expired', 12],
  ['Milk', 500, 'spoiled', 20],
  ['Tomato', 300, 'spoiled', 33],
  ['Capsicum', 250, 'expired', 40],
  ['Curd', 300, 'expired', 47],
  ['Banana', 3, 'expired', 3],
  ['Coriander Leaves', 50, 'other', 9],
];
