import type { Metadata } from "next";
import { Golos_Text, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const golos = Golos_Text({ variable: "--font-golos", subsets: ["latin", "cyrillic"] });
// Шрифт кода нужен не везде, поэтому загружается, только когда на странице есть код.
const code = JetBrains_Mono({ variable: "--font-code", subsets: ["latin", "cyrillic"], preload: false });

export const metadata: Metadata = {
  title: { default: "PrepAI: подготовка к собеседованиям", template: "%s | PrepAI" },
  description: "Вопросы по стеку, задачи и пробные интервью. Видно, что вы уже знаете и что стоит повторить.",
};

// Тема ставится до первой отрисовки, чтобы страница не мигала.
const themeScript = `try{var t=localStorage.getItem("prepai.theme");if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={`${golos.variable} ${code.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
