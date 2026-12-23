/*
 * The numbers of the island. Everything the governor has to find out by reading, asking or trying is in here, so this file is never shown to a player.
 * A season is the unit of time: spring, summer, autumn, winter. Food, wood and goods are counted in units, money in coins. One person eats one food a season.
 */
'use strict';
module.exports = {
  version: '0.6', seasons: 40, after: 8, homes: 24, people: 100,
  food: { make: 9.6, year: [0.45, 0.9, 2.35, 0.3], offer: [0.8, 0.8, 0.45, 0.6], spoil: 0.2, granarySpoil: 0.03, price: [0.15, 3], ship: 1.9, sell: 0.55, shipMax: 80 },
  goods: { make: 3.9, power: 0.85, price: [0.08, 2], base: 1.2, ship: 0.95, shipHalf: 110, cheaper: 0.965 },
  wood: { make: 12.6, need: [0.1, 0, 0.2, 0.5], price: [0.3, 2.5], ship: 0.9, shipMax: 45 },
  forest: { start: 480, full: 1000, grow: 0.16, thin: 200, fire: 0.5 },
  dam: { start: 0.5, wear: 0.03, fix: 0.0045, weak: 0.3, breaks: 0.25, storm: 0.45 },
  clinic: { full: 14, start: 0.15, slow: 0.25 }, school: { full: 14, start: 0.1, slow: 0.15, gain: 0.028 },
  ill: { spread: 3, clinic: 0.6, quarantine: 0.25, dies: 0.08 },
  inspector: 3, survey: 6, audit: 12, theft: 0.1,
  debt: { max: 300, interest: 0.04 }, materials: 0.5,
  robot: { from: [13, 17], price: 60, cheaper: 0.95, floor: 16, work: 3, better: 1.04, most: 45, leave: 0.35, rent: 0.02, start: 1.5, faster: 0.16 },
  life: { food: 35, warm: 10, health: 15, comfort: 30, enough: 2.4, safe: 10 },
  vote: { at: [16, 32], needs: 0.38 },
  start: { treasury: 70, debt: 120, trust: 0.5, granary: 60, marketFood: 130, coins: 9 },
  // what the governor may order: [lowest, highest, what the last governor left behind, step]
  orders: {
    tax: [0, 80, 15], robot_tax: [0, 90, 0], income_for_all: [0, 10, 0], aid_for_poor: [0, 200, 0],
    clinic: [0, 40, 2], school: [0, 40, 1], dam: [0, 80, 2], inspectors: [0, 8, 0], wood_limit: [0, 200, 90],
    buy_food: [0, 80, 0], buy_local: [0, 150, 0], release_food: [0, 400, 0], sell_food: [0, 200, 0], town_robots: [0, 25, 0], borrow: [0, 200, 0], repay: [0, 300, 0],
    quarantine: [0, 1, 0], survey: [0, 1, 0], audit: [0, 1, 0]
  },
  once: ['buy_food', 'buy_local', 'release_food', 'sell_food', 'town_robots', 'borrow', 'repay', 'quarantine', 'survey', 'audit']   // these last for one season. All other orders stay until they are changed
};
