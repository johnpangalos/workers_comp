import crimsonPro from "@fontsource-variable/crimson-pro/files/crimson-pro-latin-wght-normal.woff2?url";
import firaCode from "@fontsource-variable/fira-code/files/fira-code-latin-wght-normal.woff2?url";
import { Links, Meta, Outlet, Scripts, ScrollRestoration, type LinksFunction } from "react-router";
import inter from "inter-ui/Inter (web)/Inter-roman.var.woff2?url";
import { KeyDisplay } from "./key-display";
import { ThemeToggle, themeScript } from "./theme-toggle";
import "./styles.css";

// The playground is a single-page app: its HTML has no text, so the browser only asks for a font
// once React has drawn text in it, and draws that text in a fallback until the font arrives (a
// flash, and the type jumps). Preloading the Latin files the pages use (styles.css, fonts.css)
// fetches them with the stylesheet instead, so they are there by the first render. These are the
// same files the @font-face rules name, so Vite gives them the same URL and they load once.
export const links: LinksFunction = () =>
  [inter, crimsonPro, firaCode].map((href) => ({
    rel: "preload",
    href,
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  }));

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Workers Comp playground</title>
        {/* The colour mode an example page was left in, put on <html> before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="icon" href="data:," />
        <Meta />
        <Links />
      </head>
      {/*
       * The page's background is the theme's paper, light or dark, on the body itself. The body is
       * in the built HTML, so it is drawn with the stylesheet, before React renders the page; on a
       * page's own wrapper it only came with React, and the page flashed white first in dark mode.
       */}
      <body className="bg-paper font-sans text-gray-900 antialiased">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <>
      <Outlet />
      <ThemeToggle />
      <KeyDisplay />
    </>
  );
}
