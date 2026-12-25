import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** The helper that EvilCharts and beUI expect: joins class names, and the last one wins. */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
