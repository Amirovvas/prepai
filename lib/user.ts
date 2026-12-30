"use client";

import { createContext, useContext } from "react";
import type { User } from "./types";

export const UserContext = createContext<User | null>(null);

/** Вошедший человек. Работает только внутри закрытых страниц. */
export function useUser(): User {
  const user = useContext(UserContext);
  if (!user) throw new Error("useUser вызван вне закрытой части сайта");
  return user;
}
