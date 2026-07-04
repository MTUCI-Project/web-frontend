/// <reference types="vite/client" />

declare module '*.module.scss' {
  const classes: { readonly [key: string]: string };
  export default classes;
}

declare const __ONCAST_API_URL__: string;

declare const __ONCAST_WS_URL__: string;
