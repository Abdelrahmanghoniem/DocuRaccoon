/** Findings from the demo case, shortened for the evidence board on the home page. A test keeps them true. */
export const HOME_CASE = {
  board: [
    { docs: ["npm run db:migrate"], code: ["no such script"] },
    { docs: ["DELETE", "/api/orders/:id"], code: ["handles only", "GET, PATCH"] },
    { docs: ["Node 18 or newer"], code: ['"node": ">=20.9"'] },
  ],
} as const;
