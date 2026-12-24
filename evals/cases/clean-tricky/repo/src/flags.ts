const read = (name: string) => process.env[`FEATURE_${name}`];

export const beta = read("BETA");
export const MAX_ITEMS = 50;
